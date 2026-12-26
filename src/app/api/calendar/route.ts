import { NextResponse } from "next/server";
import { ContentStatus } from "@/generated/prisma/client";
import { getPrismaClient } from "@/lib/prisma";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const database = getPrismaClient();
  const where = {
    status: ContentStatus.PUBLISHED,
    ...(from && to ? { startsAt: { gte: new Date(from), lte: new Date(to) } } : {}),
  };
  const [events, exams] = await Promise.all([
    database.calendarEvent.findMany({
      where,
      include: { subject: { select: { id: true, name: true, slug: true } } },
      orderBy: { startsAt: "asc" },
    }),
    database.exam.findMany({
      where: {
        status: ContentStatus.PUBLISHED,
        ...(from && to ? { startsAt: { gte: new Date(from), lte: new Date(to) } } : {}),
      },
      include: { subject: { select: { id: true, name: true, slug: true } } },
      orderBy: { startsAt: "asc" },
    }),
  ]);
  return NextResponse.json({
    events: [
      ...events,
      ...exams.map((exam) => ({
        id: exam.id,
        subjectId: exam.subjectId,
        type: exam.type,
        title: exam.title || exam.subject.name,
        description: null,
        startsAt: exam.startsAt,
        endsAt: null,
        location: exam.location,
        status: exam.status,
        subject: exam.subject,
      })),
    ].sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()),
  });
}
