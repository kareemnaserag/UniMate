"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { z } from "zod";
import {
  Bell,
  BookOpen,
  CalendarDays,
  Clock3,
  Layers3,
  Video,
} from "lucide-react";

const dashboardSchema = z.object({
  profile: z.object({
    id: z.string(),
    name: z.string(),
    studentId: z.string().nullable(),
    academicYear: z.number().nullable(),
    department: z.string().nullable(),
  }),
  metrics: z.object({
    enrolledSubjects: z.number(),
    publishedLectures: z.number(),
    completedLectures: z.number(),
    lectureProgress: z.number(),
    completedTasks: z.number(),
    totalTasks: z.number(),
    watchedVideos: z.number(),
    materialDownloads: z.number(),
    quizAttempts: z.number(),
    quizAverage: z.number().nullable(),
  }),
  enrollments: z.array(z.object({
    id: z.string(),
    slug: z.string(),
    name: z.string(),
    status: z.string(),
    enrolledAt: z.string(),
  })),
  upcomingExams: z.array(z.object({
    id: z.string(),
    title: z.string().nullable(),
    type: z.string(),
    startsAt: z.string(),
    location: z.string().nullable(),
    subject: z.object({ id: z.string(), name: z.string(), slug: z.string() }),
  })),
  todayTasks: z.array(z.object({
    id: z.string(),
    title: z.string(),
    scheduledFor: z.string(),
    durationMinutes: z.number(),
    status: z.string(),
    subject: z.object({ id: z.string(), name: z.string() }).nullable(),
  })),
  notifications: z.array(z.object({
    id: z.string(),
    title: z.string(),
    body: z.string(),
    href: z.string().nullable(),
    readAt: z.string().nullable(),
    createdAt: z.string(),
  })),
  recentLectures: z.array(z.object({
    id: z.string(),
    title: z.string(),
    subject: z.string(),
    completedAt: z.string().nullable(),
  })),
  recentVideos: z.array(z.object({
    id: z.string(),
    title: z.string(),
    subject: z.string(),
    completed: z.boolean(),
    watchedSeconds: z.number(),
    updatedAt: z.string(),
  })),
  recentMaterials: z.array(z.object({
    id: z.string(),
    title: z.string(),
    subject: z.string(),
    downloadedAt: z.string(),
  })),
  weeklyActivity: z.array(z.object({ date: z.string(), count: z.number() })),
});

type DashboardData = z.infer<typeof dashboardSchema>;

