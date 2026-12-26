import { NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/prisma";

export async function GET() {
  const subjects = await getPrismaClient().subject.findMany({
    select: { id: true, slug: true, name: true, position: true },
    orderBy: { position: "asc" },
  });
  return NextResponse.json({ subjects });
}
