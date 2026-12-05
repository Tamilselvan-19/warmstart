# Warmstart — Methodology

**Cold emails, warm context.**

Warmstart is a working cold-emailing tool for the candidate side of the hiring conversation. It takes a CV or a short profile, turns it into structured facts, ranks a curated database of Indian startup founders by explainable overlap, drafts a grounded email, and tracks what happened next.

It was built for Proofr's founding full-stack internship assignment, in the spirit of Mapped. The important difference is scope: instead of pretending to have a people graph, Warmstart ships a small, sourced dataset and is explicit about every gap.

The whole loop works end to end: **profile → facts → ranked matches → founder profile → draft → safe test send → outreach tracking.**

---

## Approach

The product starts from one observation: a cold email is only as good as the context behind it. Most tools optimise the writing. Warmstart optimises the reason to write.

That led to five product principles:

1. **Context before copy.** The user should see why a founder is a fit before they see a draft. Every match exposes its inputs, and every paragraph in a draft points back to evidence.
2. **Explainable over impressive.** A transparent 100-point heuristic that a human can argue with is more useful here than a learned ranker nobody can inspect.
3. **Safe by default.** The assignment says not to email real founders. Warmstart makes that a structural constraint, not a warning banner: the test-send API has no recipient parameter and can only send to the email on the user's own profile.
4. **Frugal by design.** No API keys, no paid data provider, no external AI at runtime. The only network calls are optional DNS lookups and a small public-page scan.
5. **Honest about the edges.** The dataset is small and skewed. Coverage is shown in the UI. Email patterns are labelled as hypotheses. Missing facts are left blank rather than invented.

### The flow

1. **Add a profile.** Upload a PDF/DOCX/TXT CV, paste CV text, or load the sample CV. Rule-based extraction pulls out name, email, links, education, companies, skills, interests and locations. The user reviews and edits every fact.
2. **Answer a few questions.** What are you looking for? Which sectors, locations and stages? What is your superpower and dealbreaker? What tone do you want? These answers become matching signals and email inputs.
3. **Rank founders.** A weighted score compares canonical schools, past companies, craft, sectors, location and stage. Each result shows the score, the band and the specific signals that fired.
4. **Open a founder profile.** See the founder's public facts, the startup context, the match breakdown, source links and conservative email routes.
5. **Draft and edit.** The composer generates a deterministic, evidence-grounded email. Warm, direct and curious tones change structure, not facts. The user can edit freely, regenerate a variation, or pick a different subject.
6. **Test send safely.** With no SMTP configured, Warmstart writes a complete `.eml` file to `data/outbox` and logs `test_simulated`. With SMTP configured, the only possible recipient is the user's own profile email.
7. **Track outreach.** Log contacted, replied, meeting, bounced or closed, add notes, and export the pipeline as CSV. No inbox sync and no invented open rates.

### Scope decisions

The assignment is a demonstration of the full loop, not a production CRM. I deliberately kept four things small:

- **Dataset:** 32 startups and 58 founders, not a scraped market map.
- **Users:** single-user workspace with a cookie session, no auth or team roles.
- **Channels:** email only, with manual status logging. No LinkedIn automation, no dialer, no sequences.
- **Runtime intelligence:** deterministic TypeScript, not an LLM. The app must work with no key, no GPU and no per-email cost.

The demo profile is fictional: **Aarav Mehta**, an IIT Delhi graduate and ex-Flipkart product manager who wants a founding product role. A fictional candidate keeps the assignment honest: no real person's CV is shipped, and no founder is contacted.

---

## Data sourcing

### What is in the database

The seed file is `data/startups.json`. It contains **32 Indian startups**, **58 founders** and **64 unique public source links**.

| Dimension | Count | Notes |
|---|---:|---|
| Startups | 32 | Across SaaS, consumer internet, fintech, B2B commerce, AI, health, climate, mobility and hospitality |
| Founders | 58 | Founders, co-founders and a small number of long-tenured operators described as founders in public sources |
| Unique source links | 64 | Company pages, press, interviews and Wikipedia; every startup has at least one |
| Founders with an education fact | 38 / 58 (66%) | Missing rather than guessed |
| Founders with a past-company fact | 16 / 58 (28%) | A deliberate coverage gap, explained below |
| Founders with skills, interests and location | 58 / 58 | Public professional facts |
| Founder emails stored | 0 | Policy, not an oversight |
| Domains with valid MX | 32 / 32 | Checked 5 Dec 2026, `data/email-report.json` |

