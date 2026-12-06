import Link from "next/link";
import { DueSchedulesNotice } from "@/components/research/DueSchedulesNotice";
import { Icon } from "@/components/shared/Icon";
import { getSampleBrief } from "@/lib/samples";
import { RESEARCH_LIST } from "@/lib/research/types";

export default function HomePage() {
  // A real finding from a sample brief: the product's own material, with its citation.
  const sample = getSampleBrief("industry");
  const finding = sample.keyFindings[1];
  const sourceNumber = sample.sources.findIndex((source) => source.id === finding.sourceIds[0]) + 1;
  const source = sample.sources[sourceNumber - 1];
  return (
    <div className="page home">
      <section className="home-hero" aria-labelledby="home-title">
        <h1 id="home-title" className="display">What do you want to research?</h1>
        <p className="lede">
          Pick a brief. Horizon searches public sources, writes a structured brief and links every finding to its evidence.
        </p>
        <div className="horizon-line is-resting" aria-hidden="true"><span /></div>
        <figure className="paper-fragment">
          <blockquote>
            {finding.text}
            <span className="cites"><span className="cite" aria-hidden="true">{sourceNumber}</span></span>
          </blockquote>
          <figcaption>
            <span>Source {sourceNumber}: {source.publisher}. From the sample industry brief.</span>
            <Link href="/sample/industry">Read it<Icon name="arrowRight" size={14} /></Link>
          </figcaption>
        </figure>
      </section>

      <DueSchedulesNotice />

      <ol className="group type-list" aria-label="Research types">
        {RESEARCH_LIST.map((item) => (
          <li key={item.type} className="type-row">
            <Link className="type-link" href={`/research/${item.type}`}>
              <span className="type-text">
                <span className="type-title">{item.label}</span>
                <span className="type-description">{item.description}</span>
              </span>
              <Icon name="chevronRight" className="type-chevron" />
            </Link>
            <Link className="type-sample" href={`/sample/${item.type}`}>
              Read sample<span className="visually-hidden"> {item.label.toLowerCase()}</span>
            </Link>
          </li>
        ))}
      </ol>

      <section className="method" aria-labelledby="method-title">
        <h2 id="method-title" className="title-2">How a brief is made</h2>
        <ol className="method-steps">
          <li>
            <h3>Scope</h3>
            <p>You name the subject and any constraints.</p>
          </li>
          <li>
            <h3>Evidence</h3>
            <p>Horizon runs a bounded web search and keeps the returned sources.</p>
          </li>
          <li>
            <h3>Brief</h3>
            <p>A model writes the brief from that evidence only. Citations to sources Horizon did not retrieve are rejected, and numbers are checked against the cited excerpts.</p>
          </li>
        </ol>
      </section>
    </div>
  );
}
