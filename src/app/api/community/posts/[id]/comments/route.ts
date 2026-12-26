import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const commentSchema = z.object({
  body: z.string().trim().min(1).max(5000),
  parentId: z.string().min(1).nullable().optional(),
});
type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  const body = await validateJson(request, commentSchema);
  if (!body.success) return body.response;
  const post = await getPrismaClient().communityPost.findUnique({ where: { id }, select: { id: true } });
  if (!post) return NextResponse.json({ error: "المنشور غير موجود." }, { status: 404 });
  if (body.data.parentId) {
    const parent = await getPrismaClient().comment.findFirst({
      where: { id: body.data.parentId, postId: id },
      select: { id: true },
    });
    if (!parent) return NextResponse.json({ error: "الرد الأصلي غير موجود." }, { status: 400 });
  }
  const comment = await getPrismaClient().comment.create({
    data: {
      postId: id,
      authorId: user.id,
      parentId: body.data.parentId ?? undefined,
      body: body.data.body,
      status: "PUBLISHED",
    },
  });
  return NextResponse.json({ comment }, { status: 201 });
}
