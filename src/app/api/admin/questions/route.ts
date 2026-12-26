import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/authorize-admin";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const questionSchema = z.object({
  subjectId: z.string().min(1),
  lectureId: z.string().min(1).nullable().optional(),
  type: z.enum(["MULTIPLE_CHOICE", "TRUE_FALSE", "SHORT_ANSWER"]),
  prompt: z.string().trim().min(1).max(5000),
  options: z.array(z.string().min(1).max(500)).min(2).max(10).nullable().optional(),
  correctAnswer: z.string().trim().min(1).max(500),
  explanation: z.string().trim().max(5000).nullable().optional(),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).default("MEDIUM"),
  points: z.number().int().min(1).max(100).default(1),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
});

export async function GET() {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const questions = await getPrismaClient().question.findMany({
    include: { subject: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ questions });
}

export async function POST(request: Request) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const body = await validateJson(request, questionSchema);
  if (!body.success) return body.response;
  const question = await getPrismaClient().question.create({
    data: {
      subjectId: body.data.subjectId,
      lectureId: body.data.lectureId ?? undefined,
      type: body.data.type,
      prompt: body.data.prompt,
      options: body.data.options ?? undefined,
      correctAnswer: body.data.correctAnswer,
      explanation: body.data.explanation ?? undefined,
      difficulty: body.data.difficulty,
      points: body.data.points,
      status: body.data.status,
    },
  });
  await getPrismaClient().auditLog.create({
    data: {
      actorId: authorization.user.id,
      action: "QUESTION_CREATED",
      metadata: { questionId: question.id, subjectId: body.data.subjectId },
    },
  });
  return NextResponse.json({ question }, { status: 201 });
}
