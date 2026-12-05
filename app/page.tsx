import Link from "next/link";
import { DueSchedulesNotice } from "@/components/research/DueSchedulesNotice";
import { RESEARCH_LIST } from "@/lib/research/types";

export default function HomePage() {
  return (
    <div className="page home">
      <header className="home-intro">
        <p className="eyebrow">Research workstation for product managers</p>
        <h1>What do you want to research?</h1>
        <p className="home-lede">
          Pick a brief. Horizon searches public sources, writes a structured brief and links every finding to its evidence.
        </p>
      </header>

      <DueSchedulesNotice />

      <ol className="type-grid" aria-label="Research types">
        {RESEARCH_LIST.map((item) => (
          <li key={item.type} className="type-card">
            <Link className="type-card-link" href={`/research/${item.type}`}>
              <span className="type-number" aria-hidden="true">{item.number}</span>
              <span className="type-title">{item.label}</span>
              <span className="type-description">{item.description}</span>
              <span className="type-arrow" aria-hidden="true">↗</span>
            </Link>
            <Link className="type-sample" href={`/sample/${item.type}`}>
              Read a sample<span className="visually-hidden"> {item.label.toLowerCase()}</span>
            </Link>
          </li>
        ))}
      </ol>

      <section className="home-method" aria-labelledby="method-title">
        <h2 id="method-title">How a brief is made</h2>
        <ol>
          <li><strong>Scope.</strong> You name the subject and any constraints.</li>
          <li><strong>Evidence.</strong> Horizon runs a bounded web search and keeps the returned sources.</li>
          <li><strong>Brief.</strong> A model writes the brief from that evidence only. Citations that point to sources Horizon did not retrieve are rejected.</li>
        </ol>
      </section>
    </div>
  );
}
