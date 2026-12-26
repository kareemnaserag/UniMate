import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/authorize-admin";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const resolutionSchema = z.object({
  status: z.enum(["OPEN", "REVIEWED", "DISMISSED"]),
  resolution: z.string().trim().max(500).nullable().optional(),
  removePost: z.boolean().optional(),
  removeComment: z.boolean().optional(),
});
type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const { id } = await params;
  const body = await validateJson(request, resolutionSchema);
  if (!body.success) return body.response;
  const report = await getPrismaClient().contentReport.findUnique({
    where: { id },
    select: { id: true, postId: true, commentId: true },
  });
  if (!report) return NextResponse.json({ error: "البلاغ غير موجود." }, { status: 404 });
  await getPrismaClient().$transaction(async (database) => {
    if (body.data.removePost && report.postId) {
      await database.communityPost.update({ where: { id: report.postId }, data: { status: "REMOVED" } });
    }
    if (body.data.removeComment && report.commentId) {
      await database.comment.update({ where: { id: report.commentId }, data: { status: "ARCHIVED" } });
    }
    await database.contentReport.update({
      where: { id },
      data: {
        status: body.data.status,
        resolution: body.data.resolution ?? null,
        reviewerId: authorization.user.id,
      },
    });
  });
  return NextResponse.json({ success: true });
}
