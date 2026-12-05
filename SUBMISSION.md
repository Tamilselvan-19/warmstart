# Submission pack

Everything needed to submit Warmstart to Proofr's founding full-stack internship assignment.

**Deadline:** Monday, 7 December 2026, 6:00 PM IST
**Form:** <https://tally.so/r/KplXXz>

## Links to fill in

| Tally field | What to paste |
|---|---|
| Link to your tool | `https://warmstart-uiwi.onrender.com` (live demo; GitHub repo below) |
| GitHub repository | `https://github.com/Tamilselvan-19/warmstart` |
| Methodology Doc | [https://docs.google.com/document/d/1YSU1jt5D-ECUqQY2AOi9AB7q1lmxdne5/edit](https://docs.google.com/document/d/1YSU1jt5D-ECUqQY2AOi9AB7q1lmxdne5/edit) |
| Database / email note | Link to [docs/DATABASE_AND_EMAILS.md](docs/DATABASE_AND_EMAILS.md) in the repo, or paste the short answer below |

Replace every `<...>` placeholder before submitting.

---

## Tally answers

### About you

Fill these from your own details. Do not guess.

- **Full name:** Tamil Selvan G
- **Email (the same one you applied with):** tamilunique19@gmail.com
- **Phone / WhatsApp number:** +91 70103 63727
- **College / university:** Saranathan College of Engineering, Tiruchirappalli
- **Year of study or graduation year:** 2026 (B.E. Computer Science and Engineering, AI/ML Honours, CGPA 8.75/10; 2022–2026)
- **LinkedIn profile URL:** https://linkedin.com/in/tamilselvan-g-53660a311
- **GitHub profile URL:** https://github.com/tamilselvan-19

### Link to your tool

Deployed on Render (Docker, free plan):

> Live demo: https://warmstart-uiwi.onrender.com — GitHub repo: https://github.com/Tamilselvan-19/warmstart — setup is in the README (`npm install`, `npm run dev`). The app runs with no API keys and seeds its own demo database on first boot. Note: the free Render instance spins down when idle, so the first load may take ~50 seconds.

### GitHub repository link

> https://github.com/Tamilselvan-19/warmstart

### Link to your methodology Doc

> https://docs.google.com/document/d/1YSU1jt5D-ECUqQY2AOi9AB7q1lmxdne5/edit

Make sure the Doc is set to **Anyone with the link → Viewer**. The nine required headings must be visible as headings, not lost in plain text.

### Your startup database: how many startups in India did you collect, how did you source them, and how did you decide they are ones you would want to work at?

> **32 startups and 58 founders**, with **64 unique public source links** (company about/team/press pages, founder interviews, funding coverage and Wikipedia). I picked India-connected, product-led companies where I could verify founder facts from public sources, spread across SaaS, consumer internet, fintech, B2B commerce, AI, health and climate. I excluded companies I could not source credibly, and left uncertain fields blank rather than guessing. Every startup has at least one source link; founder facts inherit the startup's source set unless a founder-specific source exists. The dataset skews growth-stage because those companies are better documented — there are no seed-stage companies. Education coverage is 38/58 and past-company coverage is 16/58; the app shows this coverage so the gaps are visible. I would want to work at these companies because they are product-led, have a clear India market, and have founders whose public thinking I can engage with specifically. The seed data is in `data/startups.json`; the longer note is in `docs/DATABASE_AND_EMAILS.md`.

### How would you find founder emails, and how would you check them? What would it cost per 1,000 founders?

> I find **routes**, not "verified" addresses. Three layers: (1) an MX lookup on the company domain via public DNS; (2) an on-request scan of the homepage, contact and about pages for generic company inboxes; (3) seven name-pattern hypotheses (`first.last`, `first`, `firstlast`, `f.last`, `first_last`, `first.l`, `last.first`) with confidence labels. I do not do SMTP probing, catch-all detection, LinkedIn scraping or bulk enumeration. MX validity is domain-level only; a pattern is a hypothesis. For a real campaign I would verify each candidate with a permission-aware verifier or a manual check, record provenance and the date, confirm a lawful basis, and send from a warmed domain with an opt-out and suppression list. **Cost per 1,000 founders:** pattern generation and MX are ₹0; paid verification is roughly $3–$15 per 1,000 plus any plan minimum (budget ₹1,000–₹4,000); sending infrastructure is ₹1,000–₹8,000 for the first month; hosting is ₹0–₹1,000/month. The dominant cost is 40–80 researcher hours to source and QA the records — ₹20,000–₹60,000 at ₹500–₹750/hour. That puts the fully loaded planning number at **₹40,000–₹50,000 per 1,000 founders (≈₹40–₹50 per founder)**, or ₹2,000–₹12,000 cash excluding labor. **Zero founder emails are stored in the database.**

### Which AI tools did you use, and how did you use them?

> **Runtime: none.** There is no external AI API, no API key and no model at inference. Matching, CV extraction, drafting and email-pattern generation are deterministic TypeScript. **Build-time:** I used **OpenCode** (an AI coding assistant) for scaffolding, refactoring, debugging and test generation, and web search to fact-check uncertain founder details. Every change was reviewed, typechecked and tested; the source of truth for founder facts is the public source links in the dataset, not the model. The deterministic runtime is deliberate: it cannot hallucinate a shared employer, it costs nothing per email, and it is reproducible. An optional local Ollama adapter for tone variation is discussed in the methodology but is not a dependency.

### What tech stack did you use?

> **Frontend:** React 18, Vite 5, TypeScript, Tailwind CSS, React Router, Lucide icons, self-hosted Instrument Serif + Inter. **Backend:** Express 4, TypeScript, Zod validation, `node:sqlite` (zero native database dependency, WAL mode), Multer + unpdf + mammoth for CV upload, Nodemailer only if SMTP is explicitly configured. **Tests:** Vitest (24 tests). **Deploy:** one Node process serves the built SPA and the API; Dockerfile included. No external database, no analytics SDK, no paid API. The only network calls are optional DNS MX lookups and a small public-page scan, both on explicit user action.

### Optional: how would you go beyond this product, what would you add, and how would you shape its direction as the founder?

> I would resist turning it into a spray-and-pray sending machine. The defensible product is **trustworthy context**, not volume. Next: (1) a living data pipeline with portfolio-page ingestion, entity resolution, field-level citations and freshness scoring; (2) reply-informed ranking that stays explainable and learns which overlaps actually lead to meetings; (3) a warm-intro graph based on consented connections; (4) job-aware matching against real open roles and founder hiring posts; (5) an optional local Ollama adapter that may rewrite grounded lines but cannot add facts; (6) read-only IMAP sync for replies and bounces, with no open-tracking pixels; (7) a team workspace with shared shortlists and role-aware auth; (8) a compliance layer with opt-out, suppression and retention rules. I would measure reply rate and meeting rate by match band, fact accuracy on a sampled audit, and complaint rate — not opens or emails sent. The direction is fewer, better emails with context the user can defend in the conversation that follows.

### Portfolio: links to products, projects or applications you have built

> https://portfoliotamilselvan.vercel.app/ (plus GitHub: https://github.com/tamilselvan-19)

### Approximately how many hours did you spend?

> 7 hrs

### A bit about you

These are personal; answer in your own voice. Nothing here should be invented.

- **What is a show you like (anime, series, movie, anything)?** Mankatha. I enjoy movies with interesting plots, clever twists, and strong characters.
- **Who is your favourite protagonist of any show, and why?** Vinayak Mahadev from Mankatha, played by Ajith Kumar. I like his character because he is intelligent, strategic, unpredictable, and always thinks several steps ahead. His confidence and attitude make the character memorable.
- **Your top three shows:** Mankatha; Sita Ramam; Captain Prabhakaran.
- **Anything else you want us to know?** `<your answer>`

### Confirmation

> I confirm I have read the assignment brief fully and this submission is my own work.

Tick the box only after checking the rest of this document.

---

## Before you submit

### 1. Run the checks

From the project root:

```bash
npm run typecheck
npm test
npm run build
```

Optionally smoke-test the production server:

```bash
npm start
# open http://localhost:4178
```

All three checks should pass. The test suite currently has 24 tests.

### 2. Confirm the demo is clean

The shipped demo should have:

- 1 profile: **Aarav Mehta**
- 32 startups, 58 founders
- 4 strong matches
- 3 sample outreach records: 1 draft, 1 test sent, 1 replied
- 2 saved founders
- 0 founder emails stored

If you have been experimenting, reset it:

```bash
npm run db:reset
```

Use `npm run db:reset -- --all` only if you also want to remove onboarding profiles and outbox artifacts.

### 3. Check the repository

- [ ] `README.md` opens on GitHub and the screenshot path works.
- [ ] `METHODOLOGY.md` is present with all nine exact headings.
- [ ] `docs/DATABASE_AND_EMAILS.md` is present.
- [ ] `data/startups.json`, `data/sample-cv.txt` and `data/email-report.json` are committed.
- [ ] `data/warmstart.db*`, `data/outbox/`, `.env`, `.env.local` and `node_modules/` are **not** committed.
- [ ] No API keys, tokens or personal phone numbers are in the repo.
- [ ] The GitHub repo is public (or accessible to Proofr).
- [ ] The README setup steps work from a clean clone.

Quick check:

```bash
git status
git ls-files | Select-String -Pattern "warmstart.db|outbox|\.env"
```

The second command should return nothing except `.env.example`.

### 4. Prepare the methodology Doc

1. Open Google Docs and create a new document titled **Warmstart — Methodology**.
2. Import [`docs/METHODOLOGY.html`](docs/METHODOLOGY.html) via **File → Open → Upload**, or import [`docs/Warmstart-Methodology.docx`](docs/Warmstart-Methodology.docx) via **File → Open → Upload**. The DOCX keeps the nine Heading-2 sections and four tables intact. Pasting `METHODOLOGY.md` as plain text also works if Markdown detection is enabled.
3. Check the nine required headings are formatted as Heading 2:
   - Approach
   - Data sourcing
   - Email-finding method
   - Matching and personalisation
   - Tools and AI used
   - Tech stack and architecture
   - Costs
   - Limitations and trade-offs
   - Beyond the product
4. Add the live/GitHub link and the database note near the top.
5. Share → **Anyone with the link → Viewer**.
6. Open the link in an incognito window to confirm it works.

### 5. Prepare the tool link

**Option A — GitHub only (acceptable):**

Use the repo URL. The README has `npm install` and `npm run dev`. The app seeds itself on first boot and needs no API keys.

**Option B — hosted demo:**

Deploy the included Dockerfile or the Node app to Render/Railway/Fly:

- Build: `npm ci && npm run build`
- Start: `npm start`
- Persistent disk: mount at `/data`
- Env: `DATA_DIR=/data`, `SEED_PATH=/app/data/startups.json`, `NODE_ENV=production`
- Port: `4178` or the platform's `PORT`

Open the live URL in an incognito window, click **Open the demo**, and run the walkthrough below before submitting.

### 6. Run the 2-minute demo

1. **Landing** — read the thesis, point at the safety rule, click **Open the demo**.
2. **Dashboard** — 4 strong matches, 3 outreach records, coverage strip, next actions.
3. **Discover** — filter by sector or stage; open **Sujeet Kumar (Udaan)** at 92.
4. **Founder profile** — show the six-drawer match breakdown, source links and **Find routes**. Explain MX vs. pattern hypotheses.
5. **Composer** — generate a draft, switch tone, show the evidence pointer and the personalisation checklist.
6. **Test send** — open the modal. The recipient is locked to `aarav.mehta@example.com`. Send, then download the `.eml` artifact. Say clearly: no founder was contacted.
7. **Outreach** — change a status, add a note, export CSV.
8. **Method** — show the in-app version of the methodology and the cost table.

Keep it under two minutes. The strongest moment is the test-send guard, because it is structural rather than a warning.

### 7. Tally checklist

- [ ] Every `<...>` placeholder in this file is replaced.
- [ ] The tool/GitHub links open in incognito.
- [ ] The methodology Doc link opens in incognito.
- [ ] The database answer names 32/58 and explains the sourcing.
- [ ] The email answer includes the cost per 1,000 and "no founder emails stored".
- [ ] The AI answer separates build-time AI from runtime determinism.
- [ ] The hours estimate is honest.
- [ ] Personal "About you" answers are complete.
- [ ] The confirmation checkbox is ticked.
- [ ] Submit before **Monday, 7 December 2026, 6:00 PM IST**.

### 8. After submitting

- Save a copy of the confirmation.
- Keep the repo public until the process ends.
- Do not send any real founder email from the demo. The guardrail is there for a reason.

---

## Screenshot plan

Final captures live in `docs/screenshots/`:

| File | Page | What it should show |
|---|---|---|
| `01-landing.png` | Landing | Headline, thesis, demo CTA |
| `02-dashboard.png` | Dashboard | Matches, pipeline, coverage |
| `03-discover.png` | Discover | Ranked founders and filters |
| `04-founder.png` | Founder profile | Match breakdown, sources, routes |
| `04b-email-routes.png` | Founder profile | MX result, pattern hypotheses, safety note |
| `05-composer.png` | Composer | Draft, evidence, checklist |
| `06-outreach.png` | Outreach | Pipeline table and status |
| `07-database.png` | Database | Curated records and coverage |
| `08-method.png` | Method | Cost table and limitations |
| `09-test-send.png` | Test-send modal | Hard-wired recipient and simulated mode |

The README embeds the dashboard, discover, founder, composer and test-send captures. Add more if useful, but keep the page fast.