### How the list was selected

The goal was not to build a representative sample of the Indian startup ecosystem. It was to build a useful, verifiable slice for a candidate exploring founding roles.

Startups were chosen using four filters:

1. **India-connected.** Indian headquarters or a substantial Indian founding/operating presence.
2. **Publicly documented.** A working company site and enough press, interviews or profiles to support founder facts.
3. **Relevant to the demo candidate.** A mix of fintech, consumer, SaaS, AI, B2B and climate companies, with a bias toward product-led businesses.
4. **Useful spread.** Different stages and cities, while accepting that verifiability pushes the set toward growth-stage companies.

The sector mix is **9 SaaS, 9 consumer, 5 fintech, 3 B2B, 2 AI, and 1 each in mobility, hospitality, health and climate**. The stage mix is **20 growth, 5 public, 2 Series C, 2 Series A, 2 bootstrapped and 1 Series D**. There are **no seed-stage companies**. That is a real limitation, not a hidden one: the companies with the most verifiable founder facts are usually the ones that have been around for a while.

### The sourcing process

For each startup:

1. Start with the company's own **about / team / press** pages.
2. Capture company facts: sector, subsector, stage, location, founding year, headcount band, description, a "why now" hook, conversation hooks and careers URL.
3. Capture founder facts: name, role, short bio, city, education, past companies, skills and interests.
4. Cross-check uncertain founder facts against a second public source where possible. Founder role and company context come first; education and prior companies are checked more aggressively because they are easy to get wrong.
5. Store the source URL(s) and a retrieval date on the startup record. Founder records inherit the startup's source set unless a founder-specific source exists.
6. Remove facts that could not be supported. A blank field is better than a confident mistake.

The two-source instinct is not a formal audit trail on every field. **Founder facts roll up to the startup's source set**, and not every founder has a dedicated source URL. For a production dataset, each field would need its own citation and retrieval timestamp. The assignment version keeps provenance visible without pretending it is stronger than it is.

One correction worth naming: **Peyush Bansal's education** was initially assumed to be IIT Delhi and was corrected to **McGill University** after checking public sources. That is exactly the kind of error a fast dataset accumulates, and exactly why uncertain fields should be verified or removed.

### What is deliberately excluded

- **Personal founder emails.** None are stored. The email finder generates hypotheses at runtime and caches only public-domain results.
- **Phone numbers, home addresses, family details, health data.** Not relevant to a professional cold email and not collected.
- **Scraped LinkedIn data.** No LinkedIn automation, bulk scraping or credential use.
- **Private company metrics.** Revenue, burn and headcount are not presented as facts unless public; headcount is stored as a band.

### Scaling to 1,000 founders

The honest path to 1,000 is portfolio-led, not scrape-led:

1. Start from **accelerator and VC portfolio pages** (YC, Accel, Blume, Sequoia, Lightspeed, Elevation and similar).
2. Cross-reference **startup directories, funding announcements and founder interviews**.
3. Verify each founder against the **company's own about/team page** and one independent profile.
4. Batch by portfolio so the same source page supports multiple records.
5. Store citation, retrieval date and confidence per field.
6. Run a freshness pass every quarter. Roles and companies change faster than static databases admit.

At 1,000 founders, the expensive part is not the database. It is the human verification and the maintenance. See **Costs** below for the arithmetic.

---

## Email-finding method

Warmstart finds **routes**, not "verified" addresses. The distinction matters.

### Layer 1 — MX lookup

The server calls `dns.promises.resolveMx` for the company domain. A valid MX record proves the domain can accept mail. It does **not** prove that a person exists, that a mailbox is active, or that the address is correct.

As of **5 December 2026**, all **32 / 32** company domains in the dataset had valid MX records. The full report is committed at `data/email-report.json`, generated by `npm run verify:emails`. The check is public DNS only: no SMTP connection, no message sent.

### Layer 2 — public-page scan

