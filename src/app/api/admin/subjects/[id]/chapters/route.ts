import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/authorize-admin";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const chapterSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(3000).optional(),
  position: z.number().int().min(0).max(1000).default(0),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const { id } = await params;
  const body = await validateJson(request, chapterSchema);
  if (!body.success) return body.response;
  const chapter = await getPrismaClient().chapter.create({
    data: { ...body.data, subjectId: id, createdById: authorization.user.id },
  });
  await getPrismaClient().auditLog.create({
    data: {
      actorId: authorization.user.id,
      action: "CHAPTER_CREATED",
      metadata: { subjectId: id, chapterId: chapter.id },
    },
  });
  return NextResponse.json({ chapter }, { status: 201 });
}
