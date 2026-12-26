import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CourseContentManager } from "@/components/course-content-manager";
import { PageLoading } from "@/components/page-loading";
import { AuthError, requireAnyRole } from "@/lib/auth";
import { RoleKey } from "@/generated/prisma/client";

export default function AdminContentPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <AdminContentWorkspace />
    </Suspense>
  );
}

async function AdminContentWorkspace() {
  try {
    await requireAnyRole([RoleKey.ADMIN, RoleKey.SUPER_ADMIN]);
  } catch (error) {
    if (error instanceof AuthError) redirect(error.status === 401 ? "/login" : "/");
    throw error;
  }
  return <CourseContentManager />;
}
