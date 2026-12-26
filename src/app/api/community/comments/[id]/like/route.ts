import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getPrismaClient } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  await getPrismaClient().communityCommentLike.upsert({
    where: { commentId_userId: { commentId: id, userId: user.id } },
    create: { commentId: id, userId: user.id },
    update: {},
  });
  return NextResponse.json({ success: true });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  await getPrismaClient().communityCommentLike.deleteMany({ where: { commentId: id, userId: user.id } });
  return NextResponse.json({ success: true });
}
