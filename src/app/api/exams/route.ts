import { NextResponse } from "next/server";
import { ContentStatus } from "@/generated/prisma/client";
import { getPrismaClient } from "@/lib/prisma";

export async function GET() {
  const exams = await getPrismaClient().exam.findMany({
    where: { status: ContentStatus.PUBLISHED },
    include: { subject: { select: { id: true, name: true, slug: true } } },
    orderBy: { startsAt: "asc" },
  });
  return NextResponse.json({ exams });
}
