"use client";

import Link from "next/link";
import { ArrowLeft, ArrowUpRight, BookOpen, FileText, PlayCircle, Video } from "lucide-react";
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
const materialSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  fileName: z.string(),
  mimeType: z.string(),
  lectureId: z.string().nullable(),
  byteSize: z.number(),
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
    id: z.string(),
    slug: z.string(),
    name: z.string(),
    description: z.string().nullable(),
    instructorName: z.string().nullable(),
    instructorTitle: z.string().nullable(),
    units: z.array(unitSchema),
    chapters: z.array(chapterSchema),
    materials: z.array(materialSchema),
    videos: z.array(videoSchema),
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
  const arabicName: Record<string, string> = {
    "communication-skills": "مهارات الاتصال",
    electronics: "الإلكترونيات",
    english: "اللغة الإنجليزية",
    fundamentals: "أساسيات الحاسب",
    "human-rights": "حقوق الإنسان",
    "math-1": "رياضيات 1",
    "scientific-thinking": "التفكير العلمي",
    "math-0": "رياضيات 0",
  };
  const [units, setUnits] = useState<z.infer<typeof unitSchema>[]>([]);
  const [chapters, setChapters] = useState<z.infer<typeof chapterSchema>[]>([]);
  const [materials, setMaterials] = useState<z.infer<typeof materialSchema>[]>([]);
  const [videos, setVideos] = useState<z.infer<typeof videoSchema>[]>([]);
  const [activeTab, setActiveTab] = useState<"lectures" | "summaries" | "videos" | "practice">("lectures");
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
          setMaterials(parsed.data.subject.materials);
          setVideos(parsed.data.subject.videos);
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
          <h1>{arabicName[subject.slug] || subject.name}</h1>
          <p>{text.intro}</p>
        </div>
        <div className="subject-hero-symbol" aria-hidden="true">
          <BookOpen size={42} strokeWidth={1.4} />
        </div>
      </section>

      <div className="subject-detail-grid">
        <section className="surface-card detail-card">
          <div className="subject-tabs" role="tablist" aria-label="أقسام المقرر">
            <button aria-selected={activeTab === "lectures"} className="subject-tab" onClick={() => setActiveTab("lectures")} role="tab" type="button"><BookOpen size={15} /> المحاضرات</button>
            <button aria-selected={activeTab === "summaries"} className="subject-tab" onClick={() => setActiveTab("summaries")} role="tab" type="button"><FileText size={15} /> الملخصات والملفات</button>
            <button aria-selected={activeTab === "videos"} className="subject-tab" onClick={() => setActiveTab("videos")} role="tab" type="button"><Video size={15} /> الفيديوهات</button>
            <button aria-selected={activeTab === "practice"} className="subject-tab" onClick={() => setActiveTab("practice")} role="tab" type="button"><ArrowUpRight size={15} /> التدريب</button>
          </div>

          {activeTab === "lectures" && (
            <div className="subject-tab-panel" role="tabpanel">
              {loading ? (
                <div className="detail-empty empty-state"><div className="loading-indicator" /><h3>جارٍ تحميل المحاضرات…</h3></div>
              ) : units.length === 0 && chapters.length === 0 ? (
                <div className="detail-empty empty-state"><div className="empty-icon large-empty-icon"><BookOpen size={23} /></div><h3>{text.noLectures}</h3><p>{text.lectureText}</p></div>
              ) : (
                <div className="lecture-list subject-content-group">
                  {[...units.flatMap((unit) => unit.lectures), ...chapters.flatMap((chapter) => chapter.lectures)]
                    .filter((lecture, index, all) => all.findIndex((item) => item.id === lecture.id) === index)
                    .map((lecture) => (
                      <Link className="lecture-row" href={`/subjects/${subject.slug}/lectures/${lecture.slug}`} key={lecture.id}>
                        <span><BookOpen size={16} /></span>
                        <div><strong>{lecture.title}</strong><small>{lecture.description || "لا يوجد وصف منشور."}</small></div>
                        <ArrowUpRight size={15} />
                      </Link>
                    ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "summaries" && (
            <div className="subject-tab-panel subject-content-group" role="tabpanel">
              {loading ? <div className="detail-empty empty-state"><div className="loading-indicator" /></div> :
                materials.length === 0 ? <div className="detail-empty empty-state"><div className="empty-icon"><FileText size={20} /></div><h3>لا توجد ملخصات أو ملفات منشورة</h3><p>ستظهر المواد المعتمدة هنا بعد إضافتها من الإدارة.</p></div> :
                <div className="subject-resource-list">
                  {materials.map((material) => (
                    <article className="subject-resource-row" key={material.id}>
                      <FileText size={18} />
                      <span><strong>{material.title}</strong><small>{material.description || material.fileName}</small></span>
                      <span className="subject-resource-action">ملف معتمد</span>
                    </article>
                  ))}
                </div>}
            </div>
          )}

          {activeTab === "videos" && (
            <div className="subject-tab-panel subject-content-group" role="tabpanel">
              {loading ? <div className="detail-empty empty-state"><div className="loading-indicator" /></div> :
                videos.length === 0 ? <div className="detail-empty empty-state"><div className="empty-icon"><PlayCircle size={20} /></div><h3>لا توجد فيديوهات منشورة</h3><p>ستظهر روابط YouTube المعتمدة هنا بعد إضافتها من الإدارة.</p></div> :
                <div className="subject-resource-list">
                  {videos.map((video) => (
                    <a className="subject-resource-row" href={`https://www.youtube.com/watch?v=${video.youtubeId}`} key={video.id} rel="noopener noreferrer" target="_blank">
                      <PlayCircle size={18} />
                      <span><strong>{video.title}</strong><small>{video.description || "فيديو تعليمي معتمد"}</small></span>
                      <span className="subject-resource-action">فتح <ArrowUpRight size={13} /></span>
                    </a>
                  ))}
                </div>}
            </div>
          )}

          {activeTab === "practice" && (
            <div className="subject-tab-panel subject-content-group" role="tabpanel">
              <div className="detail-empty empty-state">
                <div className="empty-icon"><ArrowUpRight size={20} /></div>
                <h3>تدريب المقرر</h3>
                <p>انتقل إلى بنك الأسئلة للاختيار من الاختبارات المنشورة حسب المقرر.</p>
                <Link className="primary-button" href="/question-bank">فتح بنك الأسئلة</Link>
              </div>
            </div>
          )}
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
            <div className="material-row"><FileText size={17} /><span>{text.pdfs}</span><span className="material-status">{materials.length ? `${materials.length} ملف` : text.notAdded}</span></div>
            <div className="material-row"><Video size={17} /><span>{text.videos}</span><span className="material-status">{videos.length ? `${videos.length} فيديو` : text.notAdded}</span></div>
            <div className="material-row"><ArrowUpRight size={17} /><span>أسئلة تدريبية</span><span className="material-status">بنك الأسئلة</span></div>
          </section>
        </aside>
      </div>
    </div>
  );
}
