"use client";

import { useEffect, useState } from "react";
import { z } from "zod";

const gamificationSchema = z.object({
  xp: z.number(),
  streak: z.number(),
  postCount: z.number(),
  achievements: z.array(z.object({
    achievement: z.object({ code: z.string(), title: z.string(), description: z.string(), xpReward: z.number() }),
    awardedAt: z.string(),
  })),
  recentAwards: z.array(z.object({ xp: z.number(), actionKey: z.string(), createdAt: z.string() })),
  leaderboard: z.array(z.object({ rank: z.number(), userId: z.string(), name: z.string(), xp: z.number() })),
});

export function GamificationWorkspace() {
  const [data, setData] = useState<z.infer<typeof gamificationSchema> | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch("/api/gamification", { cache: "no-store" });
        const payload: unknown = await response.json();
        const parsed = gamificationSchema.safeParse(payload);
        if (active && parsed.success) setData(parsed.data);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);
  if (loading) return <div className="page-loading">جارٍ تحميل التحفيز…</div>;
  if (!data) return <section className="surface-card section-empty-card"><h2>التفاصيل غير متاحة</h2><p>سجّل الدخول لعرض XP والشارات والتصنيف.</p></section>;
  return (
    <div className="page-stack">
      <section className="page-intro">
        <span className="eyebrow">تعلم وتحفيز</span>
        <h1>الإنجازات والترتيب</h1>
        <p>النقاط والشارات تُمنح من نشاطات تعليمية موثقة فقط.</p>
      </section>
      <section className="overview-grid">
        <article className="overview-card"><div><p className="overview-label">نقاط XP</p><p className="overview-value">{data.xp}</p></div></article>
        <article className="overview-card"><div><p className="overview-label">سلسلة التعلم</p><p className="overview-value">{data.streak} يوم</p></div></article>
        <article className="overview-card"><div><p className="overview-label">المنشورات الأكاديمية</p><p className="overview-value">{data.postCount}</p></div></article>
        <article className="overview-card"><div><p className="overview-label">الشارات المكتسبة</p><p className="overview-value">{data.achievements.length}</p></div></article>
      </section>
      <div className="admin-grid">
        <section className="surface-card admin-list-card">
          <div className="card-heading"><div><span className="eyebrow">الإنجازات</span><h2>شاراتك</h2></div></div>
          {data.achievements.length === 0 ? <div className="admin-empty">لم تُمنح شارات بعد.</div> : (
            <div className="admin-subject-list">
              {data.achievements.map((item) => (
                <article className="admin-subject-row" key={item.achievement.code}>
                  <div className="admin-subject-copy"><strong>{item.achievement.title}</strong><span>{item.achievement.description} · +{item.achievement.xpReward} XP</span></div>
                </article>
              ))}
            </div>
          )}
        </section>
        <section className="surface-card admin-list-card">
          <div className="card-heading"><div><span className="eyebrow">لوحة المتصدرين</span><h2>ترتيب الطلاب</h2></div></div>
          {data.leaderboard.length === 0 ? <div className="admin-empty">لا توجد نقاط مسجلة بعد.</div> : (
            <div className="admin-subject-list">
              {data.leaderboard.map((row) => (
                <article className="admin-subject-row" key={row.userId}>
                  <div className="admin-subject-copy"><strong>#{row.rank} · {row.name}</strong><span>{row.xp} XP</span></div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
