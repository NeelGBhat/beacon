"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

type UseCase = "industry" | "product" | "company" | "comparison" | "differentiation" | "opportunity";
type Step = "select" | "input" | "brief";
type FormValues = { industry: string; geography: string; company: string; product: string; feature: string; companies: string; competitors: string };
type Source = { title: string; publisher: string; date?: string; url: string; quality?: string };

const emptyValues: FormValues = { industry: "", geography: "", company: "", product: "", feature: "", companies: "", competitors: "" };
const labels: Record<UseCase, string> = { industry: "Industry brief", product: "Product brief", company: "Company brief", comparison: "Feature comparison", differentiation: "Competitive differentiation", opportunity: "Opportunity brief" };
const useCases: Array<{ id: UseCase; description: string }> = [
  { id: "industry", description: "Understand a market, its buyers, and the forces shaping it." },
  { id: "product", description: "Build a concise view of a product and its customer experience." },
  { id: "company", description: "Understand a company, its strategy, products, and public activity." },
  { id: "comparison", description: "Compare how companies approach a shared capability." },
  { id: "differentiation", description: "See how a company and product are positioned against alternatives." },
  { id: "opportunity", description: "Identify customer problems, market signals, and promising whitespace." },
];

const industrySources: Source[] = [
  { title: "Wearable tech to become $232 billion industry by 2030", publisher: "GlobalData", date: "2025", url: "https://www.globaldata.com/media/strategic-intelligence/wearable-tech-to-become-232-billion-industry-by-2030-forecasts-globaldata/" },
  { title: "IoT Wearable Device Market Size, Share Report 2025–2030", publisher: "Grand View Research", date: "2025", url: "https://www.grandviewresearch.com/industry-analysis/iot-wearable-device-market-report" },
  { title: "General Wellness: Policy for Low Risk Devices", publisher: "U.S. Food & Drug Administration", date: "January 6, 2026", url: "https://www.fda.gov/regulatory-information/search-fda-guidance-documents/general-wellness-policy-low-risk-devices" },
  { title: "Health and fitness features on Apple Watch and iPhone", publisher: "Apple", date: "November 2024", url: "https://www.apple.com/health/pdf/Heart_Rate_Calorimetry_Activity_on_Apple_Watch_November_2024.pdf" },
  { title: "Galaxy Watch7", publisher: "Samsung", date: "2024", url: "https://www.samsung.com/us/watches/galaxy-watch7/" },
  { title: "How Oura Ring works", publisher: "Oura", url: "https://ouraring.com/how-it-works" },
  { title: "Health and fitness GPS smartwatches", publisher: "Garmin", url: "https://www.garmin.com/en-US/c/sports-fitness/activity-fitness-trackers/?pp=1" },
  { title: "How Does WHOOP Recovery Work?", publisher: "WHOOP", date: "March 30, 2022", url: "https://www.whoop.com/us/en/thelocker/how-does-whoop-recovery-work-101/" },
  { title: "Wearable technology in health care", publisher: "Deloitte", date: "2022", url: "https://www.deloitte.com/content/dam/insights/articles/2024/glob164601_wearable-healthcare/di-wearable-healthcare.pdf" },
];
const productSources: Source[] = [
  { title: "How Oura Ring works", publisher: "Oura", url: "https://ouraring.com/how-it-works" },
  { title: "Readiness Contributors", publisher: "Oura Member Care", date: "October 7, 2026", url: "https://support.ouraring.com/hc/en-us/articles/360057791533-Readiness-Contributors" },
  { title: "Sleep Stages", publisher: "Oura Member Care", date: "July 7, 2026", url: "https://support.ouraring.com/hc/en-us/articles/11752397946003-Sleep-Stages" },
  { title: "Oura Ring 4 review", publisher: "Wareable", date: "October 22, 2024", url: "https://www.wareable.com/fitness-trackers/oura-ring-gen-4-review" },
  { title: "Oura Ring 4 review: a future-proof smart ring with a subscription attached", publisher: "TechRadar", date: "October 17, 2024", url: "https://www.techradar.com/health-fitness/oura-ring-4-review" },
];
const comparisonSources: Source[] = [
  { title: "Galaxy Z Fold6", publisher: "Samsung", date: "2024", url: "https://www.samsung.com/us/smartphones/galaxy-z-fold6/" },
  { title: "Pixel 10 Pro Fold", publisher: "Google Store", date: "2026", url: "https://store.google.com/us/product/pixel_10_pro_fold?hl=en-US" },
  { title: "OnePlus Open", publisher: "OnePlus", date: "2023", url: "https://www.oneplus.com/us/open" },
  { title: "Which is the best folding phone-tablet?", publisher: "The Guardian", date: "January 22, 2024", url: "https://www.theguardian.com/technology/2024/jan/22/which-is-the-best-folding-phone-tablet-cutting-edge-androids-face-off" },
];
const differentiationSources: Source[] = [
  { title: "The AI workspace that works for you", publisher: "Notion", url: "https://www.notion.com/product" },
  { title: "The all-in-one doc for teams", publisher: "Coda", url: "https://coda.io/product" },
  { title: "Confluence: Team workspace", publisher: "Atlassian", url: "https://www.atlassian.com/software/confluence" },
  { title: "Confluence vs. Notion: Features and Cost Comparison", publisher: "Capterra", date: "2025", url: "https://www.capterra.com/compare/136446-186596/Confluence-vs-Notion" },
];

