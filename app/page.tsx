import Link from "next/link";
import { DueSchedulesNotice } from "@/components/research/DueSchedulesNotice";
import { MethodDiagram } from "@/components/research/MethodDiagram";
import { Icon } from "@/components/shared/Icon";
import { getSampleBrief } from "@/lib/samples";
import { RESEARCH_LIST } from "@/lib/research/types";

export default function HomePage() {
  // The diagram draws on a real sample brief: its scope fields and the publishers it cites.
  const sample = getSampleBrief("industry");
  const scope = [
    { label: "Market", value: sample.scope.market ?? "" },
    { label: "Geography", value: sample.scope.geography ?? "" },
  ];
  const publishers = sample.sources.slice(0, 4).map((source) => source.publisher);
  return (
    <div className="page home">
      <section className="home-hero" aria-labelledby="home-title">
        <h1 id="home-title" className="display">What do you want to research?</h1>
        <p className="lede">
          Pick a brief. Horizon searches public sources, writes a structured brief and links every finding to its evidence.
        </p>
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
        <div className="method-head">
          <h2 id="method-title" className="title-2">How a brief is made</h2>
          <p>
            Every live brief takes the same path in about 10 to 25 seconds. Nothing reaches the page unless it traces back to a source Horizon retrieved.
          </p>
        </div>
        <MethodDiagram scope={scope} sources={publishers} totalSources={sample.sources.length} />
      </section>
    </div>
  );
}
