import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getPrismaClient } from "@/lib/prisma";
import { awardVerifiedXP, awardAchievementOnce } from "@/lib/gamification";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  const resource = await getPrismaClient().learningResource.findUnique({ where: { id }, select: { id: true } });
  if (!resource) return NextResponse.json({ error: "المورد غير موجود." }, { status: 404 });
  const favorite = await getPrismaClient().resourceFavorite.upsert({
    where: { resourceId_userId: { resourceId: id, userId: user.id } },
    create: { resourceId: id, userId: user.id },
    update: {},
  });
  await awardVerifiedXP(user.id, "RESOURCE_FAVORITE", 10, id);
  await awardAchievementOnce(user.id, "RESOURCE_FAVORITE");
  return NextResponse.json({ favorite });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  await getPrismaClient().resourceFavorite.deleteMany({ where: { resourceId: id, userId: user.id } });
  return NextResponse.json({ success: true });
}
