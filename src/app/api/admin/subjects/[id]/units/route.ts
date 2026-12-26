import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/authorize-admin";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const unitSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(2000).optional(),
  position: z.number().int().min(0).max(1000).default(0),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const { id } = await params;
  const units = await getPrismaClient().courseUnit.findMany({
    where: { subjectId: id },
    orderBy: { position: "asc" },
  });
  return NextResponse.json({ units });
}

export async function POST(request: Request, { params }: RouteContext) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const { id } = await params;
  const body = await validateJson(request, unitSchema);
  if (!body.success) return body.response;
  const unit = await getPrismaClient().courseUnit.create({
    data: { ...body.data, subjectId: id },
  });
  await getPrismaClient().auditLog.create({
    data: {
      actorId: authorization.user.id,
      action: "COURSE_UNIT_CREATED",
      metadata: { subjectId: id, unitId: unit.id },
    },
  });
  return NextResponse.json({ unit }, { status: 201 });
}
