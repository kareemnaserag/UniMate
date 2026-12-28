"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { z } from "zod";
import { ArrowUpLeft, FileText, PlayCircle, BookOpen } from "lucide-react";

type Kind = "lectures" | "summaries" | "videos";

const subjectSchema = z.object({ slug: z.string(), name: z.string() });
const lectureSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  description: z.string().nullable(),
});
const materialSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  fileName: z.string(),
  lectureId: z.string().nullable(),
});
const videoSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  youtubeId: z.string(),
  lectureId: z.string().nullable(),
});
const contentSchema = z.object({
  subject: z.object({
    slug: z.string(),
    name: z.string(),
    units: z.array(z.object({ lectures: z.array(lectureSchema) })),
    chapters: z.array(z.object({ lectures: z.array(lectureSchema) })),
    materials: z.array(materialSchema),
    videos: z.array(videoSchema),
  }),
});

export function LearningContentLibrary({ kind }: { kind: Kind }) {
  const [items, setItems] = useState<Array<{ subjectName: string; subjectSlug: string; id: string; title: string; description: string | null; href: string; external?: boolean }>>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const subjectsResponse = await fetch("/api/subjects", { cache: "no-store" });
        const subjectsPayload: unknown = await subjectsResponse.json();
        const subjectsParsed = z.object({ subjects: z.array(subjectSchema) }).safeParse(subjectsPayload);
        if (!subjectsParsed.success) throw new Error("تعذر تحميل قائمة المقررات.");

        const results = await Promise.all(
          subjectsParsed.data.subjects.map(async (subject) => {
            const response = await fetch(`/api/subjects/${subject.slug}/content`, { cache: "no-store" });
            const payload: unknown = await response.json();
            if (!response.ok) return [];
            const parsed = contentSchema.safeParse(payload);
            if (!parsed.success) return [];
            const content = parsed.data.subject;
            const lectures = [
              ...content.units.flatMap((unit) => unit.lectures),
              ...content.chapters.flatMap((chapter) => chapter.lectures),
            ].filter((lecture, index, all) => all.findIndex((item) => item.id === lecture.id) === index);

            if (kind === "lectures") {
              return lectures.map((lecture) => ({
                subjectName: content.name,
                subjectSlug: content.slug,
                id: lecture.id,
                title: lecture.title,
                description: lecture.description,
                href: `/subjects/${content.slug}/lectures/${lecture.slug}`,
              }));
            }
            if (kind === "summaries") {
              return content.materials.map((material) => ({
                subjectName: content.name,
                subjectSlug: content.slug,
                id: material.id,
                title: material.title,
                description: material.description || material.fileName,
                href: `/subjects/${content.slug}`,
              }));
            }
            return content.videos.map((video) => ({
              subjectName: content.name,
              subjectSlug: content.slug,
              id: video.id,
              title: video.title,
              description: video.description,
              href: `https://www.youtube.com/watch?v=${video.youtubeId}`,
              external: true,
            }));
          }),
        );
        if (active) setItems(results.flat());
      } catch (error) {
        console.error("Unable to load learning content.", error);
        if (active) setErrorMessage(error instanceof Error ? error.message : "تعذر تحميل المحتوى.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [kind]);

  const copy = kind === "lectures"
    ? { title: "المحاضرات", eyebrow: "محتوى المقررات", description: "المحاضرات المنشورة في مقرراتك الفعلية.", empty: "لا توجد محاضرات منشورة بعد." }
    : kind === "summaries"
      ? { title: "الملخصات", eyebrow: "مواد المراجعة", description: "الملخصات والملفات المنشورة في مقرراتك.", empty: "لا توجد ملخصات أو ملفات منشورة بعد." }
      : { title: "الفيديوهات", eyebrow: "شاهد وتعلّم", description: "الفيديوهات المعتمدة التي أضافتها الإدارة.", empty: "لا توجد فيديوهات منشورة بعد." };
  const Icon = kind === "videos" ? PlayCircle : kind === "summaries" ? FileText : BookOpen;

  return (
    <div className="page-stack">
      <section className="page-intro">
        <span className="eyebrow">{copy.eyebrow}</span>
        <h1>{copy.title}</h1>
        <p>{copy.description}</p>
      </section>
      {loading ? (
        <section className="surface-card section-empty-card"><div className="loading-indicator" /><p>جارٍ تحميل المحتوى…</p></section>
      ) : errorMessage ? (
        <section className="surface-card section-empty-card"><h2>تعذر تحميل المكتبة</h2><p>{errorMessage}</p></section>
      ) : items.length === 0 ? (
        <section className="surface-card section-empty-card">
          <div className="section-empty-icon"><Icon size={24} /></div>
          <h2>{copy.empty}</h2>
          <p>سيتم إظهار العناصر المنشورة من لوحة الإدارة فقط.</p>
        </section>
      ) : (
        <section className="learning-library-grid">
          {items.map((item) => (
            <article className="learning-library-card" key={`${item.subjectSlug}-${item.id}`}>
              <small>{item.subjectName}</small>
              <h2>{item.title}</h2>
              {item.description && <p>{item.description}</p>}
              {item.external ? (
                <a href={item.href} rel="noopener noreferrer" target="_blank">فتح الفيديو <ArrowUpLeft size={13} /></a>
              ) : (
                <Link href={item.href}>فتح المحتوى <ArrowUpLeft size={13} /></Link>
              )}
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
