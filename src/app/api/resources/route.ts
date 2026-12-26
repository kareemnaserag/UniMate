import { NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  const { searchParams } = new URL(request.url);
  const subjectId = searchParams.get("subjectId");
  const topic = searchParams.get("topic")?.trim();

  const resources = await getPrismaClient().learningResource.findMany({
    where: {
      verified: true,
      ...(subjectId ? { subjectId } : {}),
      ...(topic ? { topic: { contains: topic, mode: "insensitive" } } : {}),
    },
    include: {
      subject: { select: { id: true, name: true, slug: true } },
      ratings: { select: { rating: true, userId: true } },
      favorites: user ? { where: { userId: user.id }, select: { id: true } } : false,
    },
    orderBy: [{ type: "asc" }, { title: "asc" }],
  });
  return NextResponse.json({
    resources: resources.map(({ ratings, favorites, ...resource }) => ({
      ...resource,
      averageRating: ratings.length === 0
        ? null
        : Math.round((ratings.reduce((sum, item) => sum + item.rating, 0) / ratings.length) * 10) / 10,
      ratingCount: ratings.length,
      userRating: user ? ratings.find((item) => item.userId === user.id)?.rating ?? null : null,
      favorited: user ? (Array.isArray(favorites) && favorites.length > 0) : false,
    })),
  });
}
