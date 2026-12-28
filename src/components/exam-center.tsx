"use client";

import { useEffect, useState } from "react";
import { z } from "zod";

const examSchema = z.object({
  id: z.string(),
  title: z.string().nullable(),
  type: z.string(),
  startsAt: z.string(),
  location: z.string().nullable(),
  subject: z.object({ id: z.string(), name: z.string(), slug: z.string() }),
});
const responseSchema = z.object({ exams: z.array(examSchema) });
type Exam = z.infer<typeof examSchema>;

export function ExamCenter() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch("/api/exams", { cache: "no-store" });
        const payload: unknown = await response.json();
        if (!response.ok) throw new Error("تعذر تحميل جدول الامتحانات.");
        const parsed = responseSchema.safeParse(payload);
        if (!parsed.success)         throw new Error("استجابة جدول الامتحانات غير صالحة.");
        setExams(parsed.data.exams);
      } catch (error) {
        console.error("Unable to load exams.", error);
        setErrorMessage("تعذر تحميل جدول الامتحانات.");
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  return (
    <div className="page-stack">
      <section className="page-intro">
        <span className="eyebrow">مواعيد مهمة</span>
        <h1>جدول الامتحانات</h1>
        <p>الامتحانات والاختبارات والتكليفات المنشورة رسميًا من الإدارة.</p>
      </section>
      {loading ? (
        <section className="surface-card section-empty-card">جارٍ تحميل جدول الامتحانات…</section>
      ) : errorMessage ? (
        <section className="surface-card section-empty-card">
          <h2>الجدول غير متاح</h2><p>{errorMessage}</p>
        </section>
      ) : exams.length === 0 ? (
        <section className="surface-card section-empty-card">
          <h2>لم تُنشر مواعيد رسمية</h2>
          <p>لم تتم إضافة مواعيد الامتحانات الرسمية. لا توجد مواعيد افتراضية.</p>
        </section>
      ) : (
        <>
          <section className="surface-card exam-list-card">
            <div className="card-heading">
              <div><span className="eyebrow">الجدول الرسمي</span><h2>الامتحانات القادمة والمنشورة</h2></div>
              <span className="content-count">{exams.length}</span>
            </div>
            <div className="exam-list">
              {exams.map((exam) => (
                <article className="exam-row" key={exam.id}>
                  <div className="exam-type">{exam.type}</div>
                  <div className="exam-copy">
                    <strong>{exam.title || exam.subject.name}</strong>
                    <span>{exam.subject.name}{exam.location ? ` · ${exam.location}` : ""}</span>
                  </div>
                  <time dateTime={exam.startsAt}>{new Date(exam.startsAt).toLocaleString()}</time>
                </article>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
