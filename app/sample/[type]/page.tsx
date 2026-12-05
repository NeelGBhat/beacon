import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BriefView } from "@/components/briefs/BriefView";
import { getSampleBrief } from "@/lib/samples";
import { isResearchType, RESEARCH_CONFIG, RESEARCH_TYPES } from "@/lib/research/types";

export function generateStaticParams() {
  return RESEARCH_TYPES.map((type) => ({ type }));
}

export async function generateMetadata({ params }: { params: Promise<{ type: string }> }): Promise<Metadata> {
  const { type } = await params;
  return { title: isResearchType(type) ? `Sample ${RESEARCH_CONFIG[type].label.toLowerCase()}` : "Sample brief" };
}

export default async function SamplePage({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  if (!isResearchType(type)) notFound();
  return <BriefView brief={getSampleBrief(type)} />;
}
