import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getPrismaClient } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  const post = await getPrismaClient().communityPost.findUnique({
    where: { id },
    select: { id: true, authorId: true },
  });
  if (!post) return NextResponse.json({ error: "المنشور غير موجود." }, { status: 404 });
  if (post.authorId !== user.id) return NextResponse.json({ error: "يمكن لمالك السؤال فقط تحديده كمحلول." }, { status: 403 });
  await getPrismaClient().communityPost.update({ where: { id }, data: { solved: true } });
  return NextResponse.json({ success: true });
}
