import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const progressSchema = z.object({
  watchedSeconds: z.number().int().min(0).max(1000000),
  durationSeconds: z.number().int().min(1).max(1000000).nullable().optional(),
  completed: z.boolean().optional(),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  const body = await validateJson(request, progressSchema);
  if (!body.success) return body.response;

  const video = await getPrismaClient().courseVideo.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!video) return NextResponse.json({ error: "الفيديو غير موجود." }, { status: 404 });

  const progress = await getPrismaClient().videoProgress.upsert({
    where: { videoId_userId: { videoId: id, userId: user.id } },
    create: {
      videoId: id,
      userId: user.id,
      watchedSeconds: body.data.watchedSeconds,
      durationSeconds: body.data.durationSeconds,
      completed: body.data.completed ?? false,
      completedAt: body.data.completed ? new Date() : null,
    },
    update: {
      watchedSeconds: body.data.watchedSeconds,
      durationSeconds: body.data.durationSeconds,
      completed: body.data.completed,
      completedAt: body.data.completed ? new Date() : null,
    },
  });
  return NextResponse.json({ progress });
}
