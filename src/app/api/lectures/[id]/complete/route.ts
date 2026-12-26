import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getPrismaClient } from "@/lib/prisma";
import { awardVerifiedXP, awardAchievementOnce } from "@/lib/gamification";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  const lecture = await getPrismaClient().lecture.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!lecture) return NextResponse.json({ error: "المحاضرة غير موجودة." }, { status: 404 });

  const progress = await getPrismaClient().userProgress.upsert({
    where: { userId_lectureId: { userId: user.id, lectureId: id } },
    create: { userId: user.id, lectureId: id, completedAt: new Date() },
    update: { completedAt: new Date() },
  });
  await awardVerifiedXP(user.id, "LECTURE_COMPLETE", 20, id);
  await awardAchievementOnce(user.id, "FIRST_LECTURE");
  return NextResponse.json({ progress });
}