export default function DemoPage() {
  const [step, setStep] = useState<Step>("select");
  const [useCase, setUseCase] = useState<UseCase | null>(null);
  const [values, setValues] = useState<FormValues>(emptyValues);

  function chooseUseCase(next: UseCase) { setUseCase(next); setValues(emptyValues); setStep("input"); }
  function update(field: keyof FormValues, value: string) { setValues((current) => ({ ...current, [field]: value })); }
  function generate(event: FormEvent<HTMLFormElement>) { event.preventDefault(); if (useCase) setStep("brief"); }
  function home() { setStep("select"); setUseCase(null); }

  return <main className="demo-flow-shell">
    <header className="demo-flow-header"><Link className="demo-flow-brand" href="/" aria-label="Back to Horizon"><span className="demo-flow-mark">H</span><span>Horizon</span></Link></header>
    {step === "select" ? <UseCaseSelection onSelect={chooseUseCase} /> : null}
    {step === "input" && useCase ? <InputStep useCase={useCase} values={values} onChange={update} onBack={home} onSubmit={generate} /> : null}
    {step === "brief" && useCase ? <BriefStep useCase={useCase} values={values} onBack={() => setStep("input")} onHome={home} /> : null}
  </main>;
}

function UseCaseSelection({ onSelect }: { onSelect: (useCase: UseCase) => void }) {
  return <section className="demo-flow-selection" aria-labelledby="demo-flow-title"><h1 id="demo-flow-title">What do you want to research?</h1><div className="demo-use-case-grid">{useCases.map((item, index) => <button className="demo-use-case" type="button" onClick={() => onSelect(item.id)} key={item.id}><span className="demo-use-case-number">0{index + 1}</span><span className="demo-use-case-title">{labels[item.id]}</span><span className="demo-use-case-description">{item.description}</span><span className="demo-use-case-arrow">↗</span></button>)}</div></section>;
}

