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
        if (!response.ok) throw new Error("Unable to load exam schedule.");
        const parsed = responseSchema.safeParse(payload);
        if (!parsed.success) throw new Error("Invalid exam schedule response.");
        setExams(parsed.data.exams);
      } catch (error) {
        console.error("Unable to load exams.", error);
        setErrorMessage("Unable to load the exam schedule.");
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  return (
    <div className="page-stack">
      <section className="page-intro">
        <span className="eyebrow">IMPORTANT DATES</span>
        <h1>Exam Schedule</h1>
        <p>Official exams, quizzes, and assignment deadlines published by administrators.</p>
      </section>
      {loading ? (
        <section className="surface-card section-empty-card">Loading exam schedule…</section>
      ) : errorMessage ? (
        <section className="surface-card section-empty-card">
          <h2>Schedule unavailable</h2><p>{errorMessage}</p>
        </section>
      ) : exams.length === 0 ? (
        <section className="surface-card section-empty-card">
          <h2>No official dates published</h2>
          <p>Official exam dates have not been added. No dates are assumed or generated.</p>
        </section>
      ) : (
        <>
          <section className="surface-card exam-list-card">
            <div className="card-heading">
              <div><span className="eyebrow">OFFICIAL SCHEDULE</span><h2>Upcoming and published exams</h2></div>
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
