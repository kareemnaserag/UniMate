import { NextResponse } from "next/server";
import { Prisma, ResourceType } from "@/generated/prisma/client";
import { authorizeAdmin } from "@/lib/authorize-admin";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const updateResourceSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  type: z.enum([
    ResourceType.YOUTUBE,
    ResourceType.FREE_COURSE,
    ResourceType.PROGRAMMING_SITE,
    ResourceType.PDF,
    ResourceType.EXTERNAL,
    ResourceType.PREVIOUS_EXAM,
  ]).optional(),
  topic: z.string().trim().max(160).nullable().optional(),
  url: z.url().max(2048).optional(),
  verified: z.boolean().optional(),
  subjectId: z.string().min(1).nullable().optional(),
}).refine((value) => Object.keys(value).length > 0, "Provide at least one field to update.");

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const { id } = await params;
  const body = await validateJson(request, updateResourceSchema);
  if (!body.success) return body.response;

  try {
    const resource = await getPrismaClient().learningResource.update({
      where: { id },
      data: body.data,
      include: { subject: { select: { id: true, name: true, slug: true } } },
    });
    return NextResponse.json({ resource });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return NextResponse.json({ error: "Resource not found." }, { status: 404 });
    }
    throw error;
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const { id } = await params;
  try {
    await getPrismaClient().learningResource.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return NextResponse.json({ error: "Resource not found." }, { status: 404 });
    }
    throw error;
  }
}
