# RightScholar

**Scholarship & Government Scheme Eligibility Checker** — a production prototype that finds Karnataka and Central scholarships a student qualifies for, entirely on the student's own device.

> 100% on-device · zero external LLM APIs or paid keys · zero sensitive data sent to servers.

**Live demo:** <https://brundag22.github.io/RightScholar/> (deployed from `main` via GitHub Actions).

## What it does

- **Conversational intake** in English, ಕನ್ನಡ or Kanglish. A local parser turns `"1.2L"`, `"1,20,000"`, `"80k"` or `"1.5 ಲಕ್ಷ"` into exact rupees and recognises category, course, gender, rural/farmer/hosteller/minority/PwD flags.
- **Quick visual filter** that stays in sync with the exact same `UserProfile` state.
- **Explainable matching** across 23 curated real schemes. Eligibility is decided by a pure TypeScript boolean rules engine — never by a language model. Every result shows proof ("Why you qualify") or the single missing/verifiable criterion ("near miss"), so there are no false positives.
- **Deduplicated document checklist** grouped by issuing office, persisted in IndexedDB with `dexie`, printable as PDF.
- **On-device helpdesk** with a `Fuse.js` instant answer plus an optional multilingual MiniLM semantic re-rank inside a Web Worker (`@huggingface/transformers`, WebGPU with WASM fallback).
- **Bilingual UI** (English / ಕನ್ನಡ) with dark glassmorphic and high-contrast light themes.

## Architecture

```
src/
  ai/
    entityExtractor.ts   bilingual NLP → UserProfile (understanding only)
    helpdesk.ts          curated help articles + Fuse.js fuzzy search
    semanticWorker.ts    transformers.js MiniLM embeddings in a Web Worker
  data/schemes.ts        23 schemes, rule schemas, documents, bilingual copy
  db/persistence.ts      Dexie/IndexedDB state hooks
  engine/
    matcher.ts           THE deterministic eligibility engine + deadlines
    checklist.ts         document dedup & grouping
  components/            Navbar, Hero, ChatIntake, QuickFilter, Results,
                         SchemeCard/Modal, Checklist, Helpdesk, Footer
  i18n/translations.ts   all UI copy, en + kn
```

**Separation of concerns:** the NLP layer only fills fields. The rules engine is the sole authority on eligibility. A missing field evaluates to `unknown`, which is never treated as a pass.

## Local run

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest — deterministic rules engine suite
npm run build      # tsc --noEmit && vite build
npm run preview    # serve the production build
```

No `.env`, keys or backend are required. `.npmrc` skips `onnxruntime-node`'s CUDA binary download (the browser build only needs `onnxruntime-web`). The semantic model downloads once (from Hugging Face) only if the user opens the Helpdesk; if it cannot load, instant on-device search still works.

GitHub Pages deployment runs automatically on every push to `main` via `.github/workflows/deploy.yml`; it installs with `npm ci`, runs the tests, builds with the `/RightScholar/` base path and publishes `dist`.

## Freshness automation

`scripts/verify-freshness.mjs` probes every official `.gov.in` portal in the dataset. `.github/workflows/freshness.yml` runs it every Monday. Deadlines are also checked deterministically at runtime (`OPEN` / `CLOSING SOON` / `CLOSED`).

## Privacy

Profile data, saved schemes and document checkboxes live only in the browser's IndexedDB. There is no analytics, no telemetry, and no application backend.

## Disclaimer

This is an academic prototype. Scheme rules, benefit amounts and deadlines are curated approximations for demonstration; always confirm details on the linked official portal before applying.
