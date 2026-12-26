import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/authorize-admin";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const lectureSchema = z.object({
  chapterId: z.string().min(1),
  title: z.string().trim().min(1).max(160),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(180),
  description: z.string().trim().max(5000).optional(),
  position: z.number().int().min(0).max(1000).default(0),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
  youtubeUrl: z.url().nullable().optional(),
  pdfUrl: z.url().nullable().optional(),
  summaryUrl: z.url().nullable().optional(),
  importantNotes: z.string().trim().max(10000).nullable().optional(),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const { id } = await params;
  const chapters = await getPrismaClient().chapter.findMany({
    where: { subjectId: id },
    orderBy: { position: "asc" },
    include: {
      lectures: { orderBy: { position: "asc" } },
    },
  });
  return NextResponse.json({ chapters });
}

export async function POST(request: Request, { params }: RouteContext) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const { id } = await params;
  const body = await validateJson(request, lectureSchema);
  if (!body.success) return body.response;

  const database = getPrismaClient();
  const chapter = await database.chapter.findFirst({
    where: { id: body.data.chapterId, subjectId: id },
    select: { id: true },
  });
  if (!chapter) return NextResponse.json({ error: "الفصل غير موجود في المقرر المحدد." }, { status: 400 });

  const lecture = await database.lecture.create({
    data: {
      ...body.data,
      status: body.data.status,
      publishedAt: body.data.status === "PUBLISHED" ? new Date() : null,
      createdById: authorization.user.id,
    },
  });
  await database.auditLog.create({
    data: {
      actorId: authorization.user.id,
      action: "LECTURE_CREATED",
      metadata: { subjectId: id, chapterId: chapter.id, lectureId: lecture.id },
    },
  });
  return NextResponse.json({ lecture }, { status: 201 });
}
