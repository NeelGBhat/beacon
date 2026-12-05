import { NextResponse } from "next/server";

export const runtime = "nodejs";

type BriefRequest = { question?: unknown; sources?: unknown };

export async function POST(request: Request) {
  let body: BriefRequest;
  try {
    body = (await request.json()) as BriefRequest;
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const question = typeof body.question === "string" ? body.question.trim() : "";
  const sources = typeof body.sources === "string" ? body.sources.trim() : "";
  if (!question || !sources) {
    return NextResponse.json({ error: "Add a question and at least one source before generating." }, { status: 400 });
  }

  const prompt = [
    "You are Horizon, an evidence-first product research assistant.",
    "Answer the user's question using only the supplied source packet. Do not invent facts.",
    "Write a concise briefing with these headings:",
    "1. Bottom line",
    "2. Supported findings (3-5 bullets, each ending with [Source N])",
    "3. Uncertainty and gaps",
    "4. What to verify next",
    "If the sources do not support a claim, say so. Preserve disagreement instead of averaging it away.",
    "",
    "USER QUESTION:",
    question,
    "",
    "SOURCE PACKET:",
    sources,
  ].join("\n");

  try {
    const response = await fetch("http://127.0.0.1:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OLLAMA_MODEL ?? "llama3.2:3b",
        prompt,
        stream: false,
        options: { temperature: 0.1 },
      }),
      signal: AbortSignal.timeout(120_000),
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "Local AI returned HTTP " + response.status + ". Is Ollama running and is the model installed?" },
        { status: 502 },
      );
    }

    const payload = (await response.json()) as { response?: unknown };
    if (typeof payload.response !== "string" || !payload.response.trim()) {
      return NextResponse.json({ error: "Local AI returned an empty response." }, { status: 502 });
    }

    return NextResponse.json({
      model: process.env.OLLAMA_MODEL ?? "llama3.2:3b",
      question,
      output: payload.response,
      sourceCount: (sources.match(/\[Source \d+\]/g) ?? []).length,
    });
  } catch {
    return NextResponse.json(
      { error: "Horizon could not reach Ollama. Install a model and start Ollama, then try again." },
      { status: 503 },
    );
  }
}
