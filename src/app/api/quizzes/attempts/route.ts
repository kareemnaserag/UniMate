import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getPrismaClient } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const attempts = await getPrismaClient().quizAttempt.findMany({
    where: { userId: user.id },
    include: { quiz: { select: { id: true, title: true, subject: { select: { id: true, name: true } } } } },
    orderBy: { createdAt: "desc" },
  });
  const totalScore = attempts.reduce((sum, attempt) => sum + attempt.score, 0);
  const totalMax = attempts.reduce((sum, attempt) => sum + attempt.maxScore, 0);
  return NextResponse.json({
    attempts,
    summary: {
      count: attempts.length,
      percentage: totalMax === 0 ? null : Math.round((totalScore / totalMax) * 100),
    },
  });
}