When the user explicitly asks for routes, the server fetches a small number of public pages on the company domain — homepage, contact and about — with a 5.5-second timeout, a clear user agent, and a cap on pages and response size. It extracts only addresses on the company's own domain and filters obvious noise (image filenames, sentry/wixpress placeholders, no-reply addresses, example domains).

This finds **generic company inboxes** such as `hello@` or `careers@`. It does not find the founder's personal address, and the UI says so. There is no crawling, no LinkedIn automation, no login, no CAPTCHA bypass and no bulk enumeration.

### Layer 3 — name-pattern hypotheses

The finder generates common professional patterns:

- `first.last@domain`
- `first@domain`
- `firstlast@domain`
- `f.last@domain`
- `first_last@domain`
- `first.l@domain`
- `last.first@domain`

Each candidate gets a syntax check, a confidence label and a "candidate" status. Single-name founders only get `first@domain`, to avoid nonsense like `first.first@domain`. Confidence is intentionally modest: even the top pattern is a hypothesis. Public generic inboxes are labelled separately, and a genuinely public founder email (if one were ever added) would rank above patterns.

### What is not done

- **No SMTP probing.** The app never connects to a mail server to test whether a mailbox exists.
- **No catch-all detection.** That requires SMTP conversations and is easy to abuse.
- **No mailbox enumeration.** Only a short list of common patterns is generated.
- **No scraping of private profiles.** No LinkedIn, no login-walled pages.
- **No bulk mode.** The finder runs for one founder at a time, on request.

### How to verify for a real campaign

For a real send, a pattern is not enough. The production path would be:

1. **Find** candidates with the pattern and public-page methods above.
2. **Verify** with a permission-aware email verification service or a manual check. Verification looks at domain/MX, syntax, disposable domains, role accounts and — where the vendor supports it — SMTP-level mailbox existence and catch-all status.
3. **Confirm provenance.** Record where the address came from and when.
4. **Check the lawful basis.** Cold outreach rules differ by jurisdiction. In India, the DPDP Act and sectoral rules matter; in the EU/UK, GDPR/PECR legitimate-interest assessments and opt-outs matter. A real product needs a compliance review, not just a bounce check.
5. **Send from a warmed domain**, with a real physical address, a clear identity, an easy opt-out and a suppression list.

Warmstart stops at step 1 for founders, and offers a safe test send to the user's own inbox. That is the correct boundary for this assignment.

### Cost per 1,000 founders

The per-1,000 arithmetic is in the **Costs** section. In short: pattern generation and MX checks are **₹0** in tooling; paid verification is roughly **$3–$15 per 1,000** at typical per-check prices, plus any plan minimum; the dominant cost is **40–80 researcher hours** to source and QA the records. A realistic fully loaded planning number is **₹40,000–₹50,000 per 1,000 founders**, or roughly **₹40–₹50 per founder**, with cash costs of only **₹2–₹12 per founder** excluding labor.

---

## Matching and personalisation

### Canonicalisation

Raw CV text and public founder bios do not use the same vocabulary. Before comparing, Warmstart normalises both sides:

- **Schools:** "IIT-D", "IIT Delhi" and "Indian Institute of Technology Delhi" all become **IIT Delhi**.
- **Companies:** "ex-Flipkart", "Flipkart Internet" and "Flipkart" become **Flipkart**.
- **Skills:** "PM", "product strategy" and "roadmap" map to the **Product** family.
- **Sectors:** "payments", "lending" and "banking" map to **Fintech**; "consumer internet", "marketplace" and "quick commerce" map to **Consumer**.
- **Locations:** "Bangalore" becomes **Bengaluru**; "Gurgaon" becomes **Gurugram**; Delhi NCR and Mumbai Metropolitan Region are treated as metros.
- **Stages:** "late stage" becomes **Growth**; "listed" becomes **Public**.

Canonicalisation is intentionally conservative. Unknown values pass through as-is rather than being forced into a family.

### The score

Each dimension is normalised to 0–1, multiplied by its weight, and summed. The result is rounded to an integer out of 100.

| Signal | Weight | Rule |
|---|---:|---|
| Shared education | 25 | Full credit if at least one canonical school is shared |
| Shared company | 23 | Full credit if at least one canonical past employer is shared |
| Sector fit | 20 | Up to full credit when two sector families overlap; half credit for one |
| Shared craft | 17 | Half credit per overlapping skill family, capped at 100% |
| Location | 8 | Same city full; same metro 0.8; remote-friendly 0.7; otherwise 0.15 |
| Stage | 7 | Exact stage full; adjacent stage 0.6; close growth/public 0.8; otherwise 0.25 |

