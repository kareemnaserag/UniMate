"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { z } from "zod";
import {
  ArrowLeft,
  Bell,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  FileText,
  GraduationCap,
  PlayCircle,
  Sparkles,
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
    publishedLectures: z.number(),
    completedLectures: z.number(),
    lectureProgress: z.number(),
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

const arabicSubjectNames: Record<string, string> = {
  "communication-skills": "مهارات الاتصال",
  electronics: "الإلكترونيات",
  english: "اللغة الإنجليزية",
  fundamentals: "أساسيات الحاسب",
  "human-rights": "حقوق الإنسان",
  "math-1": "رياضيات 1",
  "scientific-thinking": "التفكير العلمي",
  "math-0": "رياضيات 0",
};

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
      <div aria-busy="true" aria-label="جارٍ تحميل لوحة الطالب" className="page-stack dashboard-home dashboard-loading">
        <section className="welcome-panel dashboard-skeleton-hero"><div className="welcome-copy"><span className="dashboard-skeleton-line dashboard-skeleton-short" /><span className="dashboard-skeleton-line dashboard-skeleton-title" /><span className="dashboard-skeleton-line dashboard-skeleton-copy" /></div></section>
        <div className="dashboard-stat-grid" aria-hidden="true">
          {[0, 1, 2, 3].map((item) => <div className="dashboard-stat-card dashboard-skeleton-card" key={item}><span /><i /><b /></div>)}
        </div>
        <div className="dashboard-skeleton-grid" aria-hidden="true"><div /><div /></div>
      </div>
    );
  }

  if (!authenticated || !data) {
    return (
      <div className="page-stack dashboard-home">
        <section className="welcome-panel">
          <div className="welcome-copy">
            <span className="eyebrow">السنة الأولى · الفصل الدراسي الأول</span>
            <h1>مرحبًا بك في UniMate</h1>
            <p>مساحتك للمذاكرة والمقررات والمواعيد وخطة دراسية منظمة.</p>
          </div>
        </section>
        <section className="surface-card auth-required-card">
          <h2>ابدأ مساحتك الدراسية</h2>
          <p>سجّل دخولك للوصول إلى المقررات المسجلة وتفاصيل تقدمك الفعلية.</p>
          <Link className="primary-button" href="/login">تسجيل الدخول</Link>
        </section>
      </div>
    );
  }

  const maxActivity = Math.max(1, ...data.weeklyActivity.map((day) => day.count));
  const todayDate = new Intl.DateTimeFormat("ar-EG", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
  const courses = data.enrollments.length > 0
    ? data.enrollments
    : [];

  return (
    <div className="page-stack dashboard-home">
      <section className="welcome-panel">
        <div className="welcome-copy">
          <span className="eyebrow"><Sparkles size={14} /> {todayDate}</span>
          <h1>مرحبًا، {data.profile.name}</h1>
          <p>{data.profile.department || "القسم غير محدد"} · السنة الأكاديمية {data.profile.academicYear || 1}</p>
          <div className="dashboard-welcome-actions">
            <Link className="dashboard-welcome-button" href="/courses"><BookOpen size={16} /> متابعة مقرراتي</Link>
            <Link className="dashboard-welcome-quiet" href="/planner">خطة المذاكرة <ArrowLeft size={15} /></Link>
          </div>
        </div>
        <div className="dashboard-welcome-aside" aria-hidden="true"><span><GraduationCap size={34} /></span><i /><i /><i /></div>
      </section>

      <section className="dashboard-stat-grid" aria-label="ملخص الأداء الدراسي">
        <article className="dashboard-stat-card">
          <span className="dashboard-stat-icon"><GraduationCap size={18} /></span>
          <div><small>المقررات المسجلة</small><strong>{data.metrics.enrolledSubjects}</strong><span>مقرر دراسي</span></div>
        </article>
        <article className="dashboard-stat-card">
          <span className="dashboard-stat-icon"><BookOpen size={18} /></span>
          <div><small>المحاضرات المكتملة</small><strong>{data.metrics.completedLectures}<em> / {data.metrics.publishedLectures}</em></strong><span>من إجمالي محاضرات مقرراتك</span></div>
        </article>
        <article className="dashboard-stat-card">
          <span className="dashboard-stat-icon"><ClipboardCheck size={18} /></span>
          <div><small>المهام المنجزة</small><strong>{data.metrics.completedTasks}<em> / {data.metrics.totalTasks}</em></strong><span>مهمة دراسية</span></div>
        </article>
        <article className="dashboard-stat-card">
          <span className="dashboard-stat-icon"><ChartIcon /></span>
          <div><small>متوسط الاختبارات</small><strong>{data.metrics.quizAverage === null ? "—" : `${data.metrics.quizAverage}%`}</strong><span>{data.metrics.quizAttempts} محاولة اختبار</span></div>
        </article>
      </section>

      <div className="dashboard-primary-grid">
        <section className="surface-card dashboard-section-card">
          <div className="card-heading">
            <div><span className="eyebrow">مقرراتي</span><h2>تابع التعلم</h2></div>
            <Link className="dashboard-link" href="/courses">عرض الكل <ArrowLeft size={14} /></Link>
          </div>
          {courses.length === 0 ? (
            <div className="dashboard-course-empty">
              <p>لا توجد مقررات مسجلة حاليًا.</p>
              <Link className="secondary-button" href="/courses">استعراض المقررات</Link>
            </div>
          ) : (
            <div className="dashboard-course-grid">
              {courses.slice(0, 6).map((course) => (
                <Link className="dashboard-course-link" href={`/subjects/${course.slug}`} key={course.id}>
                  <span className="dashboard-course-icon"><BookOpen size={17} /></span>
                  <span>
                    <strong>{arabicSubjectNames[course.slug] || course.name}</strong>
                    <small>{course.completedLectures} من {course.publishedLectures} محاضرة · {course.lectureProgress}%</small>
                  </span>
                  <ArrowLeft className="dashboard-course-arrow" size={14} />
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="surface-card dashboard-section-card dashboard-progress-card">
          <div className="card-heading">
            <div><span className="eyebrow">التقدم الأسبوعي</span><h2>نشاط الدراسة</h2></div>
            <Link className="dashboard-link" href="/progress" aria-label="عرض تقدمي"><ChartIcon /></Link>
          </div>
          <div className="dashboard-progress-total">
            <strong>{data.metrics.lectureProgress}%</strong>
            <span>إكمال المحاضرات</span>
          </div>
          <p className="dashboard-progress-caption">{data.metrics.completedLectures} محاضرة مكتملة من {data.metrics.publishedLectures}</p>
          <div className="dashboard-progress-chart" aria-label="النشاط خلال آخر 7 أيام">
            {data.weeklyActivity.map((day) => (
              <div className="dashboard-progress-day" key={day.date}>
                <span>
                  <i style={{ height: `${day.count === 0 ? 5 : Math.max(12, Math.round((day.count / maxActivity) * 70))}px` }} />
                </span>
                <small>{new Date(`${day.date}T12:00:00`).toLocaleDateString("ar-EG", { weekday: "narrow" })}</small>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="dashboard-primary-grid">
        <section className="surface-card dashboard-section-card">
          <div className="card-heading">
            <div><span className="eyebrow">مهام اليوم</span><h2>خطتك القريبة</h2></div>
            <Link className="dashboard-link" href="/planner">إدارة الخطة <ArrowLeft size={14} /></Link>
          </div>
          {data.todayTasks.length === 0 ? (
            <p className="dashboard-empty-note">لا توجد مهام مجدولة اليوم. يمكنك إضافة مهمة من مخطط الدراسة.</p>
          ) : (
            <div className="dashboard-task-list">
              {data.todayTasks.slice(0, 5).map((task) => (
                <div className="dashboard-task-row" key={task.id}>
                  {task.status === "COMPLETED"
                    ? <CheckCircle2 className="task-dot completed" size={17} />
                    : <Clock3 className="task-dot" size={17} />}
                  <div>
                    <strong>{task.title}</strong>
                    <small>{task.subject?.name || "دراسة عامة"} · {task.durationMinutes} دقيقة</small>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="surface-card dashboard-section-card">
          <div className="card-heading">
            <div><span className="eyebrow">قريبًا</span><h2>الامتحانات</h2></div>
            <Link className="dashboard-link" href="/exams">الجدول <ArrowLeft size={14} /></Link>
          </div>
          {data.upcomingExams.length === 0 ? (
            <p className="dashboard-empty-note">لم تُنشر مواعيد امتحانات حتى الآن.</p>
          ) : (
            <div className="dashboard-continuation">
              {data.upcomingExams.slice(0, 3).map((exam) => (
                <div className="dashboard-continuation-item" key={exam.id}>
                  <CalendarDays size={17} />
                  <span>
                    <strong>{exam.title || arabicSubjectNames[exam.subject.slug] || exam.subject.name}</strong>
                    <small>{new Date(exam.startsAt).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" })}</small>
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="dashboard-primary-grid">
        <section className="surface-card dashboard-section-card">
          <div className="card-heading">
            <div><span className="eyebrow">استمر من حيث توقفت</span><h2>آخر النشاط الدراسي</h2></div>
          </div>
          <div className="dashboard-continuation">
            {data.recentLectures.map((item) => (
              <div className="dashboard-continuation-item" key={`lecture-${item.id}`}>
                <BookOpen size={17} />
                <span><strong>{item.title}</strong><small>{item.subject} · محاضرة مكتملة</small></span>
              </div>
            ))}
            {data.recentVideos.map((item) => (
              <div className="dashboard-continuation-item" key={`video-${item.id}`}>
                <PlayCircle size={17} />
                <span><strong>{item.title}</strong><small>{item.subject} · {item.completed ? "مكتمل" : "قيد المشاهدة"}</small></span>
              </div>
            ))}
            {data.recentMaterials.map((item) => (
              <div className="dashboard-continuation-item" key={`material-${item.id}`}>
                <FileText size={17} />
                <span><strong>{item.title}</strong><small>{item.subject} · تم التنزيل</small></span>
              </div>
            ))}
            {data.recentLectures.length === 0 && data.recentVideos.length === 0 && data.recentMaterials.length === 0 && (
              <p className="dashboard-empty-note">لم يتم تسجيل نشاط تعلم بعد. ابدأ من مقرراتك الدراسية.</p>
            )}
          </div>
        </section>

        <section className="surface-card dashboard-section-card">
          <div className="card-heading">
            <div><span className="eyebrow">آخر التحديثات</span><h2>الإعلانات والتنبيهات</h2></div>
            <Link className="dashboard-link" href="/announcements">عرض الكل <ArrowLeft size={14} /></Link>
          </div>
          {data.notifications.length === 0 ? (
            <p className="dashboard-empty-note">لا توجد إعلانات أو تنبيهات جديدة.</p>
          ) : (
            <div className="dashboard-continuation">
              {data.notifications.slice(0, 3).map((notification) => (
                <Link className="dashboard-continuation-item" href={notification.href || "/announcements"} key={notification.id}>
                  <Bell size={17} />
                  <span><strong>{notification.title}</strong><small>{notification.body}</small></span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function ChartIcon() {
  return <span className="dashboard-link-icon" aria-hidden="true"><BookOpen size={15} /></span>;
}
/* HOT RELOAD TEST */