export function StudentDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      try {
        const response = await fetch("/api/dashboard", { cache: "no-store" });
        if (response.status === 401) {
          if (active) {
            setAuthenticated(false);
            setLoading(false);
          }
          return;
        }
        const payload: unknown = await response.json();
        const parsed = dashboardSchema.safeParse(payload);
        if (active && parsed.success) {
          setAuthenticated(true);
          setData(parsed.data);
        }
      } catch (error) {
        console.error("Unable to load dashboard.", error);
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadDashboard();
    return () => { active = false; };
  }, []);

  if (loading) {
    return (
      <div className="page-stack">
        <section className="welcome-panel"><div className="welcome-copy"><h1>جارٍ تحميل لوحة الطالب…</h1></div></section>
      </div>
    );
  }

  if (!authenticated || !data) {
    return (
      <div className="page-stack">
        <section className="welcome-panel">
          <div className="welcome-copy">
            <span className="eyebrow">الفصل الدراسي الأول · السنة الأولى</span>
            <h1>مرحبًا بك في UniMate</h1>
            <p>سجّل دخولك للوصول إلى المقررات المسجلة ومخططك وإحصاءاتك الفعلية.</p>
          </div>
        </section>
        <section className="surface-card auth-required-card">
          <h2>ابدأ بمساحة دراستك</h2>
          <p>لا تُعرض إحصاءات وهمية قبل تسجيل الدخول ووجود نشاط فعلي.</p>
          <Link className="primary-button" href="/login">تسجيل الدخول</Link>
        </section>
      </div>
    );
  }

  const maxActivity = Math.max(1, ...data.weeklyActivity.map((day) => day.count));

  return (
    <div className="page-stack">
      <section className="welcome-panel">
        <div className="welcome-copy">
          <span className="eyebrow">الفصل الدراسي الأول · السنة الأولى</span>
          <h1>مرحبًا، {data.profile.name}</h1>
          <p>
            {data.profile.department || "القسم غير محدد"}
            {data.profile.academicYear ? ` · السنة الأكاديمية ${data.profile.academicYear}` : ""}
          </p>
        </div>
        <div className="welcome-art" aria-hidden="true">
          <div className="orbit orbit-one" />
          <div className="welcome-book"><BookOpen size={42} strokeWidth={1.5} /></div>
        </div>
      </section>

      <section className="overview-grid" aria-label="ملخص التعلم">
        <article className="overview-card">
          <div className="overview-icon icon-blue"><Layers3 size={19} /></div>
          <div><p className="overview-label">المقررات المسجلة</p><p className="overview-value">{data.metrics.enrolledSubjects}</p><p className="overview-note">حسب الالتحاق الفعلي</p></div>
        </article>
        <article className="overview-card">
          <div className="overview-icon icon-violet"><BookOpen size={19} /></div>
          <div><p className="overview-label">إكمال المحاضرات</p><p className="overview-value">{data.metrics.lectureProgress}%</p><p className="overview-note">{data.metrics.completedLectures} من {data.metrics.publishedLectures} محاضرة منشورة</p></div>
        </article>
        <article className="overview-card">
          <div className="overview-icon icon-amber"><CalendarDays size={19} /></div>
          <div><p className="overview-label">الامتحانات القادمة</p><p className="overview-value">{data.upcomingExams.length}</p><p className="overview-note">حسب الجدول المنشور</p></div>
        </article>
        <article className="overview-card">
          <div className="overview-icon icon-green"><Clock3 size={19} /></div>
          <div><p className="overview-label">مهام مكتملة</p><p className="overview-value">{data.metrics.completedTasks}</p><p className="overview-note">من أصل {data.metrics.totalTasks} مهام مسجلة</p></div>
        </article>
      </section>

      <section className="dashboard-lower">
        <article className="surface-card lower-card">
          <div className="card-heading"><div><span className="eyebrow">اليوم</span><h2>مهام الدراسة</h2></div><CalendarDays size={19} className="muted-icon" /></div>
          {data.todayTasks.length === 0 ? (
            <div className="empty-state compact-empty"><div className="empty-icon"><Clock3 size={20} /></div><p>لا توجد مهام مجدولة اليوم</p></div>
          ) : (
            <div className="dashboard-task-list">
              {data.todayTasks.map((task) => (
                <div className="dashboard-task-row" key={task.id}>
                  <span className={task.status === "COMPLETED" ? "task-dot completed" : "task-dot"} />
                  <div><strong>{task.title}</strong><small>{task.subject?.name || "دراسة عامة"} · {task.durationMinutes} دقيقة</small></div>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="surface-card lower-card">
          <div className="card-heading"><div><span className="eyebrow">الإشعارات</span><h2>آخر التحديثات</h2></div><Bell size={19} className="muted-icon" /></div>
          {data.notifications.length === 0 ? (
            <div className="empty-state compact-empty"><div className="empty-icon"><Bell size={20} /></div><p>لا توجد إشعارات مسجلة</p></div>
          ) : (
            <div className="dashboard-notification-list">
              {data.notifications.slice(0, 5).map((notification) => (
                <Link className="dashboard-notification-row" href={notification.href || "/notifications"} key={notification.id}>
                  <strong>{notification.title}</strong><small>{notification.body}</small>
                </Link>
              ))}
            </div>
          )}
        </article>
      </section>

      <section className="dashboard-lower">
        <article className="surface-card lower-card">
          <div className="card-heading"><div><span className="eyebrow">النشاط الأسبوعي</span><h2>آخر 7 أيام</h2></div></div>
          <div className="activity-bars">
            {data.weeklyActivity.map((day) => (
              <div className="activity-bar-column" key={day.date}>
                <span style={{ height: `${day.count === 0 ? 4 : Math.max(8, Math.round((day.count / maxActivity) * 76))}px` }} />
                <small>{new Date(`${day.date}T12:00:00`).toLocaleDateString("ar-EG", { weekday: "narrow" })}</small>
              </div>
            ))}
          </div>
        </article>
        <article className="surface-card lower-card">
          <div className="card-heading"><div><span className="eyebrow">المواد والأداء</span><h2>ملخص النشاط</h2></div></div>
          <div className="dashboard-stat-list">
            <div><span><Video size={15} /> فيديو مكتمل</span><strong>{data.metrics.watchedVideos}</strong></div>
            <div><span><BookOpen size={15} /> ملفات تم تنزيلها</span><strong>{data.metrics.materialDownloads}</strong></div>
            <div><span><Clock3 size={15} /> محاولات اختبارات</span><strong>{data.metrics.quizAttempts}</strong></div>
            <div><span><Layers3 size={15} /> متوسط الاختبارات</span><strong>{data.metrics.quizAverage === null ? "غير متاح" : `${data.metrics.quizAverage}%`}</strong></div>
          </div>
        </article>
      </section>

      <section className="dashboard-lower">
        <article className="surface-card lower-card">
          <div className="card-heading"><div><span className="eyebrow">تابع التعلم</span><h2>آخر المحاضرات والفيديوهات</h2></div></div>
          {data.recentLectures.length === 0 && data.recentVideos.length === 0 ? (
            <div className="empty-state compact-empty"><p>لا يوجد نشاط تعلم مسجل بعد</p></div>
          ) : (
            <div className="dashboard-recent-list">
              {data.recentLectures.map((item) => (
                <div className="dashboard-recent-row" key={`lecture-${item.id}`}><BookOpen size={16} /><div><strong>{item.title}</strong><small>{item.subject}</small></div></div>
              ))}
              {data.recentVideos.map((item) => (
                <div className="dashboard-recent-row" key={`video-${item.id}`}><Video size={16} /><div><strong>{item.title}</strong><small>{item.subject} · {item.completed ? "مكتمل" : "قيد المشاهدة"}</small></div></div>
              ))}
            </div>
          )}
        </article>
        <article className="surface-card lower-card">
          <div className="card-heading"><div><span className="eyebrow">قريبًا</span><h2>الامتحانات القادمة</h2></div></div>
          {data.upcomingExams.length === 0 ? (
            <div className="empty-state compact-empty"><p>لا توجد امتحانات منشورة</p></div>
          ) : (
            <div className="dashboard-recent-list">
              {data.upcomingExams.map((exam) => (
                <div className="dashboard-recent-row" key={exam.id}><CalendarDays size={16} /><div><strong>{exam.title || exam.subject.name}</strong><small>{exam.subject.name} · {new Date(exam.startsAt).toLocaleString("ar-EG")}</small></div></div>
              ))}
            </div>
          )}
        </article>
      </section>
    </div>
  );
}
