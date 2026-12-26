"use client";

import { useCallback, useEffect, useState } from "react";
import { z } from "zod";

const subjectSchema = z.object({ id: z.string(), slug: z.string(), name: z.string(), position: z.number() });
const unitSchema = z.object({ id: z.string(), title: z.string(), position: z.number(), status: z.string() });
const weekSchema = z.object({ id: z.string(), title: z.string(), weekNumber: z.number(), position: z.number(), status: z.string() });
const lectureSchema = z.object({ id: z.string(), title: z.string(), slug: z.string(), status: z.string(), position: z.number() });
const chapterSchema = z.object({ id: z.string(), title: z.string(), position: z.number(), lectures: z.array(lectureSchema) });

export function CourseContentManager() {
  const [subjects, setSubjects] = useState<z.infer<typeof subjectSchema>[]>([]);
  const [subjectId, setSubjectId] = useState("");
  const [units, setUnits] = useState<z.infer<typeof unitSchema>[]>([]);
  const [weeks, setWeeks] = useState<z.infer<typeof weekSchema>[]>([]);
  const [chapters, setChapters] = useState<z.infer<typeof chapterSchema>[]>([]);
  const [chapterTitle, setChapterTitle] = useState("");
  const [lectureTitle, setLectureTitle] = useState("");
  const [lectureSlug, setLectureSlug] = useState("");
  const [chapterId, setChapterId] = useState("");
  const [lectureStatus, setLectureStatus] = useState("DRAFT");
  const [unitTitle, setUnitTitle] = useState("");
  const [weekTitle, setWeekTitle] = useState("");
  const [weekNumber, setWeekNumber] = useState("1");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const loadSubjectContent = useCallback(async (id: string) => {
    if (!id) return;
    const [unitsResponse, weeksResponse, lecturesResponse] = await Promise.all([
      fetch(`/api/admin/subjects/${id}/units`, { cache: "no-store" }),
      fetch(`/api/admin/subjects/${id}/weeks`, { cache: "no-store" }),
      fetch(`/api/admin/subjects/${id}/lectures`, { cache: "no-store" }),
    ]);
    if (unitsResponse.ok) {
      const payload: unknown = await unitsResponse.json();
      const parsed = z.object({ units: z.array(unitSchema) }).safeParse(payload);
      if (parsed.success) setUnits(parsed.data.units);
    }
    if (weeksResponse.ok) {
      const payload: unknown = await weeksResponse.json();
      const parsed = z.object({ weeks: z.array(weekSchema) }).safeParse(payload);
      if (parsed.success) setWeeks(parsed.data.weeks);
    }
    if (lecturesResponse.ok) {
      const payload: unknown = await lecturesResponse.json();
      const parsed = z.object({ chapters: z.array(chapterSchema) }).safeParse(payload);
      if (parsed.success) {
        setChapters(parsed.data.chapters);
        if (!chapterId && parsed.data.chapters[0]) setChapterId(parsed.data.chapters[0].id);
      }
    }
  }, [chapterId]);

  useEffect(() => {
    let active = true;
    fetch("/api/subjects", { cache: "no-store" }).then(async (response) => {
      const payload: unknown = await response.json();
      const parsed = z.object({ subjects: z.array(subjectSchema) }).safeParse(payload);
      if (active && parsed.success) {
        setSubjects(parsed.data.subjects);
        if (parsed.data.subjects[0]) {
          const firstSubjectId = parsed.data.subjects[0].id;
          setSubjectId(firstSubjectId);
          await loadSubjectContent(firstSubjectId);
        }
      }
    }).catch((error) => {
      console.error("Unable to load subjects.", error);
      if (active) setErrorMessage("تعذر تحميل المقررات.");
    });
    return () => { active = false; };
  }, [loadSubjectContent]);

  async function postJson(url: string, payload: object) {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const result: unknown = await response.json();
    if (!response.ok) {
      const error = z.object({ error: z.string() }).safeParse(result);
      throw new Error(error.success ? error.data.error : "تعذر حفظ المحتوى.");
    }
  }

  async function createUnit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    try {
      await postJson(`/api/admin/subjects/${subjectId}/units`, { title: unitTitle, position: units.length, status: "DRAFT" });
      setUnitTitle("");
      setSuccessMessage("تم إنشاء الوحدة.");
      await loadSubjectContent(subjectId);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "تعذر إنشاء الوحدة.");
    }
  }

  async function createWeek(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    try {
      await postJson(`/api/admin/subjects/${subjectId}/weeks`, {
        title: weekTitle,
        weekNumber: Number(weekNumber),
        position: weeks.length,
        status: "DRAFT",
      });
      setWeekTitle("");
      setSuccessMessage("تم إنشاء الأسبوع.");
      await loadSubjectContent(subjectId);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "تعذر إنشاء الأسبوع.");
    }
  }

  async function createChapter(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    try {
      await postJson(`/api/admin/subjects/${subjectId}/chapters`, {
        title: chapterTitle,
        position: chapters.length,
      });
      setChapterTitle("");
      setSuccessMessage("تم إنشاء الفصل.");
      await loadSubjectContent(subjectId);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "تعذر إنشاء الفصل.");
    }
  }

  async function createLecture(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    try {
      await postJson(`/api/admin/subjects/${subjectId}/lectures`, {
        chapterId,
        title: lectureTitle,
        slug: lectureSlug,
        position: chapters.find((chapter) => chapter.id === chapterId)?.lectures.length ?? 0,
        status: lectureStatus,
      });
      setLectureTitle("");
      setLectureSlug("");
      setSuccessMessage("تم حفظ المحاضرة.");
      await loadSubjectContent(subjectId);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "تعذر إنشاء المحاضرة.");
    }
  }

  return (
    <div className="page-stack">
      <section className="page-intro">
        <span className="eyebrow">إدارة المحتوى</span>
        <h1>المقررات والوحدات والمحاضرات</h1>
        <p>تنظيم المحتوى الأكاديمي حسب المقرر والفصل والأسبوع والوحدة.</p>
      </section>

      <section className="surface-card admin-form-card">
        <label className="admin-select">
          <span>المقرر</span>
          <select value={subjectId} onChange={(event) => {
            setSubjectId(event.target.value);
            void loadSubjectContent(event.target.value);
          }}>
            {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
          </select>
        </label>
      </section>

      {errorMessage && <p className="form-error" role="alert">{errorMessage}</p>}
      {successMessage && <p className="form-success" role="status">{successMessage}</p>}

      <div className="admin-grid">
        <section className="surface-card admin-form-card">
          <div className="card-heading"><div><span className="eyebrow">الوحدات</span><h2>إنشاء وحدة</h2></div></div>
          <form className="admin-form" onSubmit={createUnit}>
            <label><span>عنوان الوحدة</span><input value={unitTitle} onChange={(event) => setUnitTitle(event.target.value)} maxLength={160} required /></label>
            <button className="primary-button" type="submit">إنشاء الوحدة</button>
          </form>
          <div className="admin-subject-list">{units.map((unit) => <article className="admin-subject-row" key={unit.id}><div className="admin-subject-copy"><strong>{unit.title}</strong><span>{unit.status}</span></div></article>)}</div>
        </section>

        <section className="surface-card admin-form-card">
          <div className="card-heading"><div><span className="eyebrow">التنظيم الأسبوعي</span><h2>إنشاء أسبوع</h2></div></div>
          <form className="admin-form" onSubmit={createWeek}>
            <label><span>عنوان الأسبوع</span><input value={weekTitle} onChange={(event) => setWeekTitle(event.target.value)} maxLength={160} required /></label>
            <label><span>رقم الأسبوع</span><input type="number" min={1} max={52} value={weekNumber} onChange={(event) => setWeekNumber(event.target.value)} required /></label>
            <button className="primary-button" type="submit">إنشاء الأسبوع</button>
          </form>
          <div className="admin-subject-list">{weeks.map((week) => <article className="admin-subject-row" key={week.id}><div className="admin-subject-copy"><strong>الأسبوع {week.weekNumber}: {week.title}</strong><span>{week.status}</span></div></article>)}</div>
        </section>
      </div>

      <div className="admin-grid">
        <section className="surface-card admin-form-card">
          <div className="card-heading"><div><span className="eyebrow">الفصول</span><h2>إنشاء فصل</h2></div></div>
          <form className="admin-form" onSubmit={createChapter}>
            <label><span>عنوان الفصل</span><input value={chapterTitle} onChange={(event) => setChapterTitle(event.target.value)} maxLength={160} required /></label>
            <button className="primary-button" type="submit">إنشاء الفصل</button>
          </form>
        </section>

        <section className="surface-card admin-form-card">
          <div className="card-heading"><div><span className="eyebrow">المحاضرات</span><h2>إنشاء محاضرة</h2></div></div>
          <form className="admin-form" onSubmit={createLecture}>
            <label><span>الفصل</span><select value={chapterId} onChange={(event) => setChapterId(event.target.value)} required>{chapters.map((chapter) => <option key={chapter.id} value={chapter.id}>{chapter.title}</option>)}</select></label>
            <label><span>عنوان المحاضرة</span><input value={lectureTitle} onChange={(event) => setLectureTitle(event.target.value)} maxLength={160} required /></label>
            <label><span>الاسم المختصر في الرابط</span><input value={lectureSlug} onChange={(event) => setLectureSlug(event.target.value.toLowerCase())} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={180} required /></label>
            <label><span>الحالة</span><select value={lectureStatus} onChange={(event) => setLectureStatus(event.target.value)}><option value="DRAFT">مسودة</option><option value="PUBLISHED">منشورة</option><option value="ARCHIVED">مؤرشفة</option></select></label>
            <button className="primary-button" disabled={!chapterId} type="submit">إنشاء المحاضرة</button>
          </form>
        </section>
      </div>

      <section className="surface-card admin-list-card">
        <div className="card-heading"><div><span className="eyebrow">هيكل المقرر</span><h2>الفصول والمحاضرات</h2></div></div>
        {chapters.length === 0 ? <div className="admin-empty">لا توجد فصول بعد.</div> : (
          <div className="admin-subject-list">
            {chapters.map((chapter) => (
              <article className="admin-chapter" key={chapter.id}>
                <strong>{chapter.title}</strong>
                {chapter.lectures.length === 0 ? <span className="admin-empty-inline">لا توجد محاضرات.</span> : chapter.lectures.map((lecture) => (
                  <div className="admin-subject-row" key={lecture.id}>
                    <div className="admin-subject-copy"><strong>{lecture.title}</strong><span>{lecture.slug} · {lecture.status}</span></div>
                  </div>
                ))}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
