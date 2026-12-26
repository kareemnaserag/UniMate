"use client";

import { useEffect, useState } from "react";
import { z } from "zod";

const eventSchema = z.object({
  id: z.string(),
  type: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  startsAt: z.string(),
  endsAt: z.string().nullable(),
  location: z.string().nullable(),
  subject: z.object({ id: z.string(), name: z.string(), slug: z.string() }).nullable(),
});

export function AcademicCalendar() {
  const [events, setEvents] = useState<z.infer<typeof eventSchema>[]>([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(() => new Date());

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const start = new Date(month.getFullYear(), month.getMonth(), 1);
        const end = new Date(month.getFullYear(), month.getMonth() + 1, 0, 23, 59, 59);
        const response = await fetch(`/api/calendar?from=${start.toISOString()}&to=${end.toISOString()}`, { cache: "no-store" });
        const payload: unknown = await response.json();
        const parsed = z.object({ events: z.array(eventSchema) }).safeParse(payload);
        if (active && parsed.success) setEvents(parsed.data.events);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [month]);

  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
  const firstWeekday = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((firstWeekday + daysInMonth) / 7) * 7 }, (_, index) => {
    const dayNumber = index - firstWeekday + 1;
    return dayNumber >= 1 && dayNumber <= daysInMonth ? dayNumber : null;
  });

  function eventsForDay(day: number) {
    return events.filter((event) => {
      const date = new Date(event.startsAt);
      return date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth() && date.getDate() === day;
    });
  }

  return (
    <div className="page-stack">
      <section className="page-intro">
        <span className="eyebrow">التقويم الأكاديمي</span>
        <h1>المواعيد والأحداث</h1>
        <p>يعرض الجدول الأحداث المنشورة والامتحانات الفعلية فقط.</p>
      </section>
      <section className="surface-card calendar-card">
        <div className="card-heading">
          <button className="text-button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} type="button">الشهر السابق</button>
          <h2>{month.toLocaleDateString("ar-EG", { month: "long", year: "numeric" })}</h2>
          <button className="text-button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} type="button">الشهر التالي</button>
        </div>
        {loading ? (
          <div className="admin-empty">جارٍ تحميل التقويم…</div>
        ) : (
          <>
            <div className="calendar-grid calendar-weekdays">
              {["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"].map((day) => <strong key={day}>{day}</strong>)}
            </div>
            <div className="calendar-grid">
              {cells.map((day, index) => (
                <div className={day ? "calendar-day" : "calendar-day empty"} key={index}>
                  {day && (
                    <>
                      <span>{day}</span>
                      {eventsForDay(day).slice(0, 3).map((event) => (
                        <small key={event.id} title={event.location || undefined}>{event.title}</small>
                      ))}
                    </>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
