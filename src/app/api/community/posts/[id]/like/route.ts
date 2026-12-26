import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getPrismaClient } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  const like = await getPrismaClient().communityPostLike.upsert({
    where: { postId_userId: { postId: id, userId: user.id } },
    create: { postId: id, userId: user.id },
    update: {},
  });
  return NextResponse.json({ like });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  await getPrismaClient().communityPostLike.deleteMany({ where: { postId: id, userId: user.id } });
  return NextResponse.json({ success: true });
}