Bands:

- **Strong:** 78–100
- **Good:** 62–77
- **Fair:** 45–61
- **Low:** 0–44

The weights encode a point of view: shared education and shared companies are the strongest cold-email bridges; sector and craft are next; location and stage are tie-breakers, not reasons on their own. The score is a **readable heuristic**, not a learned ranker. It is designed to be argued with.

### Why the demo ranks where it does

For the fictional Aarav Mehta profile, the ranking produces **4 strong, 6 good, 5 fair and 43 low** matches out of 58 founders. The top four are:

| Founder | Startup | Score | Main signals |
|---|---|---:|---|
| Sujeet Kumar | Udaan | 92 | IIT Delhi, ex-Flipkart, B2B commerce, Bengaluru |
| Vaibhav Gupta | Udaan | 92 | IIT Delhi, ex-Flipkart, B2B commerce, Bengaluru |
| Deepinder Goyal | Eternal (Zomato) | 86 | IIT Delhi, ex-Bain, consumer internet, Gurugram/Delhi NCR |
| Abhiraj Singh Bhal | Urban Company | 79 | IIT Delhi, IIM Ahmedabad, ex-Bain, consumer services, Gurugram/Delhi NCR |

The scores are high because the demo profile was deliberately built to overlap on multiple dimensions. A real user with a less "archetypal" background will see lower scores, especially if their school or past company is not in the canonical sets. That is a feature of an honest heuristic, but it is also a limitation: the current weights over-reward elite-credential overlap and under-reward function, seniority and domain depth that are not captured in the facts.

### From score to reason

A number alone is not a reason to email someone. Every match returns:

- a **breakdown** for all six dimensions, with matched values and a human-readable explanation;
- up to four **reasons**, each with evidence pointers to profile facts and founder facts;
- a **shared** object with the actual schools, companies, skills, sectors, location and stage that overlapped.

The founder profile turns this into a visible "why you match" section. If nothing overlaps, the product says so and suggests leading with genuine curiosity rather than faking familiarity. It does not manufacture a connection.

### Drafting

The composer is deterministic. It does not call an LLM. The generation order is:

1. **Bridge.** Pick the strongest shared context: company first, then school, then craft, then sector. If there is no bridge, skip it rather than invent one.
2. **Opening.** Use one specific public hook from the startup — a product detail, a market move, a stated thesis — not a generic compliment.
3. **Value.** State what the user is looking for and connect it to the startup's work.
4. **Ask.** Request a 15-minute conversation. No "pick your brain", no fake urgency.
5. **Close.** Sign with the user's name.

Tone changes structure:

- **Warm** leads with context and a specific observation.
- **Direct** gets to the point faster and asks plainly.
- **Curious** leads with a question about the startup's approach.

Variant rotates the opening and the hook, so regeneration produces a genuinely different draft rather than a synonym swap. Subject options are generated from the strongest shared anchor, the founder's first name, the startup hook and the candidate's name.

### Grounding and guardrails

Every generated line carries an `evidence` array pointing to a profile fact, a founder fact, a startup fact or a stated answer. The UI exposes this as "why this line exists". The draft also gets a mechanical personalisation check:

- shared school present?
- shared company present?
- sector interest present?
- specific startup hook present?
- clear 15-minute ask present?
- under 150 words?

Validation rejects empty subjects, subjects over 120 characters, bodies under 40 characters, bodies over 4,000 characters, unresolved `{{placeholders}}` and literal `undefined`/`null`/`NaN`. The user can edit the draft; edits are saved and marked as edited.

This is not a ghostwriter. It is a narrow, reliable first draft that cannot invent a shared history, a funding round or a personal detail. The trade-off is linguistic variety. The benefit is zero hallucination and full reproducibility.

---

## Tools and AI used

### Runtime

**No external AI is used at runtime.** There is no OpenAI/Anthropic/Gemini key, no model download and no inference service. Matching, CV extraction, canonicalisation, drafting and email-pattern generation are deterministic TypeScript.

