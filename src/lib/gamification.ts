import "server-only";
import { getPrismaClient } from "@/lib/prisma";

export async function awardVerifiedXP(
  userId: string,
  actionKey: string,
  xp: number,
  entityId?: string,
) {
  const database = getPrismaClient();
  try {
    await database.xPActivity.create({
      data: { userId, actionKey, entityId: entityId ?? null, xp },
    });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "P2002") return false;
    throw error;
  }
  return true;
}

export async function awardAchievementOnce(userId: string, code: string) {
  const database = getPrismaClient();
  const achievement = await database.achievement.findUnique({ where: { code } });
  if (!achievement) return false;
  try {
    await database.userAchievement.create({
      data: { userId, achievementId: achievement.id },
    });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "P2002") return false;
    throw error;
  }
  await awardVerifiedXP(userId, `ACHIEVEMENT_${code}`, achievement.xpReward, achievement.id);
  return true;
}
