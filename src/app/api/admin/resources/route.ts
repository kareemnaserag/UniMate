import { NextResponse } from "next/server";
import { ResourceType } from "@/generated/prisma/client";
import { authorizeAdmin } from "@/lib/authorize-admin";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const resourceSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(2000).optional(),
  type: z.enum([
    ResourceType.YOUTUBE,
    ResourceType.FREE_COURSE,
    ResourceType.PROGRAMMING_SITE,
    ResourceType.PDF,
    ResourceType.EXTERNAL,
    ResourceType.PREVIOUS_EXAM,
  ]),
  topic: z.string().trim().max(160).nullable().optional(),
  url: z.url().max(2048),
  verified: z.boolean().default(false),
  subjectId: z.string().min(1).nullable().optional(),
});

export async function GET() {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const resources = await getPrismaClient().learningResource.findMany({
    include: { subject: { select: { id: true, name: true, slug: true } } },
    orderBy: { title: "asc" },
  });
  return NextResponse.json({ resources });
}

export async function POST(request: Request) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const body = await validateJson(request, resourceSchema);
  if (!body.success) return body.response;

  if (body.data.subjectId) {
    const subject = await getPrismaClient().subject.findUnique({
      where: { id: body.data.subjectId },
      select: { id: true },
    });
    if (!subject) return NextResponse.json({ error: "Subject not found." }, { status: 400 });
  }

  const resource = await getPrismaClient().learningResource.create({
    data: { ...body.data, createdById: authorization.user.id },
    include: { subject: { select: { id: true, name: true, slug: true } } },
  });
  return NextResponse.json({ resource }, { status: 201 });
}