The only runtime network calls are:

- optional DNS MX lookups when the user asks for email routes;
- a small public-page scan (homepage, contact and about) on the company domain, also on request;
- optional SMTP, only if the operator explicitly configures it, and only to the profile owner's email.

### Build-time

An **AI coding assistant (OpenCode)** was used during implementation for scaffolding, refactoring, debugging and test generation. Web search was used to fact-check uncertain founder details. Every generated change was reviewed, typechecked and tested; the source of truth for founder facts is the public source links in the dataset, not the model.

This disclosure matters. The assignment asks which AI tools were used. The honest answer is: AI helped build the product, and AI is deliberately not in the product's runtime.

### Why no runtime LLM

- **The assignment says no API keys.** A deterministic app is the cleanest way to honour that.
- **Cost.** Drafting 1,000 emails with a hosted model adds cost and a vendor dependency for a task that a template can do adequately.
- **Grounding.** A template cannot hallucinate a shared employer. An LLM can, even with a good prompt.
- **Reproducibility.** The same profile and founder produce the same draft, which makes testing and debugging possible.

The natural next step is an **optional local Ollama adapter** for tone variation, with a hard rule that the model may only rewrite lines whose facts are already grounded and validated. That is discussed in **Beyond the product**, not shipped as a dependency.

### Libraries and services

- **Frontend:** React 18, Vite 5, TypeScript, Tailwind CSS, React Router, Lucide icons, self-hosted Instrument Serif + Inter.
- **Backend:** Express 4, Zod, Multer, `node:sqlite`, Nodemailer (optional), `unpdf`, `mammoth`.
- **Testing:** Vitest, 24 unit tests across matching, CV extraction, composition and email patterns.
- **Data checks:** a Node DNS script that writes `data/email-report.json`.
- **Build/deploy:** npm, Docker, any small Node host.

No paid APIs, no database server, no external font CDN, no analytics SDK.

---

## Tech stack and architecture

### One process, one file

```
                                    START
                                      │
                                      ▼
                    ┌────────────────────────────────────┐
                    │  User opens Warmstart              │
                    │  React SPA — Vite build (dist/)    │
                    └──────────────────┬─────────────────┘
                                      ▼
                    ┌────────────────────────────────────┐
                    │  SPA sends API request             │
                    │  fetch /api                        │
                    │  HttpOnly cookie session           │
                    └──────────────────┬─────────────────┘
                                      ▼
                    ┌────────────────────────────────────┐
                    │  Express — routes.ts               │
                    │  validate every write (Zod)        │
                    └──────────────────┬─────────────────┘
                                      ▼
                    ┌────────────────────────────────────┐
                    │  Work by task:                     │
                    │  match.ts — ranking                │
                    │  compose.ts — grounded drafts      │
                    │  extract.ts — CV facts             │
                    │  emailFinder — MX + patterns       │
                    └──────────────────┬─────────────────┘
                                      ▼
                    ┌────────────────────────────────────┐
                    │  db.ts — read / write              │
                    │  data/warmstart.db (SQLite)        │
                    │  seed: data/startups.json          │
                    └──────────────────┬─────────────────┘
                                      ▼
                           ◇  SMTP configured?  ◇
              │                                               │
             No                                             Yes
              │                                               │
 ┌────────────────────────┐                      ┌────────────────────────┐
 │ Write .eml artifact    │                      │ Send ONLY to           │
 │ data/outbox/           │                      │ the profile email      │
 └────────────────────────┘                      └────────────────────────┘
              │                                               │
              └───────────────────────┬───────────────────────┘
                                      ▼
                    ┌────────────────────────────────────┐
                    │  JSON response returned            │
                    │  SPA renders the result            │
                    └──────────────────┬─────────────────┘
                                      ▼
                                     END```

In production, the Express process serves the built Vite frontend and the API on one port. There is no separate web server, no Redis, no Postgres and no queue.

### Frontend

- **Landing:** the product thesis, the safety rule and a one-click demo.
- **Onboarding:** CV upload/paste, fact review, preferences.
- **Dashboard:** match counts, pipeline summary, next actions, data coverage.
- **Discover:** ranked founder list with filters, score bands and reason chips.
- **Founder profile:** public facts, startup context, match breakdown, sources, email routes.
- **Composer:** generated draft, subject options, tone/variant, evidence, checklist, autosave, test send.
- **Outreach:** pipeline table, status changes, notes, CSV export.
- **Database:** browse and filter the curated startups/founders.
- **Settings:** profile editing, demo reset, data/mail status.
- **Method:** the in-app short version of this document.

