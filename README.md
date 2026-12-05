# Horizon

Horizon is a local Next.js prototype that uses AI to turn current web research into structured product, industry, company, feature-comparison, competitive-differentiation, and opportunity briefs.

The app searches public sources, sends the retrieved evidence to a local Ollama model for synthesis, and displays the result with organized sections, citations, and comparison tables.

## Run locally

Requirements:

- Node.js and npm
- Ollama

Install dependencies:

```bash
npm install
```

In a separate terminal, start Ollama and install the model:

```bash
ollama serve
ollama pull llama3.2:3b
```

Start Horizon:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

Select a research use case, enter a topic, and click **Generate briefing**.

## Important

No paid API key is required. AI synthesis runs locally through Ollama.

Keep `ollama serve` running while using Horizon. The default model is `llama3.2:3b`.

The app needs an internet connection to retrieve public research sources.

## Troubleshooting

If Horizon says Ollama cannot be reached:

```bash
ollama serve
```

If the model is missing:

```bash
ollama pull llama3.2:3b
```

Research results may be incomplete, so important claims should be checked against the linked sources.

## Useful commands

```bash
npm run dev
npm run build
npm run lint
npm test
```
