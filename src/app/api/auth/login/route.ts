import { NextResponse } from "next/server";
import { UserStatus } from "@/generated/prisma/client";
import { compare } from "bcryptjs";
import { assertAuthConfigured, setSession } from "@/lib/auth";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";
import { headers } from "next/headers";
import { consumeRateLimit } from "@/lib/rate-limit";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(128),
});

export async function POST(request: Request) {
  const forwardedFor = (await headers()).get("x-forwarded-for");
  const limiter = await consumeRateLimit(`login:${forwardedFor || "unknown"}`, 10, 15 * 60 * 1000);
  if (limiter.unavailable) {
    return NextResponse.json({ error: "خدمة الحماية غير متاحة مؤقتًا. حاول لاحقًا." }, { status: 503 });
  }
  if (!limiter.allowed) {
    return NextResponse.json(
      { error: "عدد محاولات الدخول كبير جدًا. حاول لاحقًا." },
      { status: 429, headers: { "Retry-After": String(limiter.retryAfterSeconds) } },
    );
  }
  const body = await validateJson(request, loginSchema);
  if (!body.success) return body.response;

  assertAuthConfigured();
  const user = await getPrismaClient().user.findUnique({
    where: { email: body.data.email },
    select: {
      id: true,
      email: true,
      name: true,
      passwordHash: true,
      status: true,
    },
  });

  if (
    !user ||
    !(await compare(body.data.password, user.passwordHash))
  ) {
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }

  if (user.status === UserStatus.PENDING) {
    return NextResponse.json({ error: "حسابك بانتظار موافقة الإدارة." }, { status: 403 });
  }
  if (user.status === UserStatus.REJECTED) {
    return NextResponse.json({ error: "تم رفض طلب تسجيل هذا الحساب." }, { status: 403 });
  }
  if (user.status === UserStatus.SUSPENDED || user.status === UserStatus.DISABLED) {
    return NextResponse.json({ error: "تم تعليق حسابك." }, { status: 403 });
  }
  if (user.status !== UserStatus.ACTIVE) {
    return NextResponse.json({ error: "الحساب غير متاح للدخول حاليًا." }, { status: 403 });
  }

  await setSession(user.id);
  await getPrismaClient().user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });
  return NextResponse.json({
    user: { id: user.id, name: user.name, email: user.email },
  });
}
