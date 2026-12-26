import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getPrismaClient } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const database = getPrismaClient();
  const [awards, achievements, lectureProgress, videoProgress, taskCompleted, quizAttempts, postCount] =
    await Promise.all([
      database.xPActivity.findMany({
        where: { userId: user.id },
        select: { xp: true, actionKey: true, createdAt: true },
        orderBy: { createdAt: "desc" },
      }),
      database.userAchievement.findMany({
        where: { userId: user.id },
        include: { achievement: true },
        orderBy: { awardedAt: "desc" },
      }),
      database.userProgress.findMany({
        where: { userId: user.id, completedAt: { not: null } },
        select: { completedAt: true },
      }),
      database.videoProgress.findMany({
        where: { userId: user.id, completed: true, completedAt: { not: null } },
        select: { completedAt: true },
      }),
      database.studyTask.findMany({
        where: { userId: user.id, status: "COMPLETED" },
        select: { updatedAt: true },
      }),
      database.quizAttempt.findMany({
        where: { userId: user.id },
        select: { createdAt: true },
      }),
      database.communityPost.count({ where: { authorId: user.id, status: "PUBLISHED" } }),
    ]);
  const activityDates = new Set<string>();
  for (const item of lectureProgress) if (item.completedAt) activityDates.add(item.completedAt.toISOString().slice(0, 10));
  for (const item of videoProgress) if (item.completedAt) activityDates.add(item.completedAt.toISOString().slice(0, 10));
  for (const item of taskCompleted) activityDates.add(item.updatedAt.toISOString().slice(0, 10));
  for (const item of quizAttempts) activityDates.add(item.createdAt.toISOString().slice(0, 10));
  let streak = 0;
  const cursor = new Date();
  cursor.setHours(12, 0, 0, 0);
  for (;;) {
    const key = cursor.toISOString().slice(0, 10);
    if (!activityDates.has(key)) break;
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }

  const xp = awards.reduce((sum, award) => sum + award.xp, 0);
  const leaderboard = await database.xPActivity.groupBy({
    by: ["userId"],
    _sum: { xp: true },
    orderBy: { _sum: { xp: "desc" } },
    take: 20,
  });
  const users = await database.user.findMany({
    where: { id: { in: leaderboard.map((row) => row.userId) } },
    select: { id: true, name: true },
  });
  const names = new Map(users.map((item) => [item.id, item.name]));
  return NextResponse.json({
    xp,
    streak,
    postCount,
    achievements,
    recentAwards: awards.slice(0, 10),
    leaderboard: leaderboard.map((row, index) => ({
      rank: index + 1,
      userId: row.userId,
      name: names.get(row.userId) || "طالب",
      xp: row._sum.xp ?? 0,
    })),
  });
}
