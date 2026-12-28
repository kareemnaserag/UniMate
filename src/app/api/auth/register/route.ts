import { NextResponse } from "next/server";
import { Prisma, RoleKey, UserStatus } from "@/generated/prisma/client";
import { assertAuthConfigured } from "@/lib/auth";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { hash } from "bcryptjs";
import { z } from "zod";
import { headers } from "next/headers";
import { consumeRateLimit } from "@/lib/rate-limit";

const registrationSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().toLowerCase().email().max(254),
  studentId: z.string().trim().min(3).max(30).regex(/^[A-Za-z0-9_-]+$/),
  academicYear: z.number().int().min(1).max(6),
  department: z.string().trim().min(2).max(120),
  password: z.string().min(12).max(128),
});

export async function POST(request: Request) {
  const forwardedFor = (await headers()).get("x-forwarded-for");
  const limiter = await consumeRateLimit(`register:${forwardedFor || "unknown"}`, 5, 60 * 60 * 1000);
  if (limiter.unavailable) {
    return NextResponse.json({ error: "خدمة الحماية غير متاحة مؤقتًا. حاول لاحقًا." }, { status: 503 });
  }
  if (!limiter.allowed) {
    return NextResponse.json(
      { error: "تجاوزت عدد طلبات التسجيل المسموح بها مؤقتًا." },
      { status: 429, headers: { "Retry-After": String(limiter.retryAfterSeconds) } },
    );
  }
  const body = await validateJson(request, registrationSchema);
  if (!body.success) return body.response;

  assertAuthConfigured();
  const database = getPrismaClient();
  const studentRole = await database.role.upsert({
    where: { key: RoleKey.STUDENT },
    create: { key: RoleKey.STUDENT },
    update: {},
  });
  const passwordHash = await hash(body.data.password, 12);

  try {
    const user = await database.user.create({
      data: {
        name: body.data.name,
        email: body.data.email,
        passwordHash,
        studentId: body.data.studentId,
        academicYear: body.data.academicYear,
        department: body.data.department,
        status: UserStatus.PENDING,
        roles: { create: { roleId: studentRole.id } },
      },
      select: { id: true, name: true, email: true },
    });

    await database.notification.create({
      data: {
        userId: user.id,
        title: "تم استلام طلب التسجيل",
        body: "طلبك بانتظار موافقة إدارة المنصة.",
        href: "/profile",
      },
    });
    return NextResponse.json({
      user,
      status: "PENDING",
      message: "تم استلام الطلب. يمكن تسجيل الدخول بعد موافقة الإدارة.",
    }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const target = error.meta?.target;
      const fields = Array.isArray(target)
        ? target.filter((field): field is string => typeof field === "string")
        : typeof target === "string"
          ? [target]
          : [];
      const normalizedFields = fields.map((field) => field.toLowerCase().replace(/[^a-z]/g, ""));
      const errorMessage = normalizedFields.some((field) => field.includes("email"))
        ? "هذا البريد الإلكتروني مسجل بالفعل. سجّل الدخول بدلًا من إنشاء حساب جديد."
        : normalizedFields.some((field) => field.includes("studentid"))
          ? "هذا الرقم الجامعي مسجل بالفعل. تحقق من الرقم أو تواصل مع إدارة المنصة."
          : "بيانات التسجيل مستخدمة بالفعل. تحقق من البريد الإلكتروني والرقم الجامعي.";
      return NextResponse.json({ error: errorMessage }, { status: 409 });
    }
    throw error;
  }
}