function InputStep({ useCase, values, onChange, onBack, onSubmit }: { useCase: UseCase; values: FormValues; onChange: (field: keyof FormValues, value: string) => void; onBack: () => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  return <section className="demo-flow-step" aria-labelledby="input-title"><button className="demo-flow-back" type="button" onClick={onBack}>← Choose another use case</button><div className="demo-flow-step-heading"><p className="demo-flow-overline">Step 2 / Define your scope</p><h1 id="input-title">{labels[useCase]}</h1></div><form className="demo-input-form" onSubmit={onSubmit}><FormFields useCase={useCase} values={values} onChange={onChange} /><div className="demo-form-actions"><button className="demo-generate-button" type="submit">Generate Brief <span>↗</span></button></div></form></section>;
}

function FormFields({ useCase, values, onChange }: { useCase: UseCase; values: FormValues; onChange: (field: keyof FormValues, value: string) => void }) {
  if (useCase === "industry") return <><Field label="Industry / market" value={values.industry} onChange={(v) => onChange("industry", v)} required placeholder="e.g. Wearable health technology" /><Field label="Geography" value={values.geography} onChange={(v) => onChange("geography", v)} placeholder="Global" /></>;
  if (useCase === "product") return <><Field label="Company" value={values.company} onChange={(v) => onChange("company", v)} required placeholder="e.g. Oura" /><Field label="Product" value={values.product} onChange={(v) => onChange("product", v)} required placeholder="e.g. Oura Ring" /></>;
  if (useCase === "company") return <><Field label="Company" value={values.company} onChange={(v) => onChange("company", v)} required placeholder="e.g. Oura, Notion, Nike" /><Field label="Industry / context" value={values.industry} onChange={(v) => onChange("industry", v)} placeholder="e.g. Consumer health technology" /></>;
  if (useCase === "comparison") return <><Field label="Feature / capability" value={values.feature} onChange={(v) => onChange("feature", v)} required placeholder="e.g. Foldable phone displays" /><Field label="Companies" value={values.companies} onChange={(v) => onChange("companies", v)} placeholder="Samsung, Google, OnePlus" /></>;
  if (useCase === "opportunity") return <><Field label="Company or product" value={values.company} onChange={(v) => onChange("company", v)} required placeholder="e.g. Oura, Nike, or a new product idea" /><Field label="Market or customer" value={values.industry} onChange={(v) => onChange("industry", v)} placeholder="e.g. Sleep health, college students" /><Field label="Competitors" value={values.competitors} onChange={(v) => onChange("competitors", v)} placeholder="Optional: RingConn, Fitbit" /></>;
  return <><Field label="Company" value={values.company} onChange={(v) => onChange("company", v)} required placeholder="e.g. Notion" /><Field label="Product" value={values.product} onChange={(v) => onChange("product", v)} placeholder="e.g. Notion workspace" /><Field label="Competitors" value={values.competitors} onChange={(v) => onChange("competitors", v)} placeholder="Coda, Confluence" /></>;
}
function Field({ label, value, onChange, required, placeholder }: { label: string; value: string; onChange: (value: string) => void; required?: boolean; placeholder: string }) { return <label className="demo-field"><span>{label} {required ? <b>Required</b> : <em>Optional</em>}</span><input required={required} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} /></label>; }

function BriefStep({ useCase, values, onBack, onHome }: { useCase: UseCase; values: FormValues; onBack: () => void; onHome: () => void }) {
  const [state, setState] = useState<"loading" | "success" | "error">("loading");
  const [output, setOutput] = useState<React.ReactNode>(null);
  useEffect(() => {
    const cacheKey = "horizon-last-brief-" + useCase + "-" + JSON.stringify(values);
    let previousResult: LiveResult | null = null;
    try {
      const cached = window.localStorage.getItem(cacheKey);
      previousResult = cached ? JSON.parse(cached) as LiveResult : null;
    } catch {
      previousResult = null;
    }
    void fetch("/api/research", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ useCase, ...values }) })
      .then(async (response) => { const payload = await response.json(); if (!response.ok) throw new Error(payload.error ?? "Research could not be completed."); return payload; })
      .then((payload) => {
        try { window.localStorage.setItem(cacheKey, JSON.stringify(payload)); } catch { /* Storage is optional. */ }
        setOutput(<LiveBrief result={payload} />);
        setState("success");
      })
      .catch((error) => {
        const message = error instanceof Error ? error.message : "Research could not be completed.";
        setOutput(previousResult
          ? <><p className="demo-brief-error">New synthesis failed: {message} Showing the last successful brief for this input.</p><LiveBrief result={previousResult} /></>
          : <p className="demo-brief-error">{message}</p>);
        setState("error");
      });
  }, [useCase, values]);
  return <section className="demo-flow-brief-step" aria-labelledby="brief-title"><div className="demo-brief-navigation"><button className="demo-flow-back" type="button" onClick={onBack}>← Back to inputs</button><button className="demo-flow-home" type="button" onClick={onHome}>Explore another use case</button></div><article className="demo-brief-document"><header className="demo-brief-title"><p className="demo-flow-overline">{labels[useCase]} / Research brief</p><h1 id="brief-title">{getLiveTitle(useCase, values)}</h1>{state === "loading" ? <p className="demo-brief-meta">Searching public sources and synthesizing with local AI…</p> : state === "error" ? <p className="demo-brief-meta">Previous brief preserved · New synthesis failed</p> : null}</header>{output}</article></section>;
}

