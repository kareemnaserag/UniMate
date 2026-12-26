import { NextResponse } from "next/server";
import { ContentStatus, ExamType } from "@/generated/prisma/client";
import { authorizeAdmin } from "@/lib/authorize-admin";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const examSchema = z.object({
  subjectId: z.string().min(1),
  type: z.enum([ExamType.MIDTERM, ExamType.FINAL, ExamType.QUIZ, ExamType.PRACTICAL, ExamType.ASSIGNMENT]),
  title: z.string().trim().max(160).optional(),
  startsAt: z.iso.datetime(),
  location: z.string().trim().max(160).nullable().optional(),
  status: z.enum([ContentStatus.DRAFT, ContentStatus.PUBLISHED, ContentStatus.ARCHIVED]).default(ContentStatus.PUBLISHED),
});

export async function GET() {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const exams = await getPrismaClient().exam.findMany({
    include: { subject: { select: { id: true, name: true, slug: true } } },
    orderBy: { startsAt: "asc" },
  });
  return NextResponse.json({ exams });
}

export async function POST(request: Request) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const body = await validateJson(request, examSchema);
  if (!body.success) return body.response;

  const database = getPrismaClient();
  const subject = await database.subject.findUnique({
    where: { id: body.data.subjectId },
    select: { id: true },
  });
  if (!subject) return NextResponse.json({ error: "Subject not found." }, { status: 400 });

  const exam = await database.exam.create({
    data: {
      ...body.data,
      startsAt: new Date(body.data.startsAt),
      createdById: authorization.user.id,
    },
    include: { subject: { select: { id: true, name: true, slug: true } } },
  });
  return NextResponse.json({ exam }, { status: 201 });
}
