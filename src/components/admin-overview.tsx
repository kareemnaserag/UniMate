import Link from "next/link";

type OverviewMetrics = {
  totalStudents: number;
  pendingStudents: number;
  activeStudents: number;
  suspendedStudents: number;
  subjectCount: number;
  lectureCount: number;
  publishedLectures: number;
  materialCount: number;
  videoCount: number;
  quizAttemptCount: number;
  pendingStudyTasks: number;
  completedStudyTasks: number;
};

export function AdminOverview({
  metrics,
  recentAudit,
}: {
  metrics: OverviewMetrics;
  recentAudit: Array<{ id: string; action: string; createdAt: Date }>;
}) {
  const cards = [
    ["الطلاب المسجلون", metrics.totalStudents, "/admin/users"],
    ["طلبات بانتظار الموافقة", metrics.pendingStudents, "/admin/users"],
    ["الحسابات المفعلة", metrics.activeStudents, "/admin/users"],
    ["المقررات", metrics.subjectCount, "/admin"],
    ["محاضرات منشورة", metrics.publishedLectures, "/admin/content"],
    ["الملفات", metrics.materialCount, "/admin/content"],
  ] as const;

  return (
    <div className="page-stack">
      <section className="page-intro">
        <span className="eyebrow">نظرة عامة حقيقية</span>
        <h1>لوحة الإدارة</h1>
        <p>المقاييس التالية محسوبة مباشرة من قاعدة البيانات.</p>
      </section>
      <section className="overview-grid admin-overview-grid">
        {cards.map(([label, value, href]) => (
          <Link className="overview-card" href={href} key={label}>
            <div><p className="overview-label">{label}</p><p className="overview-value">{value}</p></div>
          </Link>
        ))}
      </section>
      <section className="surface-card lower-card">
        <div className="card-heading"><div><span className="eyebrow">السجل الإداري</span><h2>آخر الإجراءات</h2></div></div>
        {recentAudit.length === 0 ? (
          <div className="empty-state compact-empty"><p>لا توجد إجراءات إدارية مسجلة</p></div>
        ) : (
          <div className="dashboard-recent-list">
            {recentAudit.map((entry) => (
              <div className="dashboard-recent-row" key={entry.id}>
                <div><strong>{entry.action}</strong><small>{new Date(entry.createdAt).toLocaleString("ar-EG")}</small></div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
