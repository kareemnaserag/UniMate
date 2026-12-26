import { NextResponse } from "next/server";
import { ContentStatus, StudyTaskStatus, UserStatus } from "@/generated/prisma/client";
import { authorizeAdmin } from "@/lib/authorize-admin";
import { getPrismaClient } from "@/lib/prisma";

export async function GET() {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const database = getPrismaClient();
  const [
    totalStudents,
    pendingStudents,
    activeStudents,
    suspendedStudents,
    subjectCount,
    lectureCount,
    materialCount,
    videoCount,
    quizAttemptCount,
    pendingStudyTasks,
    completedStudyTasks,
    recentAudit,
  ] = await Promise.all([
    database.user.count({ where: { roles: { some: { role: { key: "STUDENT" } } } } }),
    database.user.count({ where: { status: UserStatus.PENDING } }),
    database.user.count({ where: { status: UserStatus.ACTIVE } }),
    database.user.count({ where: { status: UserStatus.SUSPENDED } }),
    database.subject.count(),
    database.lecture.count(),
    database.learningMaterial.count(),
    database.courseVideo.count(),
    database.quizAttempt.count(),
    database.studyTask.count({ where: { status: StudyTaskStatus.PENDING } }),
    database.studyTask.count({ where: { status: StudyTaskStatus.COMPLETED } }),
    database.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 12 }),
  ]);

  return NextResponse.json({
    metrics: {
      totalStudents,
      pendingStudents,
      activeStudents,
      suspendedStudents,
      subjectCount,
      lectureCount,
      publishedLectures: await database.lecture.count({ where: { status: ContentStatus.PUBLISHED } }),
      materialCount,
      videoCount,
      quizAttemptCount,
      pendingStudyTasks,
      completedStudyTasks,
    },
    recentAudit,
  });
}
