# Warmstart

**Cold emails, warm context.**

Warmstart is a working cold-emailing tool for founders. It turns a CV into structured facts, ranks a curated database of Indian startup founders by explainable overlap, drafts a grounded email, and tracks test sends and replies — without contacting a single founder.

Built for **Proofr's founding full-stack internship assignment**, in the spirit of Mapped but deliberately smaller, sourced and honest.

**Live demo:** https://warmstart-uiwi.onrender.com (Render free plan — the first load after idle may take ~50 seconds while the instance wakes up)

![Warmstart dashboard](docs/screenshots/02-dashboard.png)

| Ranked founders | Founder profile | Grounded draft |
|---|---|---|
| ![Discover](docs/screenshots/03-discover.png) | ![Founder profile](docs/screenshots/04-founder.png) | ![Composer](docs/screenshots/05-composer.png) |

The test-send guard is structural, not a warning banner:

![Safe test send](docs/screenshots/09-test-send.png)

## What it does

The full loop works end to end:

1. **Add a profile or CV.** Upload PDF/DOCX/TXT, paste text, or load the sample CV. Rule-based extraction pulls out schools, companies, skills, interests and contact details. Every fact stays visible and editable.
2. **Rank founder matches.** A transparent 100-point score compares canonical schools, past companies, craft, sectors, location and stage. Every result explains which signals fired.
3. **Open a founder profile.** See the match breakdown, evidence, public sources, startup context and email routes with confidence labels.
4. **Draft a personalised email.** The composer uses a deterministic template grounded in the profile and founder record. Warm / direct / curious tones, subject options, an alternate angle, autosave and a mechanical personalisation checklist.
5. **Test send safely.** The only possible recipient is the email on your own profile. With no SMTP configured, Warmstart writes a complete `.eml` file to `data/outbox` and logs a simulated event. The test-send API accepts no recipient parameter.
6. **Track outreach.** Log replies, meetings, bounces and notes by hand. Export the pipeline as CSV. No inbox sync, no fake open rates, no founder contacts.

## The demo workspace

The app ships with a reproducible demo:

- **Aarav Mehta**, a fictional product manager (IIT Delhi, ex-Flipkart, ex-Bain) looking for a founding product role.
- **32 startups · 58 founders**, all with public source links.
- **4 strong matches** against the demo profile.
- **3 sample outreach records**: 1 draft, 1 test send, 1 replied — enough to show tracking without pretending anything was delivered.

Click **Open the demo** on the landing page. No login, no API keys, no external services. The demo can be reset from **Settings → Reset demo data**.

## Run locally

Requirements: **Node.js 24+** (tested on Node 26.13.1) and npm.

```bash
git clone https://github.com/Tamilselvan-19/warmstart.git
cd warmstart
npm install
npm run dev
```

Open <http://localhost:5173>. The API runs on <http://127.0.0.1:4178>; Vite proxies `/api` to it.

The first boot creates `data/warmstart.db` from `data/startups.json` and seeds the demo profile. Nothing is downloaded and no key is required.

### Production build

```bash
npm run build
npm start
```

`npm start` serves the built frontend and the API from <http://localhost:4178>. Set `PORT` and `DATA_DIR` if you need to.

### Tests and checks

```bash
npm test            # 24 unit tests: matching, extraction, composition, email patterns
npm run typecheck   # strict TypeScript
npm run verify:emails   # real MX lookup for all 32 domains -> data/email-report.json
npm run db:reset        # restore the demo workspace
npm run db:reset -- --all  # also remove profiles created during onboarding
```

## Architecture

```
Browser
  Vite + React + TypeScript + Tailwind
        │  /api (fetch, cookie session)
        ▼
Express + TypeScript (server/)
  ├── routes.ts        API, validation, CSV, test-send guard, .eml writer
  ├── db.ts            node:sqlite schema, seeding, demo, CRUD
  ├── lib/match.ts     weighted, explainable ranking
  ├── lib/compose.ts   deterministic grounded drafts
  ├── lib/extract.ts   CV parsing (PDF, DOCX, text)
  ├── lib/emailFinder.ts  MX + public pages + labelled patterns
  └── data/startups.json  curated 32/58 dataset
```

