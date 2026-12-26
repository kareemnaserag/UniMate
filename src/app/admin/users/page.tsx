import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminUsersManager } from "@/components/admin-users-manager";
import { PageLoading } from "@/components/page-loading";
import { AuthError, requireAnyRole } from "@/lib/auth";
import { RoleKey } from "@/generated/prisma/client";

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <AdminUsersDashboard />
    </Suspense>
  );
}

async function AdminUsersDashboard() {
  try {
    await requireAnyRole([RoleKey.ADMIN, RoleKey.SUPER_ADMIN]);
  } catch (error) {
    if (error instanceof AuthError) redirect(error.status === 401 ? "/login" : "/");
    throw error;
  }
  return <AdminUsersManager />;
}
