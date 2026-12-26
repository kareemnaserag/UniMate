import { NextResponse } from "next/server";
import { ContentStatus } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { getPrismaClient } from "@/lib/prisma";

type RouteContext = { params: Promise<{ slug: string }> };

export async function POST(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { slug } = await params;
  const subject = await getPrismaClient().subject.findFirst({
    where: { slug, status: ContentStatus.PUBLISHED },
    select: { id: true },
  });
  if (!subject) return NextResponse.json({ error: "المقرر غير موجود أو غير منشور." }, { status: 404 });

  const enrollment = await getPrismaClient().subjectEnrollment.upsert({
    where: { subjectId_userId: { subjectId: subject.id, userId: user.id } },
    create: { subjectId: subject.id, userId: user.id },
    update: {},
  });
  return NextResponse.json({ enrollment }, { status: 201 });
}
