import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/authorize-admin";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const materialSchema = z.object({
  subjectId: z.string().min(1),
  lectureId: z.string().min(1).nullable().optional(),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(3000).optional(),
  type: z.string().trim().min(1).max(60),
  fileName: z.string().trim().min(1).max(180),
  mimeType: z.string().trim().min(1).max(180),
  byteSize: z.number().int().min(1).max(20 * 1024 * 1024),
  storageKey: z.string().trim().min(1).max(512),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
});

export async function POST(request: Request) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const body = await validateJson(request, materialSchema);
  if (!body.success) return body.response;

  const database = getPrismaClient();
  const subject = await database.subject.findUnique({
    where: { id: body.data.subjectId },
    select: { id: true },
  });
  if (!subject) return NextResponse.json({ error: "المقرر غير موجود." }, { status: 400 });

  const material = await database.learningMaterial.create({
    data: {
      ...body.data,
      publishedAt: body.data.status === "PUBLISHED" ? new Date() : null,
      createdById: authorization.user.id,
    },
  });
  await database.auditLog.create({
    data: {
      actorId: authorization.user.id,
      action: "LEARNING_MATERIAL_CREATED",
      metadata: { subjectId: body.data.subjectId, materialId: material.id, storageKey: body.data.storageKey },
    },
  });
  return NextResponse.json({ material }, { status: 201 });
}
