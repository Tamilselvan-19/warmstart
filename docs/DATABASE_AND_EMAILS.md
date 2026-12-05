# Database and founder emails

A short note on what Warmstart's dataset contains, how it was sourced, how the email finder works, and what it would cost to do this at 1,000 founders. The longer argument is in [METHODOLOGY.md](../METHODOLOGY.md).

## The database at a glance

| | |
|---|---:|
| Startups | **32** |
| Founders | **58** |
| Unique public source links | **64** |
| Founder emails stored | **0** |
| Company domains with valid MX | **32 / 32** (5 Dec 2026) |
| Founders with an education fact | **38 / 58** (66%) |
| Founders with a past-company fact | **16 / 58** (28%) |
| Founders with skills, interests and location | **58 / 58** |

The seed file is [`data/startups.json`](../data/startups.json). The runtime database is `data/warmstart.db`, created on first boot from the seed. The MX report is [`data/email-report.json`](../data/email-report.json), regenerated with `npm run verify:emails`.

### Coverage and skew

- **Sectors:** 9 SaaS, 9 consumer, 5 fintech, 3 B2B, 2 AI, and 1 each in mobility, hospitality, health and climate.
- **Stages:** 20 growth, 5 public, 2 Series C, 2 Series A, 2 bootstrapped, 1 Series D. **No seed-stage companies.**
- **Cities:** mainly Bengaluru, Mumbai, Delhi NCR and Chennai, with some remote-friendly founders.
- **Missing facts are left blank.** Education and past-company coverage are the weakest fields. The matcher gives those dimensions zero when data is missing, so a real fit can score lower than it should.

The dataset is a **demonstration slice**, not a representative sample of the Indian startup ecosystem. Verifiability pushes it toward growth-stage, well-documented companies. That is the main limitation.

## How the startups and founders were selected

A startup made the list if it met four tests:

1. **India-connected** — Indian headquarters or a substantial Indian founding/operating presence.
2. **Publicly documented** — a working company site plus enough public material to support founder facts.
3. **Relevant to the candidate** — a mix of fintech, consumer, SaaS, AI, B2B and climate, with a bias toward product-led businesses.
4. **Useful spread** — different stages and cities, while accepting the growth-stage bias that comes with verifiability.

Founders were included when a public source described them as a founder, co-founder or long-tenured founding operator. Roles and bios are public professional facts only.

### Sourcing process

1. Start with the company's **about / team / press** pages.
2. Capture company facts: sector, subsector, stage, location, founding year, headcount band, description, hooks, careers URL.
3. Capture founder facts: name, role, short bio, city, education, past companies, skills, interests.
4. Cross-check uncertain facts against a second public page where possible.
5. Store source URLs and a retrieval date on the startup. Founder records inherit the startup's source set unless a founder-specific source exists.
6. Remove facts that cannot be supported. A blank field is better than a confident mistake.

The "two-source" rule is an **instinct, not a formal audit trail on every field**. Founder facts roll up to the startup's source set; not every founder has a dedicated source URL. A production dataset would need field-level citations and a freshness pipeline. One correction from the build is documented in the methodology: Peyush Bansal's education was corrected from an assumed IIT Delhi to McGill University after checking public sources.

### What is not stored

- Personal founder emails.
- Phone numbers, home addresses, family details or health data.
- Scraped LinkedIn data.
- Private company metrics.

No founder inbox is in the database. The email finder works at runtime and caches only domain-level results.

## How to find founder emails

Warmstart's finder returns **routes**, not verified addresses. It has three layers.

### 1. MX lookup

`dns.promises.resolveMx` checks whether the company domain can receive mail. This is public DNS only. It does **not** prove a person or mailbox exists. All 32 domains in the current dataset have valid MX records.

### 2. Public-page scan

On request, the server fetches a small number of public pages on the company domain (homepage, contact and about), with a 5.5-second timeout, a clear user agent, a page cap and a response-size cap. It extracts only addresses on the company's own domain and filters obvious noise. This finds **generic company inboxes** such as `hello@` or `careers@`, not the founder's personal address.

