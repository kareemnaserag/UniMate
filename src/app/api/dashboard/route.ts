import { NextResponse } from "next/server";
import { ContentStatus, StudyTaskStatus } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { getPrismaClient } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const database = getPrismaClient();
  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(now);
  todayEnd.setHours(23, 59, 59, 999);
  const weekStart = new Date(todayStart);
  weekStart.setDate(weekStart.getDate() - 6);

  const [
    profile,
    enrollments,
    upcomingExams,
    todayTasks,
    completedTasks,
    totalTasks,
    watchedVideos,
    materialDownloads,
    quizAttempts,
    notifications,
    recentLectureProgress,
    recentVideoProgress,
    recentDownloads,
  ] = await Promise.all([
    database.user.findUnique({
      where: { id: user.id },
      select: { id: true, name: true, studentId: true, academicYear: true, department: true, status: true },
    }),
    database.subjectEnrollment.findMany({
      where: { userId: user.id },
      include: { subject: { select: { id: true, slug: true, name: true, status: true } } },
      orderBy: { enrolledAt: "desc" },
    }),
    database.exam.findMany({
      where: {
        status: ContentStatus.PUBLISHED,
        startsAt: { gte: now },
        subject: { enrollments: { some: { userId: user.id } } },
      },
      include: { subject: { select: { id: true, name: true, slug: true } } },
      orderBy: { startsAt: "asc" },
      take: 5,
    }),
    database.studyTask.findMany({
      where: { userId: user.id, scheduledFor: { gte: todayStart, lte: todayEnd } },
      include: { subject: { select: { id: true, name: true } } },
      orderBy: { scheduledFor: "asc" },
    }),
    database.studyTask.count({
      where: { userId: user.id, status: StudyTaskStatus.COMPLETED },
    }),
    database.studyTask.count({ where: { userId: user.id } }),
    database.videoProgress.count({ where: { userId: user.id, completed: true } }),
    database.materialDownload.count({ where: { userId: user.id } }),
    database.quizAttempt.findMany({
      where: { userId: user.id },
      select: { id: true, score: true, maxScore: true, createdAt: true },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    database.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    database.userProgress.findMany({
      where: { userId: user.id, completedAt: { not: null } },
      include: { lecture: { include: { chapter: { include: { subject: true } } } } },
      orderBy: { completedAt: "desc" },
      take: 5,
    }),
    database.videoProgress.findMany({
      where: { userId: user.id },
      include: { video: { include: { subject: true } } },
      orderBy: { updatedAt: "desc" },
      take: 5,
    }),
    database.materialDownload.findMany({
      where: { userId: user.id },
      include: { material: { include: { subject: true } } },
      orderBy: { downloadedAt: "desc" },
      take: 5,
    }),
  ]);

  const enrolledSubjectIds = enrollments.map(({ subject }) => subject.id);
  const [publishedLectures, lecturesCompleted] = enrolledSubjectIds.length === 0
    ? [0, 0]
    : await Promise.all([
        database.lecture.count({
          where: {
            status: ContentStatus.PUBLISHED,
            chapter: { subjectId: { in: enrolledSubjectIds } },
          },
        }),
        database.userProgress.count({
          where: {
            userId: user.id,
            completedAt: { not: null },
            lecture: {
              status: ContentStatus.PUBLISHED,
              chapter: { subjectId: { in: enrolledSubjectIds } },
            },
          },
        }),
      ]);

  const publishedLectureRows = enrolledSubjectIds.length === 0
    ? []
    : await database.lecture.findMany({
        where: {
          status: ContentStatus.PUBLISHED,
          chapter: { subjectId: { in: enrolledSubjectIds } },
        },
        select: { chapter: { select: { subjectId: true } } },
      });
  const completedCountsBySubject = enrolledSubjectIds.length === 0
    ? []
    : await database.userProgress.findMany({
        where: {
          userId: user.id,
          completedAt: { not: null },
          lecture: {
            status: ContentStatus.PUBLISHED,
            chapter: { subjectId: { in: enrolledSubjectIds } },
          },
        },
        select: { lecture: { select: { chapter: { select: { subjectId: true } } } } },
      });

  const publishedBySubject = new Map<string, number>();
  for (const row of publishedLectureRows) {
    const subjectId = row.chapter.subjectId;
    publishedBySubject.set(subjectId, (publishedBySubject.get(subjectId) ?? 0) + 1);
  }
  const completedBySubject = new Map<string, number>();
  for (const row of completedCountsBySubject) {
    const subjectId = row.lecture.chapter.subjectId;
    completedBySubject.set(subjectId, (completedBySubject.get(subjectId) ?? 0) + 1);
  }

  const progressPercent = publishedLectures === 0
    ? 0
    : Math.round((lecturesCompleted / publishedLectures) * 100);

  const quizTotalScore = quizAttempts.reduce((sum, attempt) => sum + attempt.score, 0);
  const quizMaxScore = quizAttempts.reduce((sum, attempt) => sum + attempt.maxScore, 0);
  const quizAverage = quizMaxScore === 0
    ? null
    : Math.round((quizTotalScore / quizMaxScore) * 100);

  const [
    lectureActivity,
    videoActivity,
    taskActivity,
    downloadActivity,
  ] = await Promise.all([
    database.userProgress.findMany({
      where: { userId: user.id, completedAt: { gte: weekStart } },
      select: { completedAt: true },
    }),
    database.videoProgress.findMany({
      where: { userId: user.id, updatedAt: { gte: weekStart } },
      select: { updatedAt: true },
    }),
    database.studyTask.findMany({
      where: { userId: user.id, status: StudyTaskStatus.COMPLETED, updatedAt: { gte: weekStart } },
      select: { updatedAt: true },
    }),
    database.materialDownload.findMany({
      where: { userId: user.id, downloadedAt: { gte: weekStart } },
      select: { downloadedAt: true },
    }),
  ]);

  const weeklyActivity = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(weekStart);
    day.setDate(day.getDate() + index);
    const dayKey = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
    const count = (items: Array<{ completedAt?: Date | null; updatedAt?: Date | null; downloadedAt?: Date | null }>) =>
      items.filter((item) => {
        const date = item.completedAt ?? item.updatedAt ?? item.downloadedAt;
        if (!date) return false;
        const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
        return dateKey === dayKey;
      }).length;
    return {
      date: dayKey,
      count: count(lectureActivity) + count(videoActivity) + count(taskActivity) + count(downloadActivity),
    };
  });

  return NextResponse.json({
    profile,
    metrics: {
      enrolledSubjects: enrollments.length,
      publishedLectures,
      completedLectures: lecturesCompleted,
      lectureProgress: progressPercent,
      completedTasks,
      totalTasks,
      watchedVideos,
      materialDownloads,
      quizAttempts: quizAttempts.length,
      quizAverage,
    },
    enrollments: enrollments.map(({ subject, enrolledAt }) => {
      const subjectPublishedLectures = publishedBySubject.get(subject.id) ?? 0;
      const subjectCompletedLectures = completedBySubject.get(subject.id) ?? 0;
      return {
        ...subject,
        enrolledAt,
        publishedLectures: subjectPublishedLectures,
        completedLectures: subjectCompletedLectures,
        lectureProgress: subjectPublishedLectures === 0
          ? 0
          : Math.round((subjectCompletedLectures / subjectPublishedLectures) * 100),
      };
    }),
    upcomingExams,
    todayTasks,
    notifications,
    recentLectures: recentLectureProgress.map((item) => ({
      id: item.lecture.id,
      title: item.lecture.title,
      subject: item.lecture.chapter.subject.name,
      completedAt: item.completedAt,
    })),
    recentVideos: recentVideoProgress.map((item) => ({
      id: item.video.id,
      title: item.video.title,
      subject: item.video.subject.name,
      completed: item.completed,
      watchedSeconds: item.watchedSeconds,
      updatedAt: item.updatedAt,
    })),
    recentMaterials: recentDownloads.map((item) => ({
      id: item.material.id,
      title: item.material.title,
      subject: item.material.subject.name,
      downloadedAt: item.downloadedAt,
    })),
    weeklyActivity,
  });
}
