# RightScholar 2.0

**Scholarship discovery & government eligibility platform** — a production-quality, bilingual (English/Kannada) React application for finding Karnataka and Central scholarships, checking eligibility with explainable rules, tracking applications and preparing documents.

> Live demo: <https://brundag22.github.io/RightScholar/>

> **Data notice:** all scholarship rules, amounts and deadlines in this repository are **curated sample data for demonstration**, not official government information. Every record includes an official `.gov.in` / `.nic.in` source URL and a last-verified date. Always confirm on the official portal before applying. The app never invents a government rule, amount or deadline.

## What's included

| Area | Features |
| --- | --- |
| Home | Premium hero, working scholarship search, live statistics, featured schemes, how-it-works, CTAs, full footer |
| Discover | Conversational intake (EN/KN/Kanglish), structured quick filters, deterministic matched/near-miss results |
| Directory | Full-text search, provider / state / category / education / income / status filters, sorting, bookmarks, 3-way comparison |
| Eligibility checker | 5 validated steps, progress indicator, editable answers, eligible / ineligible / insufficient-information results, match scores, exact reasons, unmet conditions, required documents |
| Dashboard | Personalised matches, saved schemes, upcoming deadlines, recently viewed, application progress, recommendations, support requests |
| Application tracker | Not Applied → Preparing Documents → Submitted → Under Verification → Approved / Rejected, notes, reference numbers, filters, sorting |
| Document assistant | Scheme-specific merged checklists grouped by issuing office, status management, real file attachment, instructions, print/PDF |
| Assistant | Grounded AI-assisted Q&A from curated records only, citations with last-verified dates and official links, explicit "information unavailable" responses, floating widget |
| Notifications | Deadline reminders derived from saved schemes and applications, custom reminders, read/dismiss management |
| Admin console | Role-gated overview analytics, scheme create/edit/archive/restore, source verification, deadline management, support queue, audit log |
| Platform | EN/KN throughout, light/dark themes, local-first privacy, optional Supabase auth + RLS-backed cloud sync, protected routes, loading/empty/error states, SEO metadata, responsive & accessible UI |

## Architecture

```
src/
  ai/
    conversation.ts        multi-turn conversational intake state
    entityExtractor.ts     bilingual EN/KN/Kanglish field understanding
    knowledgeBase.ts       deterministic follow-up answers
    helpdesk.ts            curated portal guides
    semanticWorker.ts      optional on-device MiniLM embeddings
    scholarBot.ts          grounded retrieval QA with citations (2.0)
  components/
    Home.tsx  Discover.tsx  SchemeDirectory.tsx  Compare.tsx
    SchemeDetails.tsx  Eligibility.tsx  Dashboard.tsx
    Applications.tsx  Documents.tsx  Assistant.tsx
    Notifications.tsx  Login.tsx  Admin.tsx
    Hero.tsx  AiAdvisor.tsx  QuickFilter.tsx  ResultsDashboard.tsx
    SchemeCard.tsx  SchemeTile.tsx  Helpdesk.tsx
    Navbar.tsx  Footer.tsx  Checklist.tsx  Sidebar.tsx  ui.tsx
  context/AppContext.tsx   single application state hub (local-first + cloud sync)
  data/
    schemes.ts             48 curated schemes, documents, bilingual copy
    helpers.ts             jurisdiction / category / income / education derivation
  db/
    persistence.ts         Dexie/IndexedDB v2 tables + snapshot helpers
    cloud.ts               optional Supabase client (anon key only)
  engine/
    matcher.ts             THE deterministic rules engine (unchanged semantics)
    eligibility.ts         3-way classification wrapper (2.0)
    checklist.ts           document dedup + grouping
  i18n/
    translations.ts        legacy view strings
    ui.ts                  2.0 UI strings + t(lang, key) fallback helper
  types/schema.ts          canonical domain + 2.0 persistence types
supabase/schema.sql        tables, RLS policies, storage policy, admin promotion
```

**Separation of concerns (preserved from 1.0):** the NLP layer only fills fields. `src/engine/matcher.ts` is the sole authority on eligibility. A missing field evaluates to `unknown`, which is never a pass; `src/engine/eligibility.ts` surfaces it as *Insufficient information* rather than a false positive.

## Technology

React 18 · TypeScript 5 (strict) · Vite 5 · Tailwind CSS 3 · React Router 6 (HashRouter for GitHub Pages) · Framer Motion · Lucide React · Fuse.js · Dexie/IndexedDB · Transformers.js (optional on-device embeddings) · Vitest · Supabase (optional) · GitHub Pages Actions.

## Local run

```bash
npm install
cp .env.example .env          # optional; leave values empty for local demo
npm run dev                    # http://localhost:5173
npm test                       # Vitest rules + classification + metadata tests
npm run build                  # tsc --noEmit && vite build
npm run build -- --mode pages  # /RightScholar/ base path for GitHub Pages
npm run freshness              # probe official portal URLs (no data mutation)
```

Node 20+ recommended. `.npmrc` skips `onnxruntime-node`'s CUDA binary download because the browser build uses `onnxruntime-web` only.

## Environment variables

| Variable | Required? | Purpose |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | No | Supabase project URL. Without it the app runs in full local demo mode. |
| `VITE_SUPABASE_ANON_KEY` | No | Publishable anon key. **Never** use a `service_role` key in the frontend; RLS is the security boundary. |
| `VITE_SUPABASE_STORAGE_BUCKET` | No | Private bucket for attachments (default `scholarship-documents`). |

Both Supabase variables must be set together to enable cloud mode. All `VITE_` variables are embedded in the public bundle by design — only publishable values belong there.

## Database setup (optional cloud mode)

1. Create a Supabase project.
2. Run [`supabase/schema.sql`](supabase/schema.sql) in the SQL editor. It creates `profiles`, `user_data`, `schemes`, `support_tickets`, `audit_log`, enables RLS on all of them, adds a private storage bucket with owner-only path policies, and auto-creates a student profile on sign-up.
3. Enable email/password sign-in in **Authentication → Providers**.
4. Copy the project URL and anon key into `.env` (or GitHub Actions secrets for deployments).
5. After your administrator signs up once, promote them (SQL editor):

   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'admin@example.com');
   ```

6. Student snapshots are written to `user_data` under the signed-in user's UID. Scheme overrides, tickets and audit rows follow the RLS policies. Document files go to the private storage bucket under `<user-id>/…`; only file metadata is synced into `user_data`.

**Without Supabase**, everything still works locally: the demo sign-in buttons use clearly labelled sample accounts, data lives in IndexedDB, and admin mode is explicitly marked as demo.

## Deployment

Every push to `main` runs `.github/workflows/deploy.yml`: `npm ci`, tests, Pages-mode build, base-path verification, then `actions/deploy-pages`. For cloud mode add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as repository secrets and pass them as build env vars (the anon key is publishable; RLS still applies). `.github/workflows/freshness.yml` probes official portals weekly and uploads a report; it never changes source data.

## Privacy & safety

- Local demo mode sends no student data to any server. AI answers are computed from the bundled records.
- Cloud mode stores only the fields needed for sync; attachments are private and owner-scoped by storage RLS.
- No private student information or secret keys are present in frontend code.
- Unverifiable questions produce an explicit "not available" response with a link to check the official portal.
- Archived/admin-added schemes are visibly labelled as sample records until explicitly verified against an official source.

## Disclaimer

Academic prototype. Rules, benefit amounts and deadlines are curated approximations for demonstration; always confirm details on the linked official portal before applying. Not affiliated with any government department.