- **Frontend:** React 18, Vite 5, TypeScript, Tailwind CSS, React Router, Lucide icons, self-hosted Instrument Serif + Inter. No component library, no external fonts at runtime.
- **Backend:** Express 4, Zod validation, Multer for CV upload, Nodemailer only if SMTP is explicitly configured, `node:sqlite` for zero native database dependencies.
- **Database:** one file, `data/warmstart.db`. The seed file is `data/startups.json`. The demo is recreated automatically if the database is missing.
- **Runtime AI:** none. Email generation is deterministic and every line carries evidence. There is no API key to leak and no per-email cost.
- **Sessions:** an HttpOnly cookie points at a profile row. No auth system is needed for a single-user demo; sessions are isolated per browser.

## Matching

Each dimension is normalised to 0–1 and then weighted:

| Signal | Weight | Rule |
|---|---:|---|
| Shared education | 25 | At least one canonical school in common |
| Shared company | 23 | At least one canonical past employer in common |
| Sector fit | 20 | Up to two overlapping sector families |
| Shared craft | 17 | Half credit per overlapping skill family, capped at 100% |
| Location | 8 | Same city full; same metro / remote partial |
| Stage | 7 | Exact stage full; adjacent stage partial |

Bands: **strong ≥ 78**, **good ≥ 62**, **fair ≥ 45**, otherwise **low**. Scores are not a learned ranker. They are a readable heuristic that a human can argue with. See [METHODOLOGY.md](METHODOLOGY.md) for the full rationale and limits.

## Email finding and the founder-email policy

No founder email is stored in the database. On a founder profile, **Find routes** performs three conservative checks:

1. **MX lookup** on the company domain. This proves the domain can receive mail, not that a person exists.
2. **A small public-page scan** (homepage, contact, about) for generic company inboxes. No crawling, no LinkedIn automation.
3. **Pattern generation** (`first.last`, `first`, `firstlast`, etc.) with confidence labels and syntax checks.

There is **no SMTP probing, catch-all detection, mailbox login, or bulk scraping**. Patterns are labelled as hypotheses. The full method, verification path, legal notes and cost per 1,000 founders are in [docs/DATABASE_AND_EMAILS.md](docs/DATABASE_AND_EMAILS.md) and [METHODOLOGY.md](METHODOLOGY.md).

## Safety guardrail

The test-send route is structurally incapable of contacting a founder:

- It has **no recipient parameter**. It always reads `profile.email`.
- If SMTP is not configured, it writes a real `.eml` artifact instead of sending and marks the event `test_simulated`.
- The UI repeats the rule in the sidebar, the composer, the test-send modal and the Method page.
- Founder addresses are never stored; company inboxes are optional and clearly labelled.

This is intentional. The assignment says not to email real founders, and a guardrail you can inspect is better than a warning banner you can ignore.

## Data

- **32 startups, 58 founders**, curated from public company pages, Wikipedia and press.
- **64 public source links**; every startup has at least one source, and founder facts roll up to the startup's source set.
- **32/32 domains have valid MX records** as of 5 Dec 2026 (`data/email-report.json`).
- **0 founder inboxes stored.**
- Coverage: 66% of founders have an education fact, 28% have a past-company fact. Missing facts are left blank rather than guessed.

The dataset skews growth-stage, well-documented companies because those are the ones with verifiable public facts. It is a demonstration slice, not a representative sample of the Indian startup ecosystem. See [docs/DATABASE_AND_EMAILS.md](docs/DATABASE_AND_EMAILS.md).

## API surface

All routes live under `/api`.

