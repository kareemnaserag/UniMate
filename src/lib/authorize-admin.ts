import { NextResponse } from "next/server";
import { RoleKey } from "@/generated/prisma/client";
import { AuthError, requireAnyRole } from "@/lib/auth";

export async function authorizeAdmin() {
  try {
    return {
      authorized: true as const,
      user: await requireAnyRole([RoleKey.ADMIN, RoleKey.SUPER_ADMIN]),
    };
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        authorized: false as const,
        response: NextResponse.json({ error: error.message }, { status: error.status }),
      };
    }
    throw error;
  }
}
