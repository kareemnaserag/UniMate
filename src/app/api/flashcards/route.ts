import { NextResponse } from "next/server";
import { ContentStatus } from "@/generated/prisma/client";
import { getPrismaClient } from "@/lib/prisma";

export async function GET() {
  const decks = await getPrismaClient().flashcardDeck.findMany({
    where: { status: ContentStatus.PUBLISHED },
    include: {
      subject: { select: { id: true, name: true } },
      lecture: { select: { id: true, title: true } },
      cards: { select: { id: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({
    decks: decks.map(({ cards, ...deck }) => ({ ...deck, cardCount: cards.length })),
  });
}
