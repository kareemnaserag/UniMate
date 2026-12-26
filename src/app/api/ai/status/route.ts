import { NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/prisma";

export async function GET() {
  const database = getPrismaClient();
  const [documents, chunks] = await Promise.all([
    database.aIDocument.count({ where: { status: "INDEXED" } }),
    database.aIChunk.count(),
  ]);
  const configured = Boolean(
    process.env.AI_API_KEY &&
    process.env.AI_API_URL &&
    process.env.AI_MODEL
  );
  return NextResponse.json({
    configured,
    indexedDocuments: documents,
    indexedChunks: chunks,
  });
}
