import { NextResponse } from "next/server";
import { StudyTaskStatus } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const taskSchema = z.object({
  title: z.string().trim().min(1).max(160),
  notes: z.string().trim().max(2000).optional(),
  subjectId: z.string().min(1).nullable().optional(),
  scheduledFor: z.iso.datetime(),
  durationMinutes: z.number().int().min(5).max(720),
  priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).default("NORMAL"),
  deadlineAt: z.iso.datetime().nullable().optional(),
  remindAt: z.iso.datetime().nullable().optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const tasks = await getPrismaClient().studyTask.findMany({
    where: { userId: user.id },
    include: { subject: { select: { id: true, name: true } } },
    orderBy: [{ scheduledFor: "asc" }, { createdAt: "asc" }],
  });
  return NextResponse.json({ tasks });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const body = await validateJson(request, taskSchema);
  if (!body.success) return body.response;

  if (body.data.subjectId) {
    const subject = await getPrismaClient().subject.findUnique({
      where: { id: body.data.subjectId },
      select: { id: true },
    });
    if (!subject) return NextResponse.json({ error: "Subject not found." }, { status: 400 });
  }

  const task = await getPrismaClient().studyTask.create({
    data: {
      ...body.data,
      scheduledFor: new Date(body.data.scheduledFor),
      status: StudyTaskStatus.PENDING,
      userId: user.id,
      priority: body.data.priority,
      deadlineAt: body.data.deadlineAt ? new Date(body.data.deadlineAt) : null,
      remindAt: body.data.remindAt ? new Date(body.data.remindAt) : null,
    },
    include: { subject: { select: { id: true, name: true } } },
  });
  if (body.data.remindAt) {
    await getPrismaClient().studyReminder.create({
      data: {
        taskId: task.id,
        channel: "IN_APP",
        scheduledAt: new Date(body.data.remindAt),
      },
    });
  }
  return NextResponse.json({ task }, { status: 201 });
}
