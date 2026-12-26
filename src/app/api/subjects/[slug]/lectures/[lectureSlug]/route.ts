import { NextResponse } from "next/server";
import { ContentStatus } from "@/generated/prisma/client";
import { getPrismaClient } from "@/lib/prisma";

type RouteContext = { params: Promise<{ slug: string; lectureSlug: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { slug, lectureSlug } = await params;
  const lecture = await getPrismaClient().lecture.findFirst({
    where: {
      slug: lectureSlug,
      status: ContentStatus.PUBLISHED,
      chapter: { subject: { slug, status: ContentStatus.PUBLISHED } },
    },
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      importantNotes: true,
      practicalExamples: true,
      relatedExercises: true,
      youtubeUrl: true,
      pdfUrl: true,
      summaryUrl: true,
      publishedAt: true,
      chapter: {
        select: {
          title: true,
          subject: {
            select: { id: true, slug: true, name: true },
          },
        },
      },
      unit: { select: { id: true, title: true } },
      week: { select: { id: true, title: true, weekNumber: true } },
      materials: {
        where: { status: ContentStatus.PUBLISHED },
        select: {
          id: true,
          title: true,
          description: true,
          fileName: true,
          mimeType: true,
          byteSize: true,
        },
      },
      videos: {
        where: { status: ContentStatus.PUBLISHED },
        orderBy: { position: "asc" },
        select: { id: true, title: true, description: true, youtubeId: true, category: true },
      },
    },
  });
  if (!lecture) return NextResponse.json({ error: "المحاضرة غير موجودة أو غير منشورة." }, { status: 404 });
  return NextResponse.json({ lecture });
}
