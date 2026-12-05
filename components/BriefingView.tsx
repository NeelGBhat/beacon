import type {
  BriefingFinding,
  BriefingResult,
  BriefingState,
  RetrievalStats,
  SourceReference,
  SynthesizedBriefing,
} from "@/lib/briefing-result";

type BriefingViewProps = {
  state: BriefingState;
  onEdit: () => void;
  onRetry?: () => void;
};

export function BriefingView({ state, onEdit, onRetry }: BriefingViewProps) {
  if (state.status === "success") {
    return <SuccessBriefing result={state.result} onEdit={onEdit} />;
  }

  const message = getStateMessage(state);

  return (
    <section className="briefing-reserved" aria-labelledby="briefing-title">
      <div className="reserved-header">
        <p className="eyebrow">Your briefing</p>
      </div>
      <div className={`empty-state briefing-state-${state.status}`}>
        <div>
          <h3 id="briefing-title">{message.title}</h3>
          <p>{message.description}</p>
          {state.status === "error" && onRetry ? (
            <button className="edit-button state-action" type="button" onClick={onRetry}>
              Retry research
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function getStateMessage(state: Exclude<BriefingState, { status: "success" }>) {
  switch (state.status) {
    case "loading":
      return {
        title: "Preparing your briefing.",
        description: "Retrieved evidence will appear here when the research pipeline is connected.",
      };
    case "empty":
      return {
        title: "No relevant sources found.",
        description: "Try adjusting the scope or adding more context before running another briefing.",
      };
    case "error":
      return {
        title: "The briefing could not be prepared.",
        description: state.message,
      };
    case "idle":
      return {
        title: "Your briefing will appear here.",
        description:
          "Enter a product, company, or industry above to explore relevant news, customer discussions, and emerging themes. Each finding will include links to its original sources.",
      };
  }
}

function SuccessBriefing({
  result,
  onEdit,
}: {
  result: BriefingResult;
  onEdit: () => void;
}) {
  const title = getRequestTitle(result);

  return (
    <section className="results-shell" aria-labelledby="results-title">
      <div className="results-toolbar">
        <div>
          <p className="eyebrow">{result.briefing ? "Briefing" : "Temporary retrieval"}</p>
          <h1 className="results-title" id="results-title">{title}</h1>
        </div>
        <button className="edit-button" type="button" onClick={onEdit}>
          New research
        </button>
      </div>

      {result.briefing ? (
        <>
          {result.briefing.overview?.summary ? (
            <section className="results-section briefing-overview">
              <div className="results-content">
                <p className="eyebrow">Briefing summary</p>
                <p className="finding-statement">{result.briefing.overview.summary}</p>
              </div>
            </section>
          ) : null}
          <PrimaryBriefing briefing={result.briefing} sources={result.sourceEvidence} />
          {result.analysisLimitations?.map((limitation) => (
            <p className="results-note" key={limitation}>{limitation}</p>
          ))}
        </>
      ) : (
        <TemporaryRetrievalIntro
          retrieval={result.retrieval}
          status={result.analysisStatus}
          limitations={result.analysisLimitations}
        />
      )}

      <SourceLibrary sources={result.sourceEvidence} />
      {result.retrieval ? <RetrievalDetails retrieval={result.retrieval} /> : null}
    </section>
  );
}

function PrimaryBriefing({
  briefing,
  sources,
}: {
  briefing: SynthesizedBriefing;
  sources: SourceReference[];
}) {
  const themes = briefing.recurringThemes?.findings.filter((finding) => finding.evidence.length > 0) ?? [];
  if (themes.length === 0) return null;

  const sourceById = new Map(sources.map((source) => [source.id, source]));
  return (
    <div className="results-sections primary-briefing">
      {themes.map((finding) => (
        <EditorialTheme key={finding.id} finding={finding} sourceById={sourceById} />
      ))}
    </div>
  );
}

function TemporaryRetrievalIntro({
  retrieval,
  status,
  limitations,
}: {
  retrieval?: RetrievalStats;
  status?: BriefingResult["analysisStatus"];
  limitations?: string[];
}) {
  const title = status === "noThemes"
    ? "No supported themes were found."
    : status === "noObservations"
      ? "No validated observations were found."
      : "AI synthesis is not connected yet.";
  const description = status === "noThemes"
    ? "The retrieved evidence did not support a defensible theme. Review the source library or try a broader research scope."
    : status === "noObservations"
      ? "The retrieved sources did not produce evidence that could be validated for this request."
      : "This temporary view shows the source evidence collected for this scope. A future analysis step will organize supported observations into a concise briefing without replacing the original sources.";

  return (
    <div className="temporary-retrieval-intro">
      <p className="eyebrow">Retrieval only</p>
      <h2>{title}</h2>
      <p>{description}</p>
      {limitations?.map((limitation) => (
        <p className="results-note" key={limitation}>{limitation}</p>
      ))}
      {retrieval ? (
        <p className="results-note">
          {retrieval.displayedCount} source{retrieval.displayedCount === 1 ? "" : "s"} retained for review.
          {retrieval.limitedEvidence ? " Some evidence is limited to provider snippets." : ""}
        </p>
      ) : null}
    </div>
  );
}

function EditorialTheme({
  finding,
  sourceById,
}: {
  finding: BriefingFinding;
  sourceById: Map<string, SourceReference>;
}) {
  const { title, summary } = splitThemeStatement(finding.statement);
  const evidence = uniqueEvidence(finding.evidence);

  return (
    <section className="results-section">
      <div className="results-content editorial-theme">
        <h2>{title}</h2>
        <p className="finding-statement">{summary}</p>
        <div className="finding-evidence" aria-label="Supporting sources">
          {evidence.map((reference) => {
            const source = sourceById.get(reference.sourceId);
            return source ? (
              <a
                href={source.url}
                key={reference.sourceId}
                rel="noreferrer"
                target="_blank"
                title={source.title}
              >
                {getSourceLabel(source)}
              </a>
            ) : null;
          })}
        </div>
      </div>
    </section>
  );
}

function splitThemeStatement(statement: string): { title: string; summary: string } {
  const separator = statement.indexOf(": ");
  if (separator > 0) {
    return {
      title: statement.slice(0, separator).trim(),
      summary: statement.slice(separator + 2).trim(),
    };
  }
  return { title: "Finding", summary: statement.trim() };
}

function uniqueEvidence(evidence: BriefingFinding["evidence"]) {
  const seen = new Set<string>();
  return evidence.filter((reference) => {
    if (seen.has(reference.sourceId)) return false;
    seen.add(reference.sourceId);
    return true;
  });
}

function SourceLibrary({ sources }: { sources: SourceReference[] }) {
  return (
    <details className="source-library">
      <summary>
        <span>
          <strong>Explore all sources</strong>
        </span>
        <span className="source-library-count">{sources.length} available</span>
      </summary>
      <div className="source-evidence-list">
        {sources.length > 0 ? (
          sources.map((source) => <SourceEvidence source={source} key={source.id} />)
        ) : (
          <p className="results-empty">No source evidence is available for this request.</p>
        )}
      </div>
    </details>
  );
}

function SourceEvidence({ source }: { source: SourceReference }) {
  return (
    <article className="source-evidence">
      <div className="source-heading">
        <a href={source.url} rel="noreferrer" target="_blank">
          {source.title}
        </a>
      </div>
      <p className="source-metadata">
        {source.publisher ?? "Source"}
        {source.publishedAt ? ` · ${source.publishedAt}` : ""}
        {source.sourceType ? ` · ${formatSourceType(source.sourceType)}` : ""}
        {` · ${formatEvidenceCategory(source.evidenceCategory)}`}
        {` · ${source.contentKind === "retrieved" ? "Retrieved page content" : "Search snippet"}`}
      </p>
      <details className="source-excerpt-details">
        <summary>{source.excerpt ? "Show supporting excerpt" : "Limited evidence available"}</summary>
        {source.excerpt ? (
          <p className="source-excerpt">{source.excerpt}</p>
        ) : (
          <p className="source-excerpt source-excerpt-limited">
            The provider did not return enough readable content for a display excerpt.
          </p>
        )}
      </details>
    </article>
  );
}

function getSourceLabel(source: SourceReference): string {
  if (source.publisher) return source.publisher;
  try {
    return new URL(source.url).hostname.replace(/^www\./, "");
  } catch {
    return source.title;
  }
}

function RetrievalDetails({ retrieval }: { retrieval: RetrievalStats }) {
  return (
    <details className="retrieval-details">
      <summary>Retrieval details</summary>
      <p>
        {retrieval.retrievedCount} provider results became {retrieval.uniqueSourceCount} unique sources;
        {" "}{retrieval.excludedCount} were excluded and {retrieval.displayedCount} retained.
        {retrieval.failedQueryCount > 0 ? ` ${retrieval.failedQueryCount} queries failed.` : ""}
      </p>
      <p>
        {retrieval.queryCount} {retrieval.queryCount === 1 ? "query" : "queries"} executed.
        {retrieval.repeatedCoverageCount > 0 ? ` ${retrieval.repeatedCoverageCount} repeated coverage record(s) detected.` : ""}
        {retrieval.communityCount > 0 ? ` ${retrieval.communityCount} community source(s).` : ""}
        {retrieval.newsAnalysisCount > 0 ? ` ${retrieval.newsAnalysisCount} news or analysis source(s).` : ""}
      </p>
      {formatExclusionReasons(retrieval.exclusionReasons) ? (
        <p>{formatExclusionReasons(retrieval.exclusionReasons)}</p>
      ) : null}
    </details>
  );
}

function formatSourceType(sourceType: NonNullable<SourceReference["sourceType"]>) {
  return sourceType.charAt(0).toUpperCase() + sourceType.slice(1);
}

function formatEvidenceCategory(category: SourceReference["evidenceCategory"]) {
  return category.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase());
}

function formatExclusionReasons(reasons: RetrievalStats["exclusionReasons"]) {
  const labels = [
    ["outOfScope", "out-of-scope"],
    ["genericOrUtility", "generic or utility pages"],
    ["insufficientContent", "insufficient content"],
    ["lowRelevance", "low relevance"],
    ["duplicateUrl", "duplicate URLs"],
    ["repeatedCoverage", "repeated coverage"],
    ["malformed", "malformed results"],
    ["publisherDominance", "publisher-dominance limits"],
  ] as const;
  const summary = labels
    .map(([key, label]) => {
      const count = reasons[key];
      return count > 0 ? `${count} ${label}` : null;
    })
    .filter((item): item is string => Boolean(item));
  return summary.length ? `Exclusions: ${summary.join(", ")}.` : "";
}

function getRequestTitle(result: BriefingResult) {
  return result.request.mode === "product"
    ? result.request.product
    : result.request.industry;
}
