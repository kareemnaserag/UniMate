"use client";

import Link from "next/link";
import { ArrowLeft, ArrowUpRight, BookOpen, FileText, Video } from "lucide-react";
import { useLocale } from "@/components/unimate-shell";
import { useEffect, useState } from "react";
import { z } from "zod";
import type { Subject } from "@/lib/unimate-data";

const lectureSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  position: z.number(),
});
const unitSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  position: z.number(),
  lectures: z.array(lectureSchema),
});
const chapterSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  position: z.number(),
  lectures: z.array(lectureSchema),
});
const contentSchema = z.object({
  subject: z.object({
    id: z.string(),
    slug: z.string(),
    name: z.string(),
    description: z.string().nullable(),
    instructorName: z.string().nullable(),
    instructorTitle: z.string().nullable(),
    units: z.array(unitSchema),
    chapters: z.array(chapterSchema),
  }),
});

const translations = {
  en: {
    allSubjects: "All subjects",
    semester: "SEMESTER 1",
    intro: "Course materials and lecture information will appear here once they are published.",
    materials: "COURSE MATERIAL",
    chapters: "Chapters & lectures",
    published: "No materials yet",
    noLectures: "No lectures published yet",
    lectureText: "Lecture titles, explanations, examples, and exercises will appear here after an administrator adds verified course content.",
    progress: "YOUR PROGRESS",
    completion: "Completion",
    calculate: "Progress will be calculated from published lectures.",
    noActivity: "No lecture activity to track yet",
    subjectMaterials: "SUBJECT MATERIALS",
    pdfs: "Lecture PDFs",
    videos: "Verified videos",
    resources: "Study resources",
    notAdded: "Not added",
  },
  ar: {
    allSubjects: "كل المقررات",
    semester: "الفصل الدراسي الأول",
    intro: "ستظهر مواد المقرر ومعلومات المحاضرات هنا بعد نشرها.",
    materials: "مواد المقرر",
    chapters: "الفصول والمحاضرات",
    published: "لا توجد مواد بعد",
    noLectures: "لم تُنشر محاضرات بعد",
    lectureText: "ستظهر عناوين المحاضرات وشروحاتها وأمثلتها وتمارينها بعد إضافة محتوى معتمد من الإدارة.",
    progress: "تقدمك",
    completion: "الإكمال",
    calculate: "سيُحسب التقدم من المحاضرات المنشورة.",
    noActivity: "لا يوجد نشاط للمحاضرات بعد",
    subjectMaterials: "مواد المقرر",
    pdfs: "ملفات المحاضرات",
    videos: "فيديوهات معتمدة",
    resources: "مصادر الدراسة",
    notAdded: "لم تتم الإضافة",
  },
} as const;

export function SubjectDetail({ subject }: { subject: Subject }) {
  const language = useLocale();
  const text = translations[language];
  const [units, setUnits] = useState<z.infer<typeof unitSchema>[]>([]);
  const [chapters, setChapters] = useState<z.infer<typeof chapterSchema>[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadContent() {
      try {
        const response = await fetch(`/api/subjects/${subject.slug}/content`, { cache: "no-store" });
        const payload: unknown = await response.json();
        if (!response.ok) return;
        const parsed = contentSchema.safeParse(payload);
        if (active && parsed.success) {
          setUnits(parsed.data.subject.units);
          setChapters(parsed.data.subject.chapters);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadContent();
    return () => { active = false; };
  }, [subject.slug]);

  return (
    <div className="page-stack subject-page">
      <Link className="back-link" href="/courses"><ArrowLeft size={16} /> {text.allSubjects}</Link>
      <section className={`subject-hero accent-${subject.accent}`}>
        <div className="subject-hero-copy">
          <span className="eyebrow">{text.semester}</span>
          <h1>{subject.name}</h1>
          <p>{text.intro}</p>
        </div>
        <div className="subject-hero-symbol" aria-hidden="true">
          <BookOpen size={42} strokeWidth={1.4} />
        </div>
      </section>

      <div className="subject-detail-grid">
        <section className="surface-card detail-card">
          <div className="card-heading">
            <div><span className="eyebrow">{text.materials}</span><h2>{text.chapters}</h2></div>
            <span className="content-count">{text.published}</span>
          </div>
          <div className="empty-state detail-empty">
            <div className="empty-icon large-empty-icon"><BookOpen size={23} /></div>
            {loading ? (
              <>
                <h3>جارٍ تحميل المحاضرات…</h3>
                <p>يتم جلب المحتوى المنشور من قاعدة البيانات.</p>
              </>
            ) : units.length === 0 && chapters.length === 0 ? (
              <>
                <h3>{text.noLectures}</h3>
                <p>{text.lectureText}</p>
              </>
            ) : (
              <div className="lecture-list">
                {[...units.flatMap((unit) => unit.lectures), ...chapters.flatMap((chapter) => chapter.lectures)]
                  .filter((lecture, index, all) => all.findIndex((item) => item.id === lecture.id) === index)
                  .map((lecture) => (
                    <Link
                      className="lecture-row"
                      href={`/subjects/${subject.slug}/lectures/${lecture.slug}`}
                      key={lecture.id}
                    >
                      <span><BookOpen size={16} /></span>
                      <div><strong>{lecture.title}</strong><small>{lecture.description || "لا يوجد وصف منشور."}</small></div>
                      <ArrowUpRight size={15} />
                    </Link>
                  ))}
              </div>
            )}
          </div>
        </section>

        <aside className="subject-aside">
          <section className="surface-card detail-card">
            <div className="card-heading">
              <div><span className="eyebrow">{text.progress}</span><h2>{text.completion}</h2></div>
            </div>
            <div className="progress-unavailable">
              <span className="progress-placeholder">—</span>
              <span>{text.calculate}</span>
            </div>
            <div className="progress-track"><span /></div>
            <p className="progress-footnote">{text.noActivity}</p>
          </section>

          <section className="surface-card detail-card material-card">
            <span className="eyebrow">{text.subjectMaterials}</span>
            <div className="material-row"><FileText size={17} /><span>{text.pdfs}</span><span className="material-status">{text.notAdded}</span></div>
            <div className="material-row"><Video size={17} /><span>{text.videos}</span><span className="material-status">{text.notAdded}</span></div>
            <div className="material-row"><ArrowUpRight size={17} /><span>{text.resources}</span><span className="material-status">{text.notAdded}</span></div>
          </section>
        </aside>
      </div>
    </div>
  );
}