### 3. Name-pattern hypotheses

The finder generates seven common patterns:

`first.last`, `first`, `firstlast`, `f.last`, `first_last`, `first.l`, `last.first`.

Each candidate gets a syntax check, a confidence label and a "candidate" status. Single-name founders only get `first@domain`, to avoid nonsense like `first.first@domain`. A genuinely public founder email (if one were ever added) would rank above patterns and be labelled `public`.

### What it deliberately does not do

- No SMTP probing.
- No catch-all detection.
- No mailbox enumeration.
- No LinkedIn scraping.
- No bulk mode.

MX validity is domain-level. A pattern is a hypothesis. The UI says this at every step.

## How to verify for a real campaign

1. **Find** candidates with the pattern and public-page methods.
2. **Verify** with a permission-aware verifier or a manual check. Look at syntax, domain/MX, disposable domains, role accounts, and — where the vendor supports it — mailbox existence and catch-all status.
3. **Record provenance** and the date checked.
4. **Check the lawful basis.** Cold outreach rules vary by jurisdiction. In India, the DPDP Act and sectoral rules apply; in the EU/UK, GDPR/PECR and legitimate-interest assessments apply. A real product needs a compliance review, not just a bounce check.
5. **Send from a warmed domain**, with a real identity, a physical address, an easy opt-out and a suppression list.

Warmstart stops at step 1 for founders. Its test send can only go to the user's own profile email. With no SMTP configured, it writes a `.eml` artifact to `data/outbox` instead of sending.

## Cost per 1,000 founders

Planning model, not a vendor quote. Prices as of December 2026; INR at ≈₹85/$.

| Line item | Assumption | Cost |
|---|---|---:|
| Sourcing and QA | 40–80 researcher hours at ₹500–₹750/hour, including a 20% QA pass | **₹20,000–₹60,000** |
| Pattern generation + MX | Local TypeScript and public DNS | **₹0** |
| Verification | 1,000 checks at ~$0.003–$0.015, plus possible plan minimum | **₹300–₹1,300** (budget ₹1,000–₹4,000) |
| Sending infrastructure | Domain, one inbox, optional warm-up; first month | **₹1,000–₹8,000** |
| Hosting | Small VM/container with persistent disk | **₹0–₹1,000/month** |
| Runtime AI | None | **₹0** |
| **Cash total, no labor** | | **≈₹2,000–₹12,000** |
| **Fully loaded** | Labor + cash | **≈₹22,000–₹70,000** |
| **Planning number** | Midpoint with buffer | **≈₹40,000–₹50,000 per 1,000** |
| **Per founder** | Fully loaded | **≈₹22–₹70; plan ₹40–₹50** |

The database is cheap. Verification is cheap. **The human judgment is the cost.** Saving the research hours usually shows up later as bounced emails, wrong roles and reputational damage.

Optional paid enrichment adds roughly $10–$100 per 1,000 records. A verifier's minimum plan can dominate at low volume. A hosted LLM is not used; at 1,000 drafts it would be a small cash cost compared with the labor, and a larger evaluation/hallucination cost.

## Legal and ethical notes

- Cold email is regulated. This demo does not implement consent, opt-out, suppression or a lawful-basis workflow.
- The app never contacts a founder. Test sends are restricted to the profile owner.
- The demo candidate, sample CV and sample outreach are fictional.
- Public founder facts are a point-in-time snapshot. Verify before using them in a real campaign.
- A production product should collect the minimum data needed, state why it holds it, honour deletion requests and keep a suppression list.

## Updating the data

```bash
npm run verify:emails      # refresh data/email-report.json (real DNS)
npm run db:reset           # restore the demo workspace
npm run db:reset -- --all  # also remove onboarding profiles and outbox artifacts
```

To change the dataset, edit `data/startups.json`, delete `data/warmstart.db`, and restart. The database is seeded only when the startups table is empty. For a production migration, write a proper import script with validation and provenance checks rather than editing the seed by hand.
