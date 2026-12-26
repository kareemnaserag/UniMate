import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const reviewSchema = z.object({
  cardId: z.string().min(1),
  known: z.boolean(),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  const body = await validateJson(request, reviewSchema);
  if (!body.success) return body.response;
  const card = await getPrismaClient().flashcard.findFirst({
    where: { id: body.data.cardId, deckId: id },
    select: { id: true },
  });
  if (!card) return NextResponse.json({ error: "البطاقة غير موجودة في المجموعة." }, { status: 404 });
  const nextReviewAt = new Date();
  nextReviewAt.setDate(nextReviewAt.getDate() + (body.data.known ? 7 : 1));
  const review = await getPrismaClient().flashcardReview.create({
    data: {
      cardId: card.id,
      userId: user.id,
      known: body.data.known,
      nextReviewAt,
    },
  });
  return NextResponse.json({ review });
}
