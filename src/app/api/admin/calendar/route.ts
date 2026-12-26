import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/authorize-admin";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const eventSchema = z.object({
  subjectId: z.string().min(1).nullable().optional(),
  type: z.enum(["MIDTERM", "FINAL", "QUIZ", "PRACTICAL", "ASSIGNMENT", "ACADEMIC"]),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(3000).nullable().optional(),
  startsAt: z.iso.datetime(),
  endsAt: z.iso.datetime().nullable().optional(),
  location: z.string().trim().max(160).nullable().optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("PUBLISHED"),
});

export async function POST(request: Request) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const body = await validateJson(request, eventSchema);
  if (!body.success) return body.response;
  if (body.data.endsAt && new Date(body.data.endsAt) < new Date(body.data.startsAt)) {
    return NextResponse.json({ error: "وقت الانتهاء يجب ألا يسبق وقت البدء." }, { status: 400 });
  }
  const event = await getPrismaClient().calendarEvent.create({
    data: {
      subjectId: body.data.subjectId ?? undefined,
      type: body.data.type,
      title: body.data.title,
      description: body.data.description ?? undefined,
      startsAt: new Date(body.data.startsAt),
      endsAt: body.data.endsAt ? new Date(body.data.endsAt) : undefined,
      location: body.data.location ?? undefined,
      status: body.data.status,
    },
  });
  await getPrismaClient().auditLog.create({
    data: {
      actorId: authorization.user.id,
      action: "CALENDAR_EVENT_CREATED",
      metadata: { eventId: event.id, type: event.type },
    },
  });
  return NextResponse.json({ event }, { status: 201 });
}
