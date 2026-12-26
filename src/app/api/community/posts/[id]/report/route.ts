import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const reportSchema = z.object({ reason: z.string().trim().min(3).max(500) });
type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  const body = await validateJson(request, reportSchema);
  if (!body.success) return body.response;
  const post = await getPrismaClient().communityPost.findUnique({ where: { id }, select: { id: true } });
  if (!post) return NextResponse.json({ error: "المنشور غير موجود." }, { status: 404 });
  try {
    await getPrismaClient().contentReport.create({
      data: { reporterId: user.id, postId: id, reason: body.data.reason, status: "OPEN" },
    });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "تم إبلاغك عن هذا المنشور مسبقًا." }, { status: 409 });
    }
    throw error;
  }
  return NextResponse.json({ success: true }, { status: 201 });
}