The visual direction is warm paper and dark ink, with a vermilion accent, an editorial serif for display type and Inter for UI. It is deliberately closer to a research notebook than a growth dashboard.

### Backend and data model

SQLite tables:

- `profiles` — candidate profile, answers, structured facts.
- `startups` — company facts, hooks, sources.
- `founders` — public founder facts, sources.
- `emails` — drafts, grounding, evidence, status, artifact path.
- `events` — status changes, notes, simulated sends.
- `saved_people` — shortlist.
- `email_finder_cache` — per-domain route results.
- `app_meta` — demo seeding flags.

`node:sqlite` avoids a native database dependency and keeps setup to `npm install`. WAL mode is enabled; foreign keys are on.

### API and validation

All routes live under `/api`. Zod validates writes. Errors are returned as `{ "error": "..." }` with an appropriate status. Key routes:

- `POST /profiles`, `PATCH /profile`, `POST /profile/cv`
- `GET /founders`, `GET /founders/:id`, `POST /founders/:id/save`
- `POST /drafts/generate`, `GET/PATCH /emails/:id`
- `POST /emails/:id/test-send`, `GET /emails/:id/artifact`
- `PATCH /emails/:id/status`, `POST /emails/:id/note`
- `GET /outreach`, `GET /outreach/export.csv`
- `GET /report/emails`, `POST /demo/reset`

### Sessions

A random profile ID is stored in an HttpOnly cookie. There is no password or OAuth. This is appropriate for a single-user demo and deliberately not appropriate for multi-tenant production. A real deployment needs authentication, authorization, CSRF protection and per-user data isolation at the database level.

### Test-send guard

The test-send route accepts **no recipient parameter**. It reads `profile.email` from the session profile. If SMTP is configured, it sends there. If not, it writes a complete MIME-encoded `.eml` file to `data/outbox` and logs `test_simulated`.

The artifact is downloadable only through an endpoint that resolves the path and rejects anything outside the outbox. The UI repeats the rule in the composer, the modal and the Method page. The guardrail is structural: a caller cannot pass a founder's address even if they try.

### Build and deployment

- **Local:** `npm install`, `npm run dev` (Vite on 5173, API on 4178).
- **Production:** `npm run build`, `npm start` (Express serves `dist` and the API on 4178).
- **Docker:** one container, one volume at `/data`.
- **Hosting:** Render/Railway/Fly or any small VM with a persistent disk.
- **Environment:** `DATA_DIR`, `SEED_PATH`, `PORT`, optional SMTP. No secrets are required.

### Quality checks

- `npm run typecheck` — strict TypeScript.
- `npm test` — 24 unit tests.
- `npm run build` — production bundle.
- `npm run verify:emails` — real MX report for all 32 domains.
- `npm run db:reset` — restore the demo; `-- --all` also removes onboarding profiles and outbox artifacts.

The app was smoke-tested through the API and the UI, including the hard test-send guard: an injected recipient was ignored and the test send still went to the profile owner (or produced a simulated artifact).

---

## Costs

### What the assignment build cost

**₹0 in cash.** The stack is open source, the data is public, the database is a local file and no API keys are used. The real cost was research and engineering time.

There is no paid enrichment, no hosted LLM, no email verifier and no CRM subscription in the shipped product.

### Cost per 1,000 founders

The following is a planning model, not a vendor quote. Prices are as of **December 2026** and should be re-checked before a real budget. The INR/USD conversion assumes **≈₹85/$** for round numbers.

