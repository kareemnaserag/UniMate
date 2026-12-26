import { randomUUID } from "node:crypto";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/authorize-admin";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const presignSchema = z.object({
  fileName: z.string().trim().min(1).max(180),
  mimeType: z.enum([
    "application/pdf",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
  ]),
  byteSize: z.number().int().min(1).max(20 * 1024 * 1024),
});

export async function POST(request: Request) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const body = await validateJson(request, presignSchema);
  if (!body.success) return body.response;

  const region = process.env.S3_REGION;
  const bucket = process.env.S3_BUCKET;
  const accessKeyId = process.env.S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
  if (!region || !bucket || !accessKeyId || !secretAccessKey) {
    return NextResponse.json({
      error: "تخزين الملفات غير مضبوط. اضبط بيانات S3 قبل رفع المحتوى.",
    }, { status: 503 });
  }

  const extension = body.data.fileName.split(".").pop()?.toLowerCase() || "bin";
  const storageKey = `unimate/materials/${randomUUID()}.${extension}`;
  const client = new S3Client({
    region,
    endpoint: process.env.S3_ENDPOINT || undefined,
    forcePathStyle: Boolean(process.env.S3_FORCE_PATH_STYLE),
    credentials: { accessKeyId, secretAccessKey },
  });
  const uploadUrl = await getSignedUrl(
    client,
    new PutObjectCommand({
      Bucket: bucket,
      Key: storageKey,
      ContentType: body.data.mimeType,
      ContentLength: body.data.byteSize,
      ServerSideEncryption: "AES256",
    }),
    { expiresIn: 300 },
  );
  return NextResponse.json({
    uploadUrl,
    storageKey,
    bucket,
  });
}
