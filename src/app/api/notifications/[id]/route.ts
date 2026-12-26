import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getPrismaClient } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  const existing = await getPrismaClient().notification.findUnique({
    where: { id },
    select: { id: true, userId: true },
  });
  if (!existing) return NextResponse.json({ error: "الإشعار غير موجود." }, { status: 404 });
  if (existing.userId !== user.id) return NextResponse.json({ error: "Access denied." }, { status: 403 });
  await getPrismaClient().notification.update({
    where: { id },
    data: { readAt: new Date() },
  });
  return NextResponse.json({ success: true });
}
