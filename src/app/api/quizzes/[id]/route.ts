import { NextResponse } from "next/server";
import { ContentStatus } from "@/generated/prisma/client";
import { getPrismaClient } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { id } = await params;
  const quiz = await getPrismaClient().quiz.findFirst({
    where: { id, status: ContentStatus.PUBLISHED },
    include: {
      subject: { select: { id: true, name: true, slug: true } },
      questions: {
        orderBy: { position: "asc" },
        include: {
          question: {
            select: {
              id: true,
              type: true,
              prompt: true,
              options: true,
              difficulty: true,
              points: true,
              lectureId: true,
              explanation: false,
            },
          },
        },
      },
    },
  });
  if (!quiz) return NextResponse.json({ error: "الاختبار غير موجود أو غير منشور." }, { status: 404 });
  return NextResponse.json({
    quiz: {
      ...quiz,
      questions: quiz.questions.map(({ question }) => question),
    },
  });
}
