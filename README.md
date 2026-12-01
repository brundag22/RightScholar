# RightScholar

**Scholarship & Government Scheme Eligibility Checker** — an academic, civic-grade portal that finds Karnataka and Central scholarships a student qualifies for, entirely on the student's own device.

> Deterministic rules · explainable results · no external LLM APIs or keys · no sensitive data sent to servers.

**Live demo:** <https://brundag22.github.io/RightScholar/>

## Views

Routing uses `HashRouter` so every view has a clean, shareable URL and browser Back/Forward works on GitHub Pages.

| Route | View |
| --- | --- |
| `/` | Discover — AI Eligibility Advisor + Quick Filter, with matched results |
| `/schemes` | Searchable directory of 47 curated Karnataka, Central, AICTE and UGC schemes |
| `/schemes/:id` | Scheme details: portal banner, rules, documents, steps, renewal and context-aware Q&A |
| `/checklist` | Merged, deduplicated document tracker with print/PDF view |
| `/helpdesk` | Official portal guides with instant on-device semantic search |

A permanent right-side navigation sidebar is shown on desktop; on mobile it becomes a collapsible drawer. Light mode is the default; dark mode is a subtle toggle.

## Architecture

```
src/
  ai/
    conversation.ts      explicit multi-turn state (messages, profile, askedFields, stage)
    entityExtractor.ts   bilingual EN/KN/Kanglish field extraction (understanding only)
    knowledgeBase.ts     deterministic, context-aware follow-up answers
    helpdesk.ts          curated portal guides + Fuse.js fallback
    semanticWorker.ts    transformers.js MiniLM embeddings in a Web Worker
  data/schemes.ts        47 schemes with metadata, rules, documents, bilingual copy
  types/schema.ts        canonical schema (year, ministry, portal, renewal, rejections)
  db/persistence.ts      Dexie/IndexedDB state hooks
  engine/matcher.ts      THE deterministic eligibility engine + deadlines
  engine/checklist.ts    document dedup and grouping by issuing office
  components/            routed views, sidebar, advisor, directory, details, checklist
```

**Separation of concerns:** the NLP layer only fills fields. The rules engine is the sole authority on eligibility. A missing field evaluates to `unknown`, which is never treated as a pass.

## Local run

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest — 36 tests
npm run build      # tsc --noEmit && vite build
npm run build -- --mode pages   # build with /RightScholar/ base path
```

`.npmrc` skips `onnxruntime-node`'s CUDA binary download (the browser build only needs `onnxruntime-web`). The semantic model downloads once from Hugging Face only when the Helpdesk is used; instant on-device search works without it.

## Deployment

Every push to `main` runs `.github/workflows/deploy.yml`: `npm ci`, tests, Pages-mode build, base-path verification, then `actions/deploy-pages`. `.github/workflows/freshness.yml` probes official portals weekly.

## Disclaimer

Academic prototype. Rules, benefit amounts and deadlines are curated approximations for demonstration; always confirm details on the linked official portal before applying.
