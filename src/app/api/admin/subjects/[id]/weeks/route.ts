import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/authorize-admin";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const weekSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(2000).optional(),
  weekNumber: z.number().int().min(1).max(52),
  position: z.number().int().min(0).max(1000).default(0),
  unitId: z.string().min(1).nullable().optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const { id } = await params;
  const weeks = await getPrismaClient().courseWeek.findMany({
    where: { subjectId: id },
    orderBy: [{ position: "asc" }, { weekNumber: "asc" }],
  });
  return NextResponse.json({ weeks });
}

export async function POST(request: Request, { params }: RouteContext) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const { id } = await params;
  const body = await validateJson(request, weekSchema);
  if (!body.success) return body.response;
  const week = await getPrismaClient().courseWeek.create({
    data: { ...body.data, subjectId: id },
  });
  await getPrismaClient().auditLog.create({
    data: {
      actorId: authorization.user.id,
      action: "COURSE_WEEK_CREATED",
      metadata: { subjectId: id, weekId: week.id },
    },
  });
  return NextResponse.json({ week }, { status: 201 });
}
