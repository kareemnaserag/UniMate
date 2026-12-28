import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";
import { headers } from "next/headers";
import { consumeRateLimit } from "@/lib/rate-limit";

const forgotSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
});

export async function POST(request: Request) {
  const forwardedFor = (await headers()).get("x-forwarded-for");
  const limiter = await consumeRateLimit(`forgot:${forwardedFor || "unknown"}`, 5, 60 * 60 * 1000);
  if (limiter.unavailable) {
    return NextResponse.json({ error: "خدمة الحماية غير متاحة مؤقتًا. حاول لاحقًا." }, { status: 503 });
  }
  if (!limiter.allowed) {
    return NextResponse.json(
      { error: "تجاوزت عدد طلبات الاستعادة المسموح بها مؤقتًا." },
      { status: 429, headers: { "Retry-After": String(limiter.retryAfterSeconds) } },
    );
  }
  const body = await validateJson(request, forgotSchema);
  if (!body.success) return body.response;

  const database = getPrismaClient();
  const user = await database.user.findUnique({
    where: { email: body.data.email },
    select: { id: true },
  });

  if (user) {
    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    await database.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });
  }

  return NextResponse.json({
    message: "إذا كان الحساب موجودًا، فقد أُنشئ رابط استعادة آمنًا.",
  });
}