type LiveResult = {
  structuredBrief?: {
    executiveSummary: string;
    sections: Array<{
      title: string;
      paragraphs: string[];
      bullets: Array<{ text: string; sourceIds: string[] }>;
      subsections: Array<{ title: string; paragraphs: string[]; bullets: Array<{ text: string; sourceIds: string[] }> }>;
      table?: { columns: string[]; rows: string[][] };
    }>;
    limitations: string[];
  };
  sourceEvidence?: Array<{ id: string; title: string; url: string; publisher?: string; quality?: string }>;
};

function LiveBrief({ result }: { result: LiveResult }) {
  const sources = result.sourceEvidence ?? [];
  const brief = result.structuredBrief;
  if (!brief) return <p className="demo-brief-error">The AI did not return a structured brief. Retry the research.</p>;
  return <>
    <BriefSection title="Executive summary"><p><strong>{brief.executiveSummary}</strong></p></BriefSection>
    {brief.sections.filter((section) => section.title !== "Executive summary").map((section) => (
      <BriefSection key={section.title} title={section.title}>
        {renderStructuredText(section.paragraphs, section.bullets, sources)}
        {section.subsections.map((subsection) => <div className="demo-brief-subsection" key={subsection.title}><h3>{subsection.title}</h3>{renderStructuredText(subsection.paragraphs, subsection.bullets, sources)}</div>)}
        {section.table ? <div className="demo-brief-table-wrap"><table><thead><tr>{section.table.columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{section.table.rows.map((row, index) => <tr key={index}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody></table></div> : null}
      </BriefSection>
    ))}
    <BriefSection title="Research limitations"><ul>{brief.limitations.map((limitation) => <li key={limitation}>{limitation}</li>)}</ul></BriefSection>
    <Sources items={sources.map((source) => ({ title: source.title, publisher: source.publisher ?? "Public source", quality: source.quality, url: source.url }))} />
  </>;
}

function renderStructuredText(paragraphs: string[], bullets: Array<{ text: string; sourceIds: string[] }>, sources: Array<{ id: string; url: string }>) {
  if (paragraphs.length > 0) {
    const citationIds = Array.from(new Set(bullets.flatMap((bullet) => bullet.sourceIds)));
    const blocks = paragraphs.flatMap((paragraph) => parseMarkdownTable(paragraph));
    const lastTextBlock = blocks.map((block, index) => block.type === "text" ? index : -1).filter((index) => index >= 0).pop();
    return <>{blocks.map((block, index) => block.type === "table"
      ? <div className="demo-brief-table-wrap" key={`table-${index}`}><table><thead><tr>{block.columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{block.rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody></table></div>
      : <p key={`paragraph-${index}`}>{block.text}{index === lastTextBlock && citationIds.length > 0 ? <> {renderCitations(citationIds, sources)}</> : null}</p>)}</>;
  }
  return bullets.length > 0 ? <ul>{bullets.map((bullet) => <li key={bullet.text}>{bullet.text} {renderCitations(bullet.sourceIds, sources)}</li>)}</ul> : null;
}

function parseMarkdownTable(value: string): Array<{ type: "text"; text: string } | { type: "table"; columns: string[]; rows: string[][] }> {
  const lines = value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const separatorIndex = lines.findIndex((line, index) => index > 0 && /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(line));
  if (separatorIndex < 1) return [{ type: "text", text: value }];
  const header = splitTableRow(lines[separatorIndex - 1]);
  const rows = lines.slice(separatorIndex + 1).filter((line) => line.includes("|")).map(splitTableRow);
  if (header.length < 2 || rows.length === 0) return [{ type: "text", text: value }];
  return [{ type: "table", columns: header, rows }];
}

function splitTableRow(line: string) {
  return line.replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim());
}

function renderCitations(sourceIds: string[], sources: Array<{ id: string; url: string }>) {
  return Array.from(new Set(sourceIds)).map((sourceId) => {
    const source = sources.find((item) => item.id === sourceId);
    return source ? <Citation key={sourceId} href={source.url} number={sources.indexOf(source) + 1} /> : null;
  });
}

function getLiveTitle(useCase: UseCase, values: FormValues) {
  if (useCase === "industry") return values.industry || "Industry brief";
  if (useCase === "product") return (values.company ? values.company + ": " : "") + (values.product || "Product brief");
  if (useCase === "company") return values.company || "Company brief";
  if (useCase === "comparison") return values.feature || "Feature comparison";
  if (useCase === "opportunity") return (values.company ? values.company + ": " : "") + "Opportunity brief";
  return (values.company ? values.company + ": " : "") + (values.product || "Competitive differentiation");
}

function Citation({ href, number }: { href: string; number: number }) { return <a className="demo-inline-citation" href={href} target="_blank" rel="noreferrer">[{number}]</a>; }
function Sources({ items }: { items: Source[] }) { return <section className="demo-brief-sources"><h2>Sources</h2><ol>{items.map((source, index) => <li key={source.url}><span>[{index + 1}]</span><a href={source.url} target="_blank" rel="noreferrer"><strong>{source.title}</strong><small>{source.publisher}{source.date ? ` · ${source.date}` : ""}{source.quality ? ` · ${source.quality}` : ""}</small></a></li>)}</ol></section>; }
function BriefSection({ title, children }: { title: string; children: React.ReactNode }) { return <section className="demo-brief-section"><h2>{title}</h2><div>{children}</div></section>; }

function BriefContent({ useCase }: { useCase: UseCase }) {
  const title = useCase === "industry" ? "Wearable health technology" : useCase === "product" ? "Oura: Oura Ring" : useCase === "comparison" ? "Foldable phone displays" : "Notion: Notion workspace";
  const sources = useCase === "industry" ? industrySources : useCase === "product" ? productSources : useCase === "comparison" ? comparisonSources : differentiationSources;
  return <article className="demo-brief-document"><header className="demo-brief-title"><p className="demo-flow-overline">{labels[useCase]} / Sample brief</p><h1 id="brief-title">{title}</h1><p className="demo-brief-meta">Curated research sample · Evidence links included</p></header>{useCase === "industry" ? <IndustryBrief /> : null}{useCase === "product" ? <ProductBrief /> : null}{useCase === "comparison" ? <ComparisonBrief /> : null}{useCase === "differentiation" ? <DifferentiationBrief /> : null}<Sources items={sources} /></article>;
}

function IndustryBrief() {
  return <>
    <BriefSection title="Market size and growth"><p>GlobalData estimates the broad wearable technology industry at $117.4 billion in 2024 and forecasts $232.2 billion by 2030, with hearables and smartwatches among the main growth drivers <Citation href={industrySources[0].url} number={1} />. A narrower Grand View Research estimate puts the IoT wearable-device market at $18.8 billion in 2024 and projects $37.3 billion by 2030 <Citation href={industrySources[1].url} number={2} />. The gap is mainly a scope issue: the first figure covers a broad wearable category, while the second isolates IoT-connected devices.</p></BriefSection>
    <BriefSection title="Key players"><p>Apple and Samsung compete through smartwatch ecosystems that connect hardware, phones, apps, and services; Samsung&apos;s Galaxy Watch7, for example, combines sleep, heart, fitness, and AI-generated wellness features <Citation href={industrySources[4].url} number={5} />. Garmin&apos;s range spans health and fitness trackers, GPS watches, and multisport products, with long battery life and sport-specific functions <Citation href={industrySources[6].url} number={7} />. Oura and WHOOP take a more specialized route: Oura centers sleep and readiness scores, while WHOOP expresses recovery as a daily percentage built from HRV, resting heart rate, sleep, and respiratory rate <Citation href={industrySources[7].url} number={8} />.</p></BriefSection>
    <BriefSection title="Customers and buyers"><p>Consumer use cases cluster around fitness tracking, sleep, recovery, and health monitoring. Deloitte&apos;s survey found that 39% of respondents owned a smartwatch in 2021, with fitness and weight management among common uses; it also distinguishes consumer-purchased smartwatches from medical-grade wearables prescribed by care professionals <Citation href={industrySources[8].url} number={9} />. That distinction matters because employers, insurers, and care providers evaluate engagement, consent, data handling, and evidence differently from a direct consumer buyer.</p></BriefSection>
    <BriefSection title="Industry dynamics and trends"><p>The market is shifting from isolated metrics toward interpretation: daily readiness scores, long-term trends, and health context are becoming product features. Apple&apos;s health portfolio spans activity, heart, sleep, mobility, and safety features <Citation href={industrySources[3].url} number={4} />, while Oura describes a model that combines sleep, activity, and body signals into guidance <Citation href={industrySources[5].url} number={6} />. This expands software and subscription value beyond the sensor itself.</p></BriefSection>
    <BriefSection title="Challenges"><p>Regulatory boundaries remain important because wellness claims and medical claims are treated differently; the FDA&apos;s 2026 guidance excludes products that claim diagnosis, treatment, or clinical equivalence from the low-risk wellness category <Citation href={industrySources[2].url} number={3} />. Other constraints include battery life, sensor accuracy across different bodies and activities, privacy expectations, and the difficulty of making recurring subscriptions feel valuable after the novelty of a new device fades.</p></BriefSection>
  </>;
}

function ProductBrief() {
  return <>
    <BriefSection title="Product overview"><p>Oura Ring is a screen-light wearable that uses overnight and daytime signals to produce Sleep, Readiness, and Activity scores. The app adds sleep stages, resting heart rate, HRV, temperature, blood-oxygen sensing, stress views, tags, trends, and automatic activity tracking; Oura says it can automatically track more than 40 live activities <Citation href={productSources[0].url} number={1} />. The commercial model combines paid hardware with Oura Membership: independent reviews of Ring 4 list a $5.99 monthly subscription, or $69.99 annually, for most of the analysis and guidance <Citation href={productSources[4].url} number={5} />.</p></BriefSection>
    <BriefSection title="Target customers and use cases"><p>The clearest customer is someone willing to wear a device overnight and interested in sleep quality, recovery, or lifestyle patterns rather than live workout controls. Oura&apos;s own examples focus on morning readiness, activity, stress, bedtime patterns, and tagging behaviors so users can compare them with later trends <Citation href={productSources[0].url} number={1} />. In practice, the use cases include monitoring sleep regularity, comparing recovery with training load, observing changes after travel or illness, and checking whether habits such as caffeine or late meals coincide with changes in personal data.</p></BriefSection>
    <BriefSection title="Customer feedback and pain points"><p>Independent reviews consistently praise the ring&apos;s discreet form factor, sleep insights, and readable presentation. Wareable described the insights as unusually strong but said the subscription and unchanged size or battery expectations narrowed the product&apos;s advantage over Samsung and RingConn <Citation href={productSources[3].url} number={4} />. TechRadar reported about six days of battery life in testing against Oura&apos;s advertised maximum of up to eight days and called the required $5.99 membership a value concern <Citation href={productSources[4].url} number={5} />. The recurring complaint is therefore not a missing sensor; it is the combined cost of hardware, recurring access, and battery performance over time.</p></BriefSection>
    <BriefSection title="Product evidence and limitations"><p>Readiness is personalized rather than based only on a population threshold: Oura says the app can take up to two weeks to learn average contributor values, then compares readings with recent and longer-term baselines <Citation href={productSources[1].url} number={2} />. Oura&apos;s sleep-staging support article reports 79% agreement with polysomnography and describes estimation from movement, temperature, heart rate, HRV, and respiratory rate <Citation href={productSources[2].url} number={3} />. Those figures describe a wellness product&apos;s measurement and interpretation approach, not equivalence to a clinical sleep study or a diagnosis.</p></BriefSection>
    <BriefSection title="Market positioning and alternatives"><p>Oura differentiates from Apple Watch and Garmin by minimizing screen interaction and prioritizing longitudinal recovery context. Apple Watch and Garmin offer broader wrist-based activity, notification, GPS, and live-training features; Ultrahuman and RingConn are closer smart-ring substitutes, with subscription-free positioning often used as a contrast to Oura&apos;s membership model. The relevant tradeoff is specialized sleep and recovery interpretation versus a wider feature set, different device formats, and different ongoing costs.</p></BriefSection>
  </>;
}

function ComparisonBrief() {
  return <>
    <BriefSection title="Brief feature overview"><p>Foldable phone displays combine a conventional outer phone screen with a larger inner screen that opens on a hinge. This comparison focuses on notebook-style foldables from Samsung, Google, and OnePlus, where the meaningful questions are screen size, durability, software behavior, multitasking, camera approach, and the cost of carrying more complex hardware.</p></BriefSection>
    <BriefSection title="Key players"><p>Samsung&apos;s Galaxy Z Fold line is the most established of the three ecosystems; Google&apos;s Pixel Pro Fold connects the format to Pixel photography and Google software; and OnePlus Open emphasizes a large-screen Android experience with Open Canvas multitasking. The product pages make those different emphases explicit, while the comparison table below separates hardware specifications from software positioning <Citation href={comparisonSources[0].url} number={1} /> <Citation href={comparisonSources[1].url} number={2} /> <Citation href={comparisonSources[2].url} number={3} />.</p></BriefSection>
    <BriefSection title="Side-by-side comparison"><table><thead><tr><th>Criteria</th><th>Samsung Galaxy Z Fold6</th><th>Google Pixel 10 Pro Fold</th><th>OnePlus Open</th></tr></thead><tbody><tr><td>Inner display</td><td>Large fold-out display; Samsung page emphasizes the Z Fold form factor and Galaxy ecosystem <Citation href={comparisonSources[0].url} number={1} /></td><td>8-inch inner display listed by Google Store <Citation href={comparisonSources[1].url} number={2} /></td><td>7.82-inch, 2K, 120Hz inner display listed by OnePlus <Citation href={comparisonSources[2].url} number={3} /></td></tr><tr><td>Software emphasis</td><td>Galaxy ecosystem, multitasking, and Samsung apps</td><td>Pixel camera, Google services, and floating-app multitasking features</td><td>Open Canvas and multi-window workflow</td></tr><tr><td>Durability signal</td><td>Foldable hardware with a visible crease and water-resistance positioning</td><td>Google lists the current Pro Fold as designed for more than 10 years of folding</td><td>OnePlus lists testing for more than 100 folds per day over 10 years</td></tr><tr><td>Primary tradeoff</td><td>Mature ecosystem, but heavier and more expensive than a conventional phone</td><td>Strong camera/software fit, but large and premium-priced</td><td>Large display and multitasking focus, with a smaller ecosystem footprint</td></tr><tr><td>Independent comparison</td><td colSpan={3}>The Guardian&apos;s comparison found the outer display important for phone-like tasks and described the OnePlus Open as having a relatively smooth, less visible crease at the time of review <Citation href={comparisonSources[3].url} number={4} />.</td></tr></tbody></table></BriefSection>
    <BriefSection title="Key differences and tradeoffs"><p>The products differ less in whether they fold than in what they optimize around the fold. Samsung brings ecosystem maturity, Google connects the format to camera and Pixel software, and OnePlus emphasizes screen area and multitasking. All three trade compactness against thickness, moving parts, repair complexity, and a higher purchase price than a conventional flagship.</p></BriefSection>
    <BriefSection title="Customer experience"><p>Foldables are most useful when the inner screen changes the workflow: reading, document review, split-screen work, and media benefit more than simple messaging or calls. Reviews also show why experience remains uneven: the outer screen affects everyday phone use, the crease remains visible to different degrees, and app support determines whether the larger display feels like a real advantage.</p></BriefSection>
    <BriefSection title="Category gaps"><p>Across the comparison, the unresolved gaps are consistent: app layouts do not always adapt cleanly, durability expectations are difficult to compare across controlled manufacturer tests, and repair consequences are higher than on slab phones. These are observable category constraints rather than evidence that one product is universally superior.</p></BriefSection>
  </>;
}

function DifferentiationBrief() {
  return <>
    <BriefSection title="Competitive context and positioning"><p>Notion, Coda, and Confluence overlap in collaborative documentation, project knowledge, and team workspaces, but they begin with different product models. Notion presents an adaptable workspace built from pages, databases, templates, and an expanding AI layer <Citation href={differentiationSources[0].url} number={1} />. Coda positions the document as an interactive app with tables, formulas, buttons, integrations, and workflow logic <Citation href={differentiationSources[1].url} number={2} />. Confluence emphasizes shared team context, structured documentation, and connection to Jira and the wider Atlassian environment <Citation href={differentiationSources[2].url} number={3} />.</p></BriefSection>
    <BriefSection title="Key differentiators"><p>Notion&apos;s focal distinction is the balance between a blank-page writing experience and structured databases: the same workspace can hold notes, project pages, wikis, and lightweight systems. Coda puts more logic inside the document, which makes a page behave more like an application than a static document. Confluence differentiates through spaces, permissions, page history, and Atlassian context, making the surrounding work system part of the product rather than an optional integration.</p></BriefSection>
    <BriefSection title="Strengths and weaknesses"><table><thead><tr><th>Product</th><th>Comparative strength</th><th>Comparative limitation or tradeoff</th></tr></thead><tbody><tr><td>Notion</td><td>Flexible pages, databases, templates, and a polished individual-to-team experience</td><td>Open-ended structure can create inconsistent conventions, search burden, and governance needs as teams grow</td></tr><tr><td>Coda</td><td>Interactive docs that combine tables, formulas, buttons, and workflows</td><td>More powerful logic can require more setup, maintenance, and internal documentation</td></tr><tr><td>Confluence</td><td>Structured knowledge spaces, permissions, version history, and Atlassian integrations</td><td>Its formal documentation model can feel heavier for lightweight personal or small-team work</td></tr></tbody></table></BriefSection>
    <BriefSection title="Customer perception"><p>Public comparison research based on verified user reviews separates the products along familiar lines: Notion appears stronger for flexible usability and smaller-team adoption, while Confluence is associated with structured documentation, permissions, and enterprise context <Citation href={differentiationSources[3].url} number={4} />. Coda&apos;s distinction is more workflow-oriented: its value is clearest when teams want tables and process logic embedded in a document. These are patterns in review populations, not universal judgments; perceptions change with team size, governance requirements, and existing integrations.</p></BriefSection>
    <BriefSection title="Areas to improve or differentiate"><p>The clearest competitive gaps concern scale, structure, and configuration effort. Notion users moving from personal organization to company-wide knowledge work encounter more need for permissions, search, lifecycle ownership, and repeatable conventions. Coda users trade flexibility for the work of designing and maintaining logic; Confluence users trade a more formal knowledge model for a less lightweight starting point. These gaps describe different burdens and capabilities without implying a single best choice.</p></BriefSection>
  </>;
}

