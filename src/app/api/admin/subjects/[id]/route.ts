import { Prisma } from "@/generated/prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeAdmin } from "@/lib/authorize-admin";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";

const updateSubjectSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(140).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  imageUrl: z.url().nullable().optional(),
  instructorName: z.string().trim().max(160).nullable().optional(),
  instructorTitle: z.string().trim().max(160).nullable().optional(),
  academicYear: z.number().int().min(1).max(6).optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
  position: z.number().int().min(0).max(1000).optional(),
  semesterId: z.string().min(1).optional(),
}).refine((value) => Object.keys(value).length > 0, "Provide at least one field to update.");

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;

  const { id } = await params;
  const body = await validateJson(request, updateSubjectSchema);
  if (!body.success) return body.response;

  const database = getPrismaClient();
  if (body.data.semesterId) {
    const semester = await database.semester.findUnique({
      where: { id: body.data.semesterId },
      select: { id: true },
    });
    if (!semester) {
      return NextResponse.json({ error: "The selected semester does not exist." }, { status: 400 });
    }
  }

  try {
    const subject = await database.subject.update({
      where: { id },
      data: body.data,
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        imageUrl: true,
        instructorName: true,
        instructorTitle: true,
        academicYear: true,
        status: true,
        position: true,
        semester: { select: { id: true, code: true, name: true, isConfigured: true } },
      },
    });
    return NextResponse.json({ subject });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return NextResponse.json({ error: "Subject not found." }, { status: 404 });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "A subject with that name or slug already exists." }, { status: 409 });
    }
    throw error;
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;

  const { id } = await params;
  try {
    await getPrismaClient().subject.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return NextResponse.json({ error: "Subject not found." }, { status: 404 });
    }
    throw error;
  }
}
