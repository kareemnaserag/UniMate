import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";
import { headers } from "next/headers";
import { consumeRateLimit } from "@/lib/rate-limit";

const resetSchema = z.object({
  token: z.string().min(32).max(128),
  password: z.string().min(12).max(128),
});

export async function POST(request: Request) {
  const forwardedFor = (await headers()).get("x-forwarded-for");
  const limiter = await consumeRateLimit(`reset:${forwardedFor || "unknown"}`, 10, 60 * 60 * 1000);
  if (limiter.unavailable) {
    return NextResponse.json({ error: "خدمة الحماية غير متاحة مؤقتًا. حاول لاحقًا." }, { status: 503 });
  }
  if (!limiter.allowed) {
    return NextResponse.json(
      { error: "تجاوزت عدد محاولات استعادة كلمة المرور المسموح بها." },
      { status: 429, headers: { "Retry-After": String(limiter.retryAfterSeconds) } },
    );
  }
  const body = await validateJson(request, resetSchema);
  if (!body.success) return body.response;

  const tokenHash = createHash("sha256").update(body.data.token).digest("hex");
  const database = getPrismaClient();
  const reset = await database.passwordResetToken.findUnique({
    where: { tokenHash },
    select: { id: true, userId: true, expiresAt: true, usedAt: true },
  });

  if (!reset || reset.usedAt || reset.expiresAt <= new Date()) {
    return NextResponse.json({ error: "رابط الاستعادة غير صالح أو منتهي." }, { status: 400 });
  }

  await database.$transaction([
    database.user.update({
      where: { id: reset.userId },
      data: { passwordHash: await hash(body.data.password, 12) },
    }),
    database.passwordResetToken.update({
      where: { id: reset.id },
      data: { usedAt: new Date() },
    }),
  ]);

  return NextResponse.json({ message: "تم تغيير كلمة المرور بنجاح." });
}
