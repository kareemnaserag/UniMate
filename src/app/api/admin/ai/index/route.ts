import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/authorize-admin";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const indexSchema = z.object({
  lectureId: z.string().min(1),
});

function chunkText(text: string, size = 900) {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [] as string[];
  const chunks: string[] = [];
  for (let index = 0; index < normalized.length; index += size) {
    chunks.push(normalized.slice(index, index + size).trim());
  }
  return chunks;
}

export async function POST(request: Request) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const body = await validateJson(request, indexSchema);
  if (!body.success) return body.response;

  const database = getPrismaClient();
  const lecture = await database.lecture.findUnique({
    where: { id: body.data.lectureId },
    include: {
      chapter: { include: { subject: true } },
      materials: { select: { title: true, description: true } },
      videos: { select: { title: true, description: true } },
    },
  });
  if (!lecture) return NextResponse.json({ error: "المحاضرة غير موجودة." }, { status: 404 });

  const sourceText = [
    lecture.title,
    lecture.description,
    lecture.importantNotes,
    lecture.practicalExamples ? JSON.stringify(lecture.practicalExamples) : null,
    lecture.relatedExercises ? JSON.stringify(lecture.relatedExercises) : null,
    ...lecture.materials.map((item) => `${item.title}\n${item.description ?? ""}`),
    ...lecture.videos.map((item) => `${item.title}\n${item.description ?? ""}`),
  ].filter((item): item is string => Boolean(item)).join("\n\n");

  if (!sourceText.trim()) {
    return NextResponse.json({
      error: "لا يوجد نص معتمد داخل المحاضرة للفهرسة.",
    }, { status: 400 });
  }

  const chunks = chunkText(sourceText);
  const document = await database.aIDocument.upsert({
    where: { id: `lecture-${lecture.id}` },
    create: {
      id: `lecture-${lecture.id}`,
      subjectId: lecture.chapter.subjectId,
      lectureId: lecture.id,
      title: lecture.title,
      sourceType: "LECTURE",
      sourceLabel: `${lecture.chapter.subject.name} / ${lecture.title}`,
      status: "INDEXED",
      indexedAt: new Date(),
      chunks: {
        create: chunks.map((content, chunkIndex) => ({ chunkIndex, content, section: lecture.title })),
      },
    },
    update: {
      subjectId: lecture.chapter.subjectId,
      lectureId: lecture.id,
      title: lecture.title,
      sourceLabel: `${lecture.chapter.subject.name} / ${lecture.title}`,
      status: "INDEXED",
      error: null,
      indexedAt: new Date(),
      chunks: { deleteMany: {}, create: chunks.map((content, chunkIndex) => ({ chunkIndex, content, section: lecture.title })) },
    },
  });
  await database.auditLog.create({
    data: {
      actorId: authorization.user.id,
      action: "AI_DOCUMENT_INDEXED",
      metadata: { documentId: document.id, lectureId: lecture.id, chunkCount: chunks.length },
    },
  });
  return NextResponse.json({ documentId: document.id, chunkCount: chunks.length });
}
