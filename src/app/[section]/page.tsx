import { Suspense } from "react";
import { notFound } from "next/navigation";
import { SectionContent } from "@/components/section-content";
import { PageLoading } from "@/components/page-loading";
import type { SectionKey } from "@/components/section-content";

const sections: SectionKey[] = [
  "planner",
  "exams",
  "lectures",
  "summaries",
  "videos",
  "question-bank",
  "resources",
  "progress",
  "community",
  "announcements",
  "settings",
];

const sectionSet = new Set<string>(sections);

function isSectionKey(section: string): section is SectionKey {
  return sectionSet.has(section);
}

export function generateStaticParams() {
  return sections.map((section) => ({ section }));
}

export default async function SectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  return (
    <Suspense fallback={<PageLoading />}>
      <SectionContentByRoute params={params} />
    </Suspense>
  );
}

async function SectionContentByRoute({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!isSectionKey(section)) notFound();
  return <SectionContent section={section} />;
}