| Line item | Assumption | Cost per 1,000 founders |
|---|---|---:|
| Sourcing and QA labor | 40–80 researcher hours at ₹500–₹750/hour, including a 20% QA pass | **₹20,000–₹60,000** |
| Pattern generation + MX checks | Local TypeScript and public DNS | **₹0** |
| Email verification | 1,000 checks at ~$0.003–$0.015 each, plus possible plan minimum | **₹300–₹1,300** (budget ₹1,000–₹4,000 with a minimum) |
| Sending infrastructure | Domain, one inbox, optional warm-up; first month | **₹1,000–₹8,000** |
| Hosting | Small VM/container with a persistent disk | **₹0–₹1,000/month** |
| Runtime AI | None; optional local Ollama is free | **₹0** |
| **Cash total, excluding labor** | Tools, verification, first-month sending and hosting | **≈₹2,000–₹12,000** |
| **Fully loaded total** | Labor + cash | **≈₹22,000–₹70,000** |
| **Planning number** | Midpoint, with buffer | **≈₹40,000–₹50,000 per 1,000 founders** |
| **Per founder** | Fully loaded / 1,000 | **≈₹22–₹70; plan for ₹40–₹50** |
| **Ongoing** | Hosting, inbox, optional warm-up, verification of new records | **≈₹1,000–₹9,000/month** |

The important conclusion: **the database is cheap; the verification is cheap; the human judgment is the cost.** A team that tries to save the ₹20,000–₹60,000 of research time usually pays for it later in bounced emails, wrong roles and reputational damage.

### What would change the number

- **Paid enrichment** (firmographic or contact data) adds roughly **$10–$100 per 1,000 records**, depending on vendor and fields.
- **A paid verifier's minimum plan** can dominate at low volume. At 1,000 checks, the per-check price matters less than the monthly minimum.
- **A warmed sending domain and inbox** add a recurring cost. A personal inbox is fine for a test send; it is not a real cold-outreach setup.
- **A hosted LLM** would add a small per-draft cost, but it is not used. At 1,000 drafts, even a cheap model is usually less than the labor cost; the bigger cost is evaluation and hallucination risk.
- **Ongoing refresh** is the hidden line item. A one-off 1,000-record build is not a maintained database.

---

## Limitations and trade-offs

### Data

- **Small and skewed.** 32 startups and 58 founders is a proof of the loop, not a market map. Growth-stage companies are over-represented; there are no seed-stage companies.
- **Incomplete.** Only 66% of founders have an education fact and 28% have a past-company fact. The matcher gives those dimensions zero when the data is missing, which can understate a real fit.
- **Point-in-time.** Roles, companies and ventures change. The dataset has no automatic freshness pipeline.
- **Source granularity.** Founder facts roll up to the startup's source set; not every field has its own citation. A production dataset needs field-level provenance.
- **Public-only.** Private companies and founders with little public footprint are invisible. That biases the dataset toward well-documented, often elite-credentialed people.

### Matching

- **Hand-set weights.** The 25/23/20/17/8/7 scheme is a judgment call, not a fitted model. It over-rewards shared schools and companies and under-rewards function, seniority, domain depth and personal drive.
- **Binary school/company signals.** One shared school gets the full 25 points, whether it was a one-week programme or a four-year degree. The data model does not capture the difference.
- **Broad families.** "Product" and "Fintech" are useful buckets, but they flatten real distinctions. A payments infrastructure PM and a consumer lending PM both map to Fintech.
- **No learning loop.** The score does not improve from replies. That is deliberate for explainability, but it leaves signal on the table.
- **Founder fit is not role fit.** A founder may be a great match for the candidate's interests and still have no open role, no budget or no interest in hiring. The product does not check live job listings.

### Drafting

- **Template-shaped.** Deterministic copy can feel formal and repetitive, especially across many founders. Tone and variant help; they do not make it a human writer.
- **Narrow evidence.** The draft only uses facts in the profile and the dataset. It cannot reference a recent podcast, a product launch or a funding round unless that hook is in the data.
- **No reply handling.** The tool drafts the first email, not the follow-up conversation. Replies are logged manually.
- **English-only.** The UI and drafts are English. India is multilingual; a real product would need at least Hindi and regional-language support for some segments.

### Email finding

- **Unverified patterns.** A generated address is a hypothesis. MX validity is domain-level, not mailbox-level.
- **Shallow public scan.** Three pages, a short timeout and a small extraction window. It will miss inboxes behind forms, scripts or other paths.
- **No SMTP probing.** This is an ethical choice, but it means the tool cannot confirm a mailbox exists.
- **Deliverability is untested.** The app does not warm domains, rotate inboxes, monitor bounces or manage suppression lists. Those are production concerns, not demo features.
- **Legal complexity.** Cold email is regulated differently across jurisdictions. The assignment version does not implement consent, opt-out or a lawful-basis workflow. A real deployment needs a compliance review.

