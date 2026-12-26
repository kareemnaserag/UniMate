import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";

const profileSchema = z.object({
  name: z.string().trim().min(1).max(80),
  studentId: z.string().trim().min(3).max(30).regex(/^[A-Za-z0-9_-]+$/).nullable().optional(),
  academicYear: z.number().int().min(1).max(6).nullable().optional(),
  department: z.string().trim().min(2).max(120).nullable().optional(),
  themePreference: z.enum(["light", "dark"]).optional(),
  localePreference: z.enum(["ar", "en"]).optional(),
});

export async function GET() {
  const currentUser = await getCurrentUser();
  if (!currentUser) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const user = await getPrismaClient().user.findUnique({
    where: { id: currentUser.id },
    select: {
      id: true,
      name: true,
      email: true,
      studentId: true,
      academicYear: true,
      department: true,
      status: true,
      themePreference: true,
      localePreference: true,
      approvedAt: true,
      lastLoginAt: true,
      roles: { select: { role: { select: { key: true } } } },
    },
  });
  return NextResponse.json({ user });
}

export async function PATCH(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const body = await validateJson(request, profileSchema);
  if (!body.success) return body.response;

  try {
    const user = await getPrismaClient().user.update({
      where: { id: currentUser.id },
      data: body.data,
      select: {
        id: true,
        name: true,
        email: true,
        studentId: true,
        academicYear: true,
        department: true,
        status: true,
        themePreference: true,
        localePreference: true,
        approvedAt: true,
        lastLoginAt: true,
      },
    });
    return NextResponse.json({ user });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "الرقم الجامعي مستخدم لحساب آخر." }, { status: 409 });
    }
    throw error;
  }
}
