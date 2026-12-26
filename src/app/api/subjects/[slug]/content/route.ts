import { NextResponse } from "next/server";
import { ContentStatus } from "@/generated/prisma/client";
import { getPrismaClient } from "@/lib/prisma";

type RouteContext = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { slug } = await params;
  const subject = await getPrismaClient().subject.findFirst({
    where: { slug, status: ContentStatus.PUBLISHED },
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      imageUrl: true,
      instructorName: true,
      instructorTitle: true,
      syllabus: true,
      academicYear: true,
      semester: { select: { id: true, code: true, name: true } },
      units: {
        where: { status: ContentStatus.PUBLISHED },
        orderBy: { position: "asc" },
        select: {
          id: true,
          title: true,
          description: true,
          position: true,
          lectures: {
            where: { status: ContentStatus.PUBLISHED },
            orderBy: { position: "asc" },
            select: {
              id: true,
              slug: true,
              title: true,
              description: true,
              position: true,
              publishedAt: true,
              youtubeUrl: true,
              pdfUrl: true,
              summaryUrl: true,
            },
          },
        },
      },
      chapters: {
        orderBy: { position: "asc" },
        select: {
          id: true,
          title: true,
          description: true,
          position: true,
          lectures: {
            where: { status: ContentStatus.PUBLISHED },
            orderBy: { position: "asc" },
            select: {
              id: true,
              slug: true,
              title: true,
              description: true,
              position: true,
              publishedAt: true,
            },
          },
        },
      },
      materials: {
        where: { status: ContentStatus.PUBLISHED },
        orderBy: { publishedAt: "desc" },
        select: {
          id: true,
          title: true,
          description: true,
          type: true,
          fileName: true,
          mimeType: true,
          byteSize: true,
          publishedAt: true,
          lectureId: true,
        },
      },
      videos: {
        where: { status: ContentStatus.PUBLISHED },
        orderBy: { position: "asc" },
        select: {
          id: true,
          title: true,
          description: true,
          youtubeId: true,
          category: true,
          lectureId: true,
          position: true,
        },
      },
    },
  });

  if (!subject) return NextResponse.json({ error: "المقرر غير موجود أو غير منشور." }, { status: 404 });
  return NextResponse.json({ subject });
}
