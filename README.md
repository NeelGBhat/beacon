# Horizon source snapshot

This folder is a runnable source snapshot of the Horizon Next.js prototype used for the Milestone 2 demonstration. It includes the application routes, components, research libraries, tests, configuration, and dependency lockfile. It intentionally excludes generated `.next` output, `node_modules`, local environment files, and secrets.

From this folder, run `npm install` and then `npm run dev`; open `/demo` for the stakeholder-facing static flow or `/` for the production research flow. The production flow requires server-side Tavily and Gemini environment variables; the `/demo` flow uses local curated content.
