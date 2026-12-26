import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/authorize-admin";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const youtubeIdSchema = z.string().trim().regex(/^[A-Za-z0-9_-]{6,30}$/);
const videoSchema = z.object({
  subjectId: z.string().min(1),
  lectureId: z.string().min(1).nullable().optional(),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(3000).optional(),
  youtubeId: youtubeIdSchema,
  category: z.string().trim().max(80).nullable().optional(),
  position: z.number().int().min(0).max(1000).default(0),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
});

export async function POST(request: Request) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const body = await validateJson(request, videoSchema);
  if (!body.success) return body.response;

  const video = await getPrismaClient().courseVideo.create({
    data: {
      ...body.data,
      publishedAt: body.data.status === "PUBLISHED" ? new Date() : null,
      createdById: authorization.user.id,
    },
  });
  await getPrismaClient().auditLog.create({
    data: {
      actorId: authorization.user.id,
      action: "COURSE_VIDEO_CREATED",
      metadata: { subjectId: body.data.subjectId, videoId: video.id },
    },
  });
  return NextResponse.json({ video }, { status: 201 });
}
