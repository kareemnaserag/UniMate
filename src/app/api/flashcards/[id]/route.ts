import { NextResponse } from "next/server";
import { ContentStatus } from "@/generated/prisma/client";
import { getPrismaClient } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { id } = await params;
  const deck = await getPrismaClient().flashcardDeck.findFirst({
    where: { id, status: ContentStatus.PUBLISHED },
    include: {
      subject: { select: { id: true, name: true } },
      lecture: { select: { id: true, title: true } },
      cards: { orderBy: { position: "asc" } },
    },
  });
  if (!deck) return NextResponse.json({ error: "مجموعة البطاقات غير موجودة أو غير منشورة." }, { status: 404 });
  return NextResponse.json({ deck });
}
