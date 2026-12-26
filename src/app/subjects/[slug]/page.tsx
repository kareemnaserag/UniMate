import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageLoading } from "@/components/page-loading";
import { SubjectDetail } from "@/components/subject-detail";
import { subjects } from "@/lib/unimate-data";

export function generateStaticParams() {
  return subjects.map(({ slug }) => ({ slug }));
}

export default async function SubjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<PageLoading />}>
      <SubjectContent params={params} />
    </Suspense>
  );
}

async function SubjectContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const subject = subjects.find((item) => item.slug === slug);
  if (!subject) notFound();

  return <SubjectDetail subject={subject} />;
}
