import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText, PlayCircle } from "lucide-react";
import { ContentStatus } from "@/generated/prisma/client";
import { getPrismaClient } from "@/lib/prisma";
import { PageLoading } from "@/components/page-loading";
import { LectureCompleteButton } from "@/components/lecture-complete-button";

type RouteParams = Promise<{ slug: string; lectureSlug: string }>;

export default function LecturePage({ params }: { params: RouteParams }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <LectureContent params={params} />
    </Suspense>
  );
}

async function LectureContent({ params }: { params: RouteParams }) {
  const { slug, lectureSlug } = await params;
  const lecture = await getPrismaClient().lecture.findFirst({
    where: {
      slug: lectureSlug,
      status: ContentStatus.PUBLISHED,
      chapter: { subject: { slug, status: ContentStatus.PUBLISHED } },
    },
    include: {
      chapter: { include: { subject: true } },
      unit: true,
      week: true,
      materials: { where: { status: ContentStatus.PUBLISHED }, orderBy: { createdAt: "desc" } },
      videos: { where: { status: ContentStatus.PUBLISHED }, orderBy: { position: "asc" } },
    },
  });
  if (!lecture) notFound();

  return (
    <div className="page-stack lecture-page">
      <Link className="back-link" href={`/subjects/${slug}`}>
        <ArrowLeft size={16} /> العودة إلى المقرر
      </Link>
      <section className="subject-hero">
        <div className="subject-hero-copy">
          <span className="eyebrow">
            {lecture.chapter.subject.name}
            {lecture.week ? ` · الأسبوع ${lecture.week.weekNumber}` : ""}
          </span>
          <h1>{lecture.title}</h1>
          {lecture.description && <p>{lecture.description}</p>}
        </div>
      </section>

      <div className="subject-detail-grid">
        <section className="surface-card detail-card">
          <div className="card-heading">
            <div><span className="eyebrow">محتوى المحاضرة</span><h2>الشروحات والمواد</h2></div>
          </div>
          {lecture.importantNotes ? (
            <article className="lecture-content-block">
              <h3>ملاحظات مهمة</h3>
              <p>{lecture.importantNotes}</p>
            </article>
          ) : null}
          {lecture.practicalExamples ? (
            <article className="lecture-content-block">
              <h3>أمثلة تطبيقية</h3>
              <pre>{JSON.stringify(lecture.practicalExamples, null, 2)}</pre>
            </article>
          ) : null}
          {lecture.relatedExercises ? (
            <article className="lecture-content-block">
              <h3>تمارين مرتبطة</h3>
              <pre>{JSON.stringify(lecture.relatedExercises, null, 2)}</pre>
            </article>
          ) : null}
          {!lecture.importantNotes && !lecture.practicalExamples && !lecture.relatedExercises && (
            <div className="admin-empty">لم تتم إضافة شرح تفصيلي بعد.</div>
          )}
          <LectureCompleteButton lectureId={lecture.id} />
        </section>

        <aside className="subject-aside">
          <section className="surface-card detail-card">
            <span className="eyebrow">الملفات والفيديوهات</span>
            {lecture.materials.map((material) => (
              <div className="material-row" key={material.id}>
                <FileText size={17} /><span>{material.title}</span>
                <span className="material-status">{material.fileName}</span>
              </div>
            ))}
            {lecture.videos.map((video) => (
              <a
                className="material-row"
                href={`https://www.youtube.com/watch?v=${video.youtubeId}`}
                key={video.id}
                rel="noopener noreferrer"
                target="_blank"
              >
                <PlayCircle size={17} /><span>{video.title}</span>
                <span className="material-status">فتح الفيديو</span>
              </a>
            ))}
            {lecture.materials.length === 0 && lecture.videos.length === 0 && (
              <div className="admin-empty">لا توجد ملفات أو فيديوهات منشورة.</div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