| Route | Purpose |
|---|---|
| `GET /bootstrap` | Profile, meta, stats, coverage, mail mode |
| `POST /profiles` · `PATCH /profile` | Onboarding and settings |
| `POST /profile/cv` · `GET /profile/cv/sample` | CV upload / sample parse |
| `GET /founders` · `GET /founders/:id` | Ranked list, filters, profile detail |
| `POST /founders/:id/save` | Shortlist toggle |
| `POST /drafts/generate` | Generate or regenerate a grounded draft |
| `GET/PATCH /emails/:id` | Read/update a draft |
| `POST /emails/:id/test-send` | Hard-wired test send to the profile owner |
| `GET /emails/:id/artifact` | Download the generated `.eml` |
| `PATCH /emails/:id/status` · `POST /emails/:id/note` | Manual tracking |
| `GET /outreach` · `GET /outreach/export.csv` | Pipeline and CSV export |
| `GET /report/emails` | MX report |
| `POST /demo/reset` | Restore the demo |

The full implementation is in [server/routes.ts](server/routes.ts). Zod validates every write; errors are returned as `{ "error": "..." }`.

## Project structure

```
warmstart/
├── data/                 curated dataset, sample CV, MX report, local SQLite (ignored)
├── docs/                 database/email note, screenshots
├── scripts/              reset-db, verify-emails
├── server/               Express API, SQLite, matching, composition, extraction
├── shared/               shared TypeScript contracts
├── src/                  React app
├── tests/                Vitest unit tests
├── METHODOLOGY.md        full method, costs, trade-offs
├── SUBMISSION.md         Tally answers and demo script
└── Dockerfile            single-container demo
```

## Environment

Copy `.env.example` to `.env.local` only if you need overrides. No API keys are used. SMTP is optional and off by default; if enabled, the only recipient is still the profile owner. The test-send guard does not weaken when SMTP is configured.

## Deployment

The app is one Node process and one SQLite file, so any small VM/container works.

**Render / Railway / Fly.io**

1. Build command: `npm ci && npm run build`
2. Start command: `npm start`
3. Add a persistent disk/volume mounted at `/data` if you want outreach state to survive restarts.
4. Set `DATA_DIR=/data`, `SEED_PATH=/app/data/startups.json`, and `NODE_ENV=production`.
5. Expose port `4178` (or set `PORT` to the platform's port).

**Docker**

```bash
docker build -t warmstart .
docker run --rm -p 4178:4178 -v warmstart-data:/data warmstart
```

Open <http://localhost:4178>. The first request seeds the demo. No secrets, database server or external API is required.

## Assignment deliverables

- [METHODOLOGY.md](METHODOLOGY.md) — all nine required headings, costs per 1,000 founders, trade-offs and beyond-product ideas. Paste into a Google Doc and submit that link.
- [docs/METHODOLOGY.html](docs/METHODOLOGY.html) — the same document with proper headings and tables, ready to import into Google Docs.
- [docs/DATABASE_AND_EMAILS.md](docs/DATABASE_AND_EMAILS.md) — short database and founder-email note.
- [SUBMISSION.md](SUBMISSION.md) — Tally field answers, demo walkthrough and pre-submission checklist.
- [docs/screenshots](docs/screenshots) — final UI captures.

## Limitations

- The database is deliberately small, growth-stage-heavy and a point-in-time snapshot. Facts drift.
- Matching is a transparent heuristic, not a model. It cannot judge taste, ambition or team quality.
- Drafts are deterministic and sometimes a little formal. They are a strong first draft, not a ghostwriter.
- Email patterns are unverified hypotheses. MX validity is domain-level only.
- There is no inbox sync; replies and meetings are logged manually.
- SQLite and a single Node process are right for a demo, not a multi-tenant production system.
- The app never contacts founders. That is a product boundary, not a missing feature.

## License

MIT. The curated data is a public-source snapshot; verify facts before using it in a real campaign.
