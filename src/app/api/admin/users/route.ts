import { NextResponse } from "next/server";
import { UserStatus } from "@/generated/prisma/client";
import { authorizeAdmin } from "@/lib/authorize-admin";
import { getPrismaClient } from "@/lib/prisma";

export async function GET(request: Request) {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization.response;

  const { searchParams } = new URL(request.url);
  const statusValue = searchParams.get("status");
  const query = searchParams.get("q")?.trim();
  const page = Math.max(1, Number(searchParams.get("page") || "1"));
  const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize") || "20")));

  const status = statusValue && Object.values(UserStatus).includes(statusValue as UserStatus)
    ? statusValue as UserStatus
    : undefined;

  const where = {
    ...(status ? { status } : {}),
    ...(query ? {
      OR: [
        { name: { contains: query, mode: "insensitive" as const } },
        { email: { contains: query, mode: "insensitive" as const } },
        { studentId: { contains: query, mode: "insensitive" as const } },
      ],
    } : {}),
  };

  const database = getPrismaClient();
  const [users, total] = await database.$transaction([
    database.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        studentId: true,
        academicYear: true,
        department: true,
        status: true,
        lastLoginAt: true,
        createdAt: true,
        roles: { select: { role: { select: { key: true } } } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    database.user.count({ where }),
  ]);

  return NextResponse.json({
    users: users.map((user) => ({
      ...user,
      roles: user.roles.map(({ role }) => role.key),
    })),
    pagination: { page, pageSize, total, pageCount: Math.ceil(total / pageSize) },
  });
}
