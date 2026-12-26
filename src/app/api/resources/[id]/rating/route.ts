import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const ratingSchema = z.object({ rating: z.number().int().min(1).max(5) });
type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  const body = await validateJson(request, ratingSchema);
  if (!body.success) return body.response;
  const resource = await getPrismaClient().learningResource.findUnique({ where: { id }, select: { id: true } });
  if (!resource) return NextResponse.json({ error: "المورد غير موجود." }, { status: 404 });
  const rating = await getPrismaClient().resourceRating.upsert({
    where: { resourceId_userId: { resourceId: id, userId: user.id } },
    create: { resourceId: id, userId: user.id, rating: body.data.rating },
    update: { rating: body.data.rating },
  });
  return NextResponse.json({ rating });
}
