import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ResearchWorkspace } from "@/components/research/ResearchWorkspace";
import { isResearchType, RESEARCH_CONFIG, RESEARCH_TYPES } from "@/lib/research/types";

export function generateStaticParams() {
  return RESEARCH_TYPES.map((type) => ({ type }));
}

export async function generateMetadata({ params }: { params: Promise<{ type: string }> }): Promise<Metadata> {
  const { type } = await params;
  return { title: isResearchType(type) ? RESEARCH_CONFIG[type].label : "Research" };
}

export default async function ResearchPage({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  if (!isResearchType(type)) notFound();
  return (
    <Suspense>
      <ResearchWorkspace type={type} />
    </Suspense>
  );
}
