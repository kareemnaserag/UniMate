import { NextResponse } from "next/server";
import { ContentStatus } from "@/generated/prisma/client";
import { getPrismaClient } from "@/lib/prisma";

export async function GET() {
  const quizzes = await getPrismaClient().quiz.findMany({
    where: { status: ContentStatus.PUBLISHED },
    include: {
      subject: { select: { id: true, name: true, slug: true } },
      questions: { select: { questionId: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({
    quizzes: quizzes.map(({ questions, ...quiz }) => ({
      ...quiz,
      questionCount: questions.length,
    })),
  });
}
