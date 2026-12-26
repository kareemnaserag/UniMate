import { NextResponse } from "next/server";
import { Prisma, UserStatus } from "@/generated/prisma/client";
import { authorizeAdmin } from "@/lib/authorize-admin";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const statusSchema = z.object({
  status: z.enum([
    UserStatus.PENDING,
    UserStatus.ACTIVE,
    UserStatus.REJECTED,
    UserStatus.DISABLED,
    UserStatus.SUSPENDED,
  ]),
  reason: z.string().trim().max(500).optional(),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;

  const { id } = await params;
  const body = await validateJson(request, statusSchema);
  if (!body.success) return body.response;

  const database = getPrismaClient();
  try {
    const target = await database.user.findUnique({
      where: { id },
      select: { id: true, name: true, status: true },
    });
    if (!target) return NextResponse.json({ error: "المستخدم غير موجود." }, { status: 404 });

    const approved = body.data.status === UserStatus.ACTIVE;
    const rejected = body.data.status === UserStatus.REJECTED;
    const updated = await database.user.update({
      where: { id },
      data: {
        status: body.data.status,
        approvedAt: approved ? new Date() : null,
        approvedById: approved ? authorization.user.id : null,
        rejectionReason: rejected ? body.data.reason ?? null : null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        approvedAt: true,
        rejectionReason: true,
      },
    });

    const actionText =
      approved ? "تمت الموافقة على الحساب"
      : rejected ? "تم رفض الحساب"
      : body.data.status === UserStatus.SUSPENDED ? "تم تعليق الحساب"
      : body.data.status === UserStatus.DISABLED ? "تم تعطيل الحساب"
      : "تم إرجاع الحساب إلى بانتظار الموافقة";

    await database.$transaction([
      database.notification.create({
        data: {
          userId: id,
          title: actionText,
          body: rejected && body.data.reason ? body.data.reason : "تم تحديث حالة حسابك من قبل إدارة المنصة.",
          href: "/profile",
        },
      }),
      database.auditLog.create({
        data: {
          actorId: authorization.user.id,
          subjectId: id,
          action: `USER_STATUS_${body.data.status}`,
          metadata: { previousStatus: target.status, reason: body.data.reason ?? null },
        },
      }),
    ]);

    return NextResponse.json({ user: updated });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return NextResponse.json({ error: "المستخدم غير موجود." }, { status: 404 });
    }
    throw error;
  }
}
