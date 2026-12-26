import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/authorize-admin";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const deckSchema = z.object({
  subjectId: z.string().min(1).nullable().optional(),
  lectureId: z.string().min(1).nullable().optional(),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(3000).nullable().optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
  cards: z.array(z.object({
    front: z.string().trim().min(1).max(3000),
    back: z.string().trim().min(1).max(5000),
  })).min(1).max(500),
});

export async function POST(request: Request) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const body = await validateJson(request, deckSchema);
  if (!body.success) return body.response;
  const { cards, ...deckData } = body.data;
  const deck = await getPrismaClient().flashcardDeck.create({
    data: {
      subjectId: deckData.subjectId ?? undefined,
      lectureId: deckData.lectureId ?? undefined,
      title: deckData.title,
      description: deckData.description ?? undefined,
      status: deckData.status,
      cards: {
        create: cards.map((card, position) => ({ ...card, position })),
      },
    },
    include: { cards: true },
  });
  await getPrismaClient().auditLog.create({
    data: {
      actorId: authorization.user.id,
      action: "FLASHCARD_DECK_CREATED",
      metadata: { deckId: deck.id, cardCount: cards.length },
    },
  });
  return NextResponse.json({ deck }, { status: 201 });
}