### Product and engineering

- **Single-user.** No auth, no team roles, no sharing. The cookie session is a demo convenience.
- **SQLite on one instance.** Fine for a demo, not for a multi-tenant SaaS with concurrent writers and background jobs.
- **Manual tracking.** No inbox sync, no open/click tracking (which is a feature, not a gap), no calendar integration.
- **No scheduling or sequences.** One draft at a time, sent manually.
- **No OCR.** Scanned PDFs will not extract well. The user must review facts.
- **Fictional demo.** Aarav Mehta is not a real person, and the sample drafts are not real outreach.

### The biggest trade-off

The biggest trade-off is **breadth versus trust**. A larger, scraped database would look more impressive and produce more matches. It would also be wrong more often, harder to verify and easier to misuse. Warmstart chooses a small, sourced slice with visible gaps. That is the right call for an assignment about judgment, but it is not the right call for every product.

---

## Beyond the product

If I were shaping Warmstart as a founder, I would resist the urge to become a spray-and-pray sending machine. The defensible product is **trustworthy context**, not more volume.

### 1. A living data pipeline

Turn the curated seed into a maintained graph:

- ingest accelerator/VC portfolio pages and funding announcements;
- resolve entities across sources;
- attach field-level citations and retrieval dates;
- score freshness and flag stale records;
- run a two-source verification queue for new founders.

The dataset is the moat. A static JSON file is not.

### 2. Reply-informed ranking

Keep the score explainable, but learn from outcomes. Which overlaps actually lead to replies and meetings? Adjust weights by segment, not with a black-box model. Show the user why a weight changed. The goal is a better prior, not a hidden ranker.

### 3. Warm-intro graph

The strongest cold email is not cold. Let users import a public LinkedIn connections export (with consent) or manually add mutual contacts, then surface "you know someone who knows this founder". This is the highest-leverage feature I would build next, and it needs careful privacy design.

### 4. Job-aware matching

Founder fit is not enough. Ingest public job listings, founder hiring posts and careers pages, then match against actual open roles. A great founder with no relevant opening is a low-priority match. This turns the product from a research tool into a job-search workflow.

### 5. Local tone model

An optional Ollama adapter for rewriting grounded lines in the user's voice, with hard constraints:

- the model may only rewrite, not add facts;
- every output line must retain its evidence pointer;
- a validator rejects new named entities, numbers or claims;
- the deterministic draft remains the fallback.

This gives linguistic variety without giving up grounding or requiring an API key.

### 6. Honest inbox loop

Optional, read-only IMAP sync for replies and bounces, with explicit consent. No open-tracking pixels. No fake "seen" data. The product should measure **replies and meetings**, not opens.

### 7. Team workspace

Shared shortlists, ownership, notes and role-aware auth for a small GTM or recruiting team. This is where a real business model could live: per-seat, not per-email.

### 8. Compliance layer

A first-class opt-out registry, suppression lists, retention limits, lawful-basis tracking and per-region rules. This is unglamorous and essential. A cold-email product without it is a liability.

### 9. Candidate-side research memo

Before the email, generate a one-page brief: what the company does, recent moves, the founder's public thesis, three intelligent questions and the honest gaps in the candidate's fit. This is useful even when no email is sent, and it raises the quality of the conversation.

### 10. Open, reviewable dataset

Publish the seed data with sources and a contribution guide. Let the community propose corrections with citations. Keep a human review gate. The goal is a public-good layer for the Indian startup ecosystem, not a proprietary scraped list.

### What I would measure

- **Reply rate** and **meeting rate** by match band, not open rate.
- **Fact accuracy** on a sampled audit, not record count.
- **Time to a good draft** for the user.
- **Coverage** by sector, stage and city, with gaps made visible.
- **Opt-out and complaint rate**, treated as a first-class quality signal.

The direction: fewer, better emails, with context the user can defend in the conversation that follows.

---

*Warmstart is a demonstration built for the Proofr assignment. It does not contact real founders. The demo candidate and sample outreach are fictional. Public founder facts are a point-in-time snapshot; verify before use.*
