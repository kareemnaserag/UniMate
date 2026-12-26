import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/authorize-admin";
import { getPrismaClient } from "@/lib/prisma";

export async function POST() {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const database = getPrismaClient();
  const now = new Date();
  const due = await database.studyReminder.findMany({
    where: { sentAt: null, scheduledAt: { lte: now } },
    include: { task: { select: { id: true, title: true, userId: true } } },
  });
  for (const reminder of due) {
    await database.$transaction([
      database.notification.create({
        data: {
          userId: reminder.task.userId,
          title: "تذكير بمهمة الدراسة",
          body: reminder.task.title,
          href: "/planner",
        },
      }),
      database.studyReminder.update({
        where: { id: reminder.id },
        data: { sentAt: now },
      }),
    ]);
  }
  return NextResponse.json({ processed: due.length });
}
