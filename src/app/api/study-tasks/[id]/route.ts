import { NextResponse } from "next/server";
import { StudyTaskStatus } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const updateTaskSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
  subjectId: z.string().min(1).nullable().optional(),
  scheduledFor: z.iso.datetime().optional(),
  durationMinutes: z.number().int().min(5).max(720).optional(),
  priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).optional(),
  deadlineAt: z.iso.datetime().nullable().optional(),
  remindAt: z.iso.datetime().nullable().optional(),
  status: z.enum([StudyTaskStatus.PENDING, StudyTaskStatus.COMPLETED]).optional(),
}).refine((value) => Object.keys(value).length > 0, "Provide at least one field to update.");

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { id } = await params;
  const body = await validateJson(request, updateTaskSchema);
  if (!body.success) return body.response;

  const database = getPrismaClient();
  const existing = await database.studyTask.findUnique({
    where: { id },
    select: { id: true, userId: true },
  });
  if (!existing) return NextResponse.json({ error: "Study task not found." }, { status: 404 });
  if (existing.userId !== user.id) return NextResponse.json({ error: "Access denied." }, { status: 403 });

  const data = {
    ...body.data,
    scheduledFor: body.data.scheduledFor ? new Date(body.data.scheduledFor) : undefined,
    deadlineAt: body.data.deadlineAt ? new Date(body.data.deadlineAt) : body.data.deadlineAt === null ? null : undefined,
    remindAt: body.data.remindAt ? new Date(body.data.remindAt) : body.data.remindAt === null ? null : undefined,
  };
  const task = await database.studyTask.update({
    where: { id },
    data,
    include: { subject: { select: { id: true, name: true } } },
  });
  if (body.data.remindAt) {
    await database.studyReminder.deleteMany({ where: { taskId: id, sentAt: null } });
    await database.studyReminder.create({
      data: {
        taskId: id,
        channel: "IN_APP",
        scheduledAt: new Date(body.data.remindAt),
      },
    });
  } else if (body.data.remindAt === null) {
    await database.studyReminder.deleteMany({ where: { taskId: id, sentAt: null } });
  }
  return NextResponse.json({ task });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { id } = await params;
  const database = getPrismaClient();
  const existing = await database.studyTask.findUnique({
    where: { id },
    select: { id: true, userId: true },
  });
  if (!existing) return NextResponse.json({ error: "Study task not found." }, { status: 404 });
  if (existing.userId !== user.id) return NextResponse.json({ error: "Access denied." }, { status: 403 });

  await database.studyTask.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
