import { NextResponse } from "next/server";
import { ContentStatus, ExamType, Prisma } from "@/generated/prisma/client";
import { authorizeAdmin } from "@/lib/authorize-admin";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const updateExamSchema = z.object({
  subjectId: z.string().min(1).optional(),
  type: z.enum([ExamType.MIDTERM, ExamType.FINAL, ExamType.QUIZ, ExamType.PRACTICAL, ExamType.ASSIGNMENT]).optional(),
  title: z.string().trim().max(160).nullable().optional(),
  startsAt: z.iso.datetime().optional(),
  location: z.string().trim().max(160).nullable().optional(),
  status: z.enum([ContentStatus.DRAFT, ContentStatus.PUBLISHED, ContentStatus.ARCHIVED]).optional(),
}).refine((value) => Object.keys(value).length > 0, "Provide at least one field to update.");

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const { id } = await params;
  const body = await validateJson(request, updateExamSchema);
  if (!body.success) return body.response;

  try {
    const exam = await getPrismaClient().exam.update({
      where: { id },
      data: {
        ...body.data,
        startsAt: body.data.startsAt ? new Date(body.data.startsAt) : undefined,
      },
      include: { subject: { select: { id: true, name: true, slug: true } } },
    });
    return NextResponse.json({ exam });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return NextResponse.json({ error: "Exam not found." }, { status: 404 });
    }
    throw error;
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const { id } = await params;
  try {
    await getPrismaClient().exam.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return NextResponse.json({ error: "Exam not found." }, { status: 404 });
    }
    throw error;
  }
}
