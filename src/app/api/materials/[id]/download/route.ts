import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { NextResponse } from "next/server";
import { ContentStatus } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { getPrismaClient } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  const material = await getPrismaClient().learningMaterial.findFirst({
    where: { id, status: ContentStatus.PUBLISHED },
  });
  if (!material) return NextResponse.json({ error: "الملف غير موجود أو غير منشور." }, { status: 404 });

  const region = process.env.S3_REGION;
  const bucket = process.env.S3_BUCKET;
  const accessKeyId = process.env.S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
  if (!region || !bucket || !accessKeyId || !secretAccessKey) {
    return NextResponse.json({ error: "تخزين الملفات غير متاح حاليًا." }, { status: 503 });
  }

  const client = new S3Client({
    region,
    endpoint: process.env.S3_ENDPOINT || undefined,
    forcePathStyle: Boolean(process.env.S3_FORCE_PATH_STYLE),
    credentials: { accessKeyId, secretAccessKey },
  });
  const downloadUrl = await getSignedUrl(
    client,
    new GetObjectCommand({
      Bucket: bucket,
      Key: material.storageKey,
      ResponseContentDisposition: `attachment; filename="${material.fileName.replaceAll("\"", "")}"`,
    }),
    { expiresIn: 300 },
  );
  await getPrismaClient().materialDownload.create({
    data: { materialId: material.id, userId: user.id },
  });
  return NextResponse.json({ downloadUrl });
}
