import { NextResponse } from "next/server";
import { ContentStatus, StudyTaskStatus } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const suggestionSchema = z.object({
  startDate: z.iso.datetime(),
  availableHoursPerDay: z.number().min(0.5).max(12),
  revisionDays: z.number().int().min(0).max(14).default(2),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const body = await validateJson(request, suggestionSchema);
  if (!body.success) return body.response;

  const database = getPrismaClient();
  const [exams, lectures, completedLectures, pendingTasks] = await Promise.all([
    database.exam.findMany({
      where: { status: ContentStatus.PUBLISHED, startsAt: { gte: new Date(body.data.startDate) } },
      include: { subject: { select: { id: true, name: true } } },
      orderBy: { startsAt: "asc" },
    }),
    database.lecture.findMany({
      where: { status: ContentStatus.PUBLISHED },
      include: { chapter: { select: { subjectId: true, subject: { select: { id: true, name: true } } } } },
    }),
    database.userProgress.findMany({
      where: { userId: user.id, completedAt: { not: null } },
      select: { lectureId: true },
    }),
    database.studyTask.findMany({
      where: { userId: user.id, status: StudyTaskStatus.PENDING },
      include: { subject: { select: { id: true, name: true } } },
    }),
  ]);

  const completedIds = new Set(completedLectures.map((item) => item.lectureId));
  const unfinishedBySubject = new Map<string, { subjectId: string; name: string; count: number }>();
  for (const lecture of lectures) {
    if (completedIds.has(lecture.id)) continue;
    const subject = lecture.chapter.subject;
    const current = unfinishedBySubject.get(subject.id);
    unfinishedBySubject.set(subject.id, {
      subjectId: subject.id,
      name: subject.name,
      count: (current?.count ?? 0) + 1,
    });
  }

  const suggestions: Array<{
    date: string;
    subjectId: string | null;
    subjectName: string;
    title: string;
    durationMinutes: number;
    reason: string;
  }> = [];
  const start = new Date(body.data.startDate);
  const nearestExam = exams[0];
  const horizonDays = nearestExam
    ? Math.max(1, Math.min(30, Math.ceil((nearestExam.startsAt.getTime() - start.getTime()) / 86400000)))
    : 14;
  const dailyMinutes = Math.max(30, Math.round(body.data.availableHoursPerDay * 60));
  const subjectLoads = [...unfinishedBySubject.values()].sort((a, b) => b.count - a.count);
  let cursor = 0;

  for (let day = 0; day < horizonDays; day++) {
    const date = new Date(start);
    date.setDate(date.getDate() + day);
    const daysUntilExam = nearestExam
      ? Math.ceil((nearestExam.startsAt.getTime() - date.getTime()) / 86400000)
      : horizonDays;
    if (daysUntilExam <= body.data.revisionDays) {
      suggestions.push({
        date: date.toISOString(),
        subjectId: nearestExam?.subjectId ?? null,
        subjectName: nearestExam?.subject.name ?? "المراجعة العامة",
        title: nearestExam ? `مراجعة سريعة قبل الامتحان` : "مراجعة غير معلقة بامتحان",
        durationMinutes: dailyMinutes,
        reason: `أيام المراجعة القريبة من موعد الامتحان؛ أيام مراجعة محددة: ${body.data.revisionDays}.`,
      });
      continue;
    }
    const subject = subjectLoads[cursor % Math.max(1, subjectLoads.length)];
    cursor++;
    if (subject) {
      suggestions.push({
        date: date.toISOString(),
        subjectId: subject.subjectId,
        subjectName: subject.name,
        title: `إكمال المحاضرات غير المنتهية`,
        durationMinutes: dailyMinutes,
        reason: `تنظيم تلقائي بقواعد قرب الامتحان وعدد المحاضرات غير المنتهية (${subject.count}).`,
      });
    }
  }

  return NextResponse.json({
    mode: "rule-based",
    disclaimer: "اقتراح موزون بقاعدة حسابية، وليس توصية من نموذج ذكاء اصطناعي.",
    suggestions,
    inputSummary: {
      availableHoursPerDay: body.data.availableHoursPerDay,
      revisionDays: body.data.revisionDays,
      unfinishedLectures: lectures.filter((lecture) => !completedIds.has(lecture.id)).length,
      pendingTasks: pendingTasks.length,
      publishedExams: exams.length,
      nearestExamDate: nearestExam?.startsAt ?? null,
    },
  });
}
