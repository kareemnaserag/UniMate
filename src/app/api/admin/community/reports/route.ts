import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/authorize-admin";
import { getPrismaClient } from "@/lib/prisma";

export async function GET() {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;
  const reports = await getPrismaClient().contentReport.findMany({
    include: {
      reporter: { select: { id: true, name: true, email: true } },
      post: { select: { id: true, title: true, body: true, status: true } },
      comment: { select: { id: true, body: true, status: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ reports });
}
