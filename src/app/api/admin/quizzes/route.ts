import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/authorize-admin";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const quizSchema = z.object({
  subjectId: z.string().min(1),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(3000).nullable().optional(),
  timeLimitMinutes: z.number().int().min(1).max(360).nullable().optional(),
  randomized: z.boolean().default(false),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
  questionIds: z.array(z.string()).max(500).default([]),
});

export async function POST(request: Request) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const body = await validateJson(request, quizSchema);
  if (!body.success) return body.response;
  const { questionIds, ...quizData } = body.data;
  const quiz = await getPrismaClient().quiz.create({
    data: {
      subjectId: quizData.subjectId,
      title: quizData.title,
      description: quizData.description ?? undefined,
      timeLimitMinutes: quizData.timeLimitMinutes ?? undefined,
      randomized: quizData.randomized,
      status: quizData.status,
      createdById: authorization.user.id,
      questions: {
        create: questionIds.map((questionId, position) => ({
          position,
          question: { connect: { id: questionId } },
        })),
      },
    },
    include: { questions: { include: { question: true } } },
  });
  await getPrismaClient().auditLog.create({
    data: {
      actorId: authorization.user.id,
      action: "QUIZ_CREATED",
      metadata: { quizId: quiz.id, questionCount: questionIds.length },
    },
  });
  return NextResponse.json({ quiz }, { status: 201 });
}
