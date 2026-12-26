import { Prisma } from "@/generated/prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeAdmin } from "@/lib/authorize-admin";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";

const createSubjectSchema = z.object({
  name: z.string().trim().min(1).max(120),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(140),
  semesterId: z.string().min(1),
  description: z.string().trim().max(2000).optional(),
  imageUrl: z.url().nullable().optional(),
  instructorName: z.string().trim().max(160).nullable().optional(),
  instructorTitle: z.string().trim().max(160).nullable().optional(),
  academicYear: z.number().int().min(1).max(6).default(1),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
  position: z.number().int().min(0).max(1000).default(0),
});

export async function GET() {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;

  const subjects = await getPrismaClient().subject.findMany({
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
    orderBy: [{ semester: { code: "asc" } }, { position: "asc" }],
  });

  return NextResponse.json({ subjects });
}

export async function POST(request: Request) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;

  const body = await validateJson(request, createSubjectSchema);
  if (!body.success) return body.response;

  const database = getPrismaClient();
  const semester = await database.semester.findUnique({
    where: { id: body.data.semesterId },
    select: { id: true },
  });
  if (!semester) {
    return NextResponse.json({ error: "The selected semester does not exist." }, { status: 400 });
  }

  try {
    const subject = await database.subject.create({
      data: body.data,
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        position: true,
        semester: { select: { id: true, code: true, name: true, isConfigured: true } },
      },
    });
    return NextResponse.json({ subject }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "A subject with that name or slug already exists." }, { status: 409 });
    }
    throw error;
  }
}
