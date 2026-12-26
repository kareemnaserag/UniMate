import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { authorizeAdmin } from "@/lib/authorize-admin";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const updateLectureSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(180).optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  position: z.number().int().min(0).max(1000).optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
  youtubeUrl: z.url().nullable().optional(),
  pdfUrl: z.url().nullable().optional(),
  summaryUrl: z.url().nullable().optional(),
  importantNotes: z.string().trim().max(10000).nullable().optional(),
}).refine((value) => Object.keys(value).length > 0, "Provide at least one field.");

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const { id } = await params;
  const body = await validateJson(request, updateLectureSchema);
  if (!body.success) return body.response;

  try {
    const existing = await getPrismaClient().lecture.findUnique({
      where: { id },
      select: { status: true },
    });
    if (!existing) return NextResponse.json({ error: "المحاضرة غير موجودة." }, { status: 404 });
    const becomingPublished = existing.status !== "PUBLISHED" && body.data.status === "PUBLISHED";
    const lecture = await getPrismaClient().lecture.update({
      where: { id },
      data: {
        ...body.data,
        publishedAt: becomingPublished ? new Date() : body.data.status === "ARCHIVED" ? null : undefined,
      },
    });
    await getPrismaClient().auditLog.create({
      data: {
        actorId: authorization.user.id,
        action: "LECTURE_UPDATED",
        metadata: { lectureId: id, status: body.data.status ?? null },
      },
    });
    return NextResponse.json({ lecture });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return NextResponse.json({ error: "المحاضرة غير موجودة." }, { status: 404 });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "الاسم المختصر للمحاضرة مستخدم." }, { status: 409 });
    }
    throw error;
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const { id } = await params;
  try {
    await getPrismaClient().lecture.delete({ where: { id } });
    await getPrismaClient().auditLog.create({
      data: {
        actorId: authorization.user.id,
        action: "LECTURE_DELETED",
        metadata: { lectureId: id },
      },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return NextResponse.json({ error: "المحاضرة غير موجودة." }, { status: 404 });
    }
    throw error;
  }
}
