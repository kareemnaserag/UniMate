import { NextResponse } from "next/server";
import { ContentStatus } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";
import { awardVerifiedXP, awardAchievementOnce } from "@/lib/gamification";

const attemptSchema = z.object({
  answers: z.record(z.string(), z.string()),
  elapsedSeconds: z.number().int().min(0).max(86400).default(0),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  const body = await validateJson(request, attemptSchema);
  if (!body.success) return body.response;

  const quiz = await getPrismaClient().quiz.findFirst({
    where: { id, status: ContentStatus.PUBLISHED },
    include: {
      questions: {
        include: { question: true },
        orderBy: { position: "asc" },
      },
    },
  });
  if (!quiz) return NextResponse.json({ error: "الاختبار غير موجود أو غير منشور." }, { status: 404 });

  const results = quiz.questions.map(({ question }) => {
    const answer = body.data.answers[question.id]?.trim();
    const correctAnswer = question.correctAnswer.trim();
    const correct = question.type === "SHORT_ANSWER"
      ? answer?.localeCompare(correctAnswer, "ar", { sensitivity: "accent" }) === 0
      : answer === correctAnswer;
    return {
      questionId: question.id,
      prompt: question.prompt,
      answer: answer ?? null,
      correctAnswer: question.correctAnswer,
      correct,
      explanation: question.explanation,
      points: question.points,
      earnedPoints: correct ? question.points : 0,
    };
  });
  const score = results.reduce((sum, result) => sum + result.earnedPoints, 0);
  const maxScore = results.reduce((sum, result) => sum + result.points, 0);
  const attempt = await getPrismaClient().quizAttempt.create({
    data: {
      quizId: quiz.id,
      userId: user.id,
      score,
      maxScore,
      answers: body.data.answers,
      elapsedSeconds: body.data.elapsedSeconds,
    },
  });
  await awardVerifiedXP(user.id, "QUIZ_ATTEMPT", 15, attempt.id);
  await awardAchievementOnce(user.id, "FIRST_QUIZ");
  return NextResponse.json({
    attempt: { id: attempt.id, score, maxScore, percentage: maxScore === 0 ? 0 : Math.round((score / maxScore) * 100) },
    results,
  });
}
