import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminSubjectManager } from "@/components/admin-subject-manager";
import { PageLoading } from "@/components/page-loading";
import { AuthError, requireAnyRole } from "@/lib/auth";
import { getPrismaClient } from "@/lib/prisma";
import { RoleKey } from "@/generated/prisma/client";
import { AdminOverview } from "@/components/admin-overview";

export default function AdminPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <AdminDashboard />
    </Suspense>
  );
}

async function AdminDashboard() {
  try {
    await requireAnyRole([RoleKey.ADMIN, RoleKey.SUPER_ADMIN]);
  } catch (error) {
    if (error instanceof AuthError) {
      redirect(error.status === 401 ? "/login" : "/");
    }
    throw error;
  }

  const database = getPrismaClient();
  const [subjects, semesters, metricsData, recentAudit] = await Promise.all([
    database.subject.findMany({
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        position: true,
        semester: { select: { id: true, code: true, name: true, isConfigured: true } },
      },
      orderBy: [{ semester: { code: "asc" } }, { position: "asc" }],
    }),
    database.semester.findMany({
      select: { id: true, code: true, name: true, isConfigured: true },
      orderBy: { code: "asc" },
    }),
    Promise.all([
      database.user.count({ where: { roles: { some: { role: { key: "STUDENT" } } } } }),
      database.user.count({ where: { status: "PENDING" } }),
      database.user.count({ where: { status: "ACTIVE" } }),
      database.user.count({ where: { status: "SUSPENDED" } }),
      database.subject.count(),
      database.lecture.count(),
      database.lecture.count({ where: { status: "PUBLISHED" } }),
      database.learningMaterial.count(),
      database.courseVideo.count(),
      database.quizAttempt.count(),
      database.studyTask.count({ where: { status: "PENDING" } }),
      database.studyTask.count({ where: { status: "COMPLETED" } }),
    ]),
    database.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 12 }),
  ]);

  const [
    totalStudents,
    pendingStudents,
    activeStudents,
    suspendedStudents,
    subjectCount,
    lectureCount,
    publishedLectures,
    materialCount,
    videoCount,
    quizAttemptCount,
    pendingStudyTasks,
    completedStudyTasks,
  ] = metricsData;

  return (
    <div className="page-stack">
      <AdminOverview
        metrics={{
          totalStudents,
          pendingStudents,
          activeStudents,
          suspendedStudents,
          subjectCount,
          lectureCount,
          publishedLectures,
          materialCount,
          videoCount,
          quizAttemptCount,
          pendingStudyTasks,
          completedStudyTasks,
        }}
        recentAudit={recentAudit}
      />
      <AdminSubjectManager initialSubjects={subjects} semesters={semesters} />
    </div>
  );
}
