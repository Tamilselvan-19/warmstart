import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BookOpen,
  Building2,
  Check,
  CircleDollarSign,
  Compass,
  Database,
  FileSearch,
  Gauge,
  GitBranch,
  GraduationCap,
  Layers,
  Link2,
  Lock,
  Mail,
  MapPin,
  PenLine,
  Scale,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Wand2,
  Workflow,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Badge, Card, ProgressBar } from '../components/ui';

const toc = [
  ['approach', 'Approach'],
  ['data', 'Data sourcing'],
  ['email-finding', 'Email-finding method'],
  ['matching', 'Matching & personalisation'],
  ['tools', 'Tools & AI used'],
  ['architecture', 'Tech stack & architecture'],
  ['costs', 'Costs'],
  ['limitations', 'Limitations & trade-offs'],
  ['beyond', 'Beyond the product'],
];

const weights = [
  { label: 'Shared education', value: 25, note: 'One or more canonical schools in common.' },
  { label: 'Shared company', value: 23, note: 'At least one canonical past employer in common.' },
  { label: 'Sector fit', value: 20, note: 'Up to full credit when two sector families overlap.' },
  { label: 'Shared craft', value: 17, note: 'Half credit per overlapping skill family, capped at 100%.' },
  { label: 'Location', value: 8, note: 'Full for same city, partial for remote / nearby.' },
  { label: 'Stage', value: 7, note: 'Matches stated stage preferences.' },
];

const costs = [
  { item: 'Curated 32 startups / 58 founders', cost: '₹0 cash', detail: 'Public sources; roughly one focused research sprint. No paid database.' },
  { item: 'Domain MX checks', cost: '₹0', detail: 'Node dns/promises. Public DNS only. No verifier credits.' },
  { item: 'Email pattern generation', cost: '₹0', detail: 'Local rules. Hypotheses are labelled as hypotheses.' },
  { item: 'Hosting', cost: '₹0–₹1,000 / month', detail: 'Local is free. A small VM or container with a persistent disk covers the demo.' },
  { item: 'Optional SMTP', cost: '₹0–₹500 / month', detail: 'A personal inbox works for test sends. A warmed sending domain costs more.' },
  { item: 'Third-party verification at 1,000 founders', cost: '≈ $3–$15 one-off', detail: 'At ~$0.003–$0.015 per check, plus any monthly plan minimum. Verify current vendor pricing.' },
  { item: 'Manual sourcing at 1,000 founders', cost: '≈ 40–80 researcher hours', detail: 'Two-source rule, 3–5 minutes per founder, plus QA. The honest cost is time, not tooling.' },
];

export function Method() {
  const { bootstrap } = useApp();
  const coverage = bootstrap?.coverage;
  return (
    <div className="space-y-6">
      <div className="max-w-3xl">
        <p className="label-eyebrow">Method</p>
        <h1 className="display mt-2 text-[clamp(2.2rem,4.5vw,3.8rem)] leading-[0.98] text-ink-950">
          Method, not <em className="text-accent">magic.</em>
        </h1>
        <p className="mt-4 text-[13.5px] leading-7 text-ink-500">
          Warmstart is deliberately small and deliberately legible. This page is the short version of the full
          <code className="mx-1 rounded bg-ink-100 px-1.5 py-0.5 text-[11px] text-ink-700">METHODOLOGY.md</code>
          in the repository: what was built, how the data was sourced, what the score means, and where the edges are.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="sage" dot>Deterministic</Badge>
          <Badge tone="outline">No runtime LLM</Badge>
          <Badge tone="outline">No API keys</Badge>
          <Badge tone="outline">No founder emails stored</Badge>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[190px_1fr]">
        <aside className="hidden lg:block">
          <nav className="sticky top-[84px] space-y-0.5 border-l border-line pl-3" aria-label="Method sections">
            {toc.map(([id, label], index) => (
              <a key={id} href={`#${id}`} className="block rounded-md px-2 py-1.5 text-[10.5px] text-ink-400 transition-colors hover:bg-ink-50 hover:text-ink-800">
                <span className="mr-1.5 text-[8.5px] tabular text-ink-300">0{index + 1}</span>
                {label}
              </a>
            ))}
          </nav>
        </aside>

        <div className="min-w-0 space-y-5">
          <Card id="approach" className="scroll-mt-24 p-6">
            <p className="label-eyebrow">01 · Approach</p>
            <h2 className="display mt-2 text-3xl text-ink-950">Context before copy.</h2>
            <div className="mt-3 space-y-3 text-[12px] leading-6 text-ink-600">
              <p>
                Mapped's insight was simple: a cold email works when it starts from something true. Warmstart applies that
                to a curated slice of the Indian startup ecosystem. The flow is profile → structured facts → ranked founder
                matches → grounded draft → safe test send → manual outreach tracking.
              </p>
              <p>
                The product makes three deliberate trade-offs. First, it uses a small, sourced dataset rather than a scraped
                people graph. Second, matching is a transparent weighted score rather than a learned ranker. Third, the send
                path cannot contact a founder at all — test sends are hard-wired to the profile owner's inbox.
              </p>
              <p>
                The result is less impressive as a growth-hacking machine and more useful as an honest demonstration of the
                full-stack product loop. Every claim in a draft can be traced to a profile fact, a founder fact, a startup
                fact or a stated answer.
              </p>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              {[
                { icon: Target, title: 'Explainable first', body: 'A score you can argue with beats a score you cannot inspect.' },
                { icon: ShieldCheck, title: 'Safe by default', body: 'No founder is contacted. The guardrail is structural, not a checkbox.' },
                { icon: Scale, title: 'Frugal by choice', body: 'Public data, local inference, free tooling, zero API keys.' },
              ].map((item) => (
                <div key={item.title} className="rounded-xl border border-line bg-ink-50/50 p-3.5">
                  <item.icon className="h-4 w-4 text-accent" />
                  <p className="mt-2 text-[11px] font-semibold text-ink-800">{item.title}</p>
                  <p className="mt-1 text-[9.5px] leading-4 text-ink-400">{item.body}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card id="data" className="scroll-mt-24 p-6">
            <p className="label-eyebrow">02 · Data sourcing</p>
            <h2 className="display mt-2 text-3xl text-ink-950">A curated slice, with receipts.</h2>
            <div className="mt-3 grid gap-5 lg:grid-cols-[1fr_240px]">
              <div className="space-y-3 text-[12px] leading-6 text-ink-600">
                <p>
                  The seed database contains {coverage?.startups || 32} startups and {coverage?.founders || 58} founders across
                  fintech, consumer internet, B2B commerce, SaaS, AI, developer tools, health and climate. Every startup and
                  founder record links to at least one public source.
                </p>
                <p>
                  Curation followed a two-source instinct: founder role and company context from the company site or a
                  credible profile; education and prior companies cross-checked against a second public page where possible.
                  Uncertain facts were removed rather than guessed. Peyush Bansal's education, for example, was corrected from
                  a mistaken IIT Delhi assumption to McGill University after checking public sources.
                </p>
                <p>
                  No personal founder email was stored. Generic company inboxes — careers@, hello@ — are optional company
                  contact routes and are labelled as such. The dataset is a snapshot, not a live CRM; facts drift and must be
                  re-verified before any real campaign.
                </p>
              </div>
              <div className="space-y-2.5">
                {[
                  { label: 'Startups', value: coverage?.startups || 32 },
                  { label: 'Founders', value: coverage?.founders || 58 },
                  { label: 'Education coverage', value: `${coverage?.educationCoverage || 0}%` },
                  { label: 'Company coverage', value: `${coverage?.companyCoverage || 0}%` },
                  { label: 'Public source links', value: coverage?.sources || 0 },
                ].map((stat) => (
                  <div key={stat.label} className="flex items-center justify-between rounded-lg border border-line/70 bg-ink-50/50 px-3 py-2">
                    <span className="text-[10px] text-ink-500">{stat.label}</span>
                    <span className="text-[11px] font-semibold tabular text-ink-800">{stat.value}</span>
                  </div>
                ))}
                <Link to="/app/database" className="inline-flex items-center gap-1 text-[10px] font-medium text-accent-ink hover:underline">
                  Inspect the records <ArrowUpRight className="h-2.5 w-2.5" />
                </Link>
              </div>
            </div>
            <div className="mt-4 rounded-xl border border-gold/20 bg-gold-soft/35 px-4 py-3">
              <p className="text-[10px] leading-5 text-[#6b5317]">
                <strong className="font-semibold">How to scale to 1,000:</strong> start from accelerator and VC portfolio pages
                (YC, Accel, Sequoia, Blume), cross-reference startup directories and public interviews, then verify each
                founder against the company's own about page and one independent profile. Batch by portfolio and keep the
                citation, retrieval date and confidence on every field.
              </p>
            </div>
          </Card>

          <Card id="email-finding" className="scroll-mt-24 p-6">
            <p className="label-eyebrow">03 · Email-finding method</p>
            <h2 className="display mt-2 text-3xl text-ink-950">Find routes, not “verified” addresses.</h2>
            <div className="mt-3 space-y-3 text-[12px] leading-6 text-ink-600">
              <p>
                Warmstart's email finder has three conservative layers. It checks the company domain's MX records to see
                whether the domain can accept mail at all. It scans a small number of public pages — homepage, contact,
                about — for generic company inboxes. It generates common name patterns (first.last, first, firstlast) as
                clearly labelled hypotheses with confidence scores.
              </p>
              <p>
                It does not perform SMTP probing, catch-all detection, mailbox enumeration, credential checks or bulk
                crawling. MX validity is not inbox validity. A pattern is not a person. The UI says this at every step.
              </p>
              <p>
                For production, the honest path is a permission-aware verifier or a data provider with provenance, plus a
                lawful basis for contacting the person. The methodology estimates roughly $3–$15 to verify 1,000 addresses
                at current per-check prices; the expensive part is the human sourcing and QA, not the DNS lookup.
              </p>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-4">
              {[
                { step: '1', title: 'MX check', body: 'Public DNS. No mailbox contact.' },
                { step: '2', title: 'Public scan', body: 'Homepage, contact, about. Generic inboxes only.' },
                { step: '3', title: 'Patterns', body: 'Seven name patterns, scored and labelled.' },
                { step: '4', title: 'Human verify', body: 'Verifier or manual check before any real send.' },
              ].map((item) => (
                <div key={item.step} className="rounded-xl border border-line bg-surface p-3">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-ink-950 text-[9px] font-semibold text-paper">{item.step}</span>
                  <p className="mt-2 text-[10.5px] font-semibold text-ink-800">{item.title}</p>
                  <p className="mt-0.5 text-[9.5px] leading-4 text-ink-400">{item.body}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card id="matching" className="scroll-mt-24 p-6">
            <p className="label-eyebrow">04 · Matching & personalisation</p>
            <h2 className="display mt-2 text-3xl text-ink-950">A score with six open drawers.</h2>
            <div className="mt-3 space-y-3 text-[12px] leading-6 text-ink-600">
              <p>
                Facts are canonicalised before comparison: “IIT-D” becomes “IIT Delhi”, “ex-Flipkart” becomes “Flipkart”, and
                “payments” maps to the fintech family. The profile and founder are then compared across six dimensions.
                The score is the weighted sum, rounded to an integer, with bands at 78, 62 and 45.
              </p>
              <p>
                Personalisation is template-based and evidence-grounded. The composer selects the strongest shared bridge
                (company, school, craft then sector), adds one specific public hook from the startup, states what the user is
                looking for, and asks for a 15-minute conversation. Tone and variant change the structure, not the facts.
                Each paragraph keeps a reference back to the evidence that produced it.
              </p>
              <p>
                This is not an LLM writing copy. It is a deterministic system with a narrow vocabulary. The trade-off is
                less linguistic variety in exchange for zero invented claims, zero API cost and full reproducibility.
              </p>
            </div>
            <div className="mt-4 overflow-hidden rounded-xl border border-line">
              {weights.map((weight) => (
                <div key={weight.label} className="grid grid-cols-[1fr_120px_44px] items-center gap-3 border-b border-line/70 px-3.5 py-2 last:border-0">
                  <div>
                    <p className="text-[10.5px] font-medium text-ink-700">{weight.label}</p>
                    <p className="text-[9px] text-ink-400">{weight.note}</p>
                  </div>
                  <ProgressBar value={(weight.value / 25) * 100} tone={weight.value >= 20 ? 'sage' : weight.value >= 10 ? 'sky' : 'gold'} />
                  <span className="text-right text-[10.5px] font-semibold tabular text-ink-700">{weight.value}</span>
                </div>
              ))}
            </div>
          </Card>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card id="tools" className="scroll-mt-24 p-6">
              <p className="label-eyebrow">05 · Tools & AI used</p>
              <h2 className="display mt-2 text-2xl text-ink-950">AI helped build it. It is not in the runtime.</h2>
              <div className="mt-3 space-y-2.5 text-[11.5px] leading-6 text-ink-600">
                <p>
                  The product calls no external AI API. Matching, CV extraction, drafting and email-pattern generation are
                  deterministic TypeScript. The only network calls are optional DNS MX lookups and a small public-page scan
                  when the user explicitly asks for email routes.
                </p>
                <p>
                  An AI coding assistant was used during implementation, and web search was used to fact-check uncertain
                  founder details. That is disclosed as part of the build method, not hidden as product intelligence.
                </p>
                <p>
                  A local Ollama adapter would be the natural next step for tone variation, but it is intentionally not a
                  dependency: the app must work with no model, no key and no GPU.
                </p>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {['TypeScript', 'React', 'Vite', 'Tailwind', 'Express', 'node:sqlite', 'Zod', 'Nodemailer', 'unpdf', 'mammoth', 'Vitest'].map((tool) => (
                  <Badge key={tool} tone="outline">{tool}</Badge>
                ))}
              </div>
            </Card>

            <Card id="architecture" className="scroll-mt-24 p-6">
              <p className="label-eyebrow">06 · Tech stack & architecture</p>
              <h2 className="display mt-2 text-2xl text-ink-950">One process, one file, no platform tax.</h2>
              <div className="mt-4 space-y-2">
                {[
                  { icon: Layers, title: 'Browser · React SPA', body: 'Vite + React + Tailwind. Landing, onboarding, discover, founder profile, composer, outreach, database, settings.' },
                  { icon: Workflow, title: 'Express JSON API', body: 'Profile CRUD, CV upload, ranking, draft generation, email routes, test send, status events, CSV export.' },
                  { icon: Database, title: 'SQLite via node:sqlite', body: 'Zero native dependencies. Profiles, curated startups/founders, drafts, events, saved people, finder cache.' },
                  { icon: Mail, title: 'Safe send adapter', body: 'Nodemailer when SMTP is configured; otherwise a real .eml artifact in data/outbox. Recipient is always the profile owner.' },
                ].map((item) => (
                  <div key={item.title} className="flex gap-3 rounded-lg border border-line/70 bg-ink-50/40 px-3 py-2.5">
                    <item.icon className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
                    <div>
                      <p className="text-[10.5px] font-semibold text-ink-800">{item.title}</p>
                      <p className="mt-0.5 text-[9.5px] leading-4 text-ink-400">{item.body}</p>
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[9.5px] leading-4 text-ink-400">
                Production build: <code className="rounded bg-ink-100 px-1 py-0.5">npm run build</code> then <code className="rounded bg-ink-100 px-1 py-0.5">npm start</code>. The Express process serves the Vite build and the API on one port.
              </p>
            </Card>
          </div>

          <Card id="costs" className="scroll-mt-24 p-6">
            <p className="label-eyebrow">07 · Costs</p>
            <h2 className="display mt-2 text-3xl text-ink-950">Frugal, with the real cost named.</h2>
            <div className="mt-4 overflow-x-auto rounded-xl border border-line">
              <table className="w-full min-w-[560px] text-left">
                <thead>
                  <tr className="border-b border-line bg-ink-50/60 text-[9px] uppercase tracking-[0.1em] text-ink-400">
                    <th className="px-4 py-2.5 font-semibold">Line item</th>
                    <th className="px-4 py-2.5 font-semibold">Cash cost</th>
                    <th className="px-4 py-2.5 font-semibold">Reality</th>
                  </tr>
                </thead>
                <tbody>
                  {costs.map((cost) => (
                    <tr key={cost.item} className="border-b border-line/60 last:border-0">
                      <td className="px-4 py-3 text-[10.5px] font-medium text-ink-700">{cost.item}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-[10px] font-semibold text-ink-800">{cost.cost}</td>
                      <td className="px-4 py-3 text-[9.5px] leading-4 text-ink-400">{cost.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[9.5px] leading-5 text-ink-400">
              Cost per 1,000 founders at demo quality: roughly ₹0 in tools plus 40–80 researcher hours. Verification adds
              low single-digit dollars. This is a deliberately conservative estimate; vendor prices and data-licensing terms change.
            </p>
          </Card>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card id="limitations" className="scroll-mt-24 p-6">
              <p className="label-eyebrow">08 · Limitations & trade-offs</p>
              <h2 className="display mt-2 text-2xl text-ink-950">Where the edges are.</h2>
              <ul className="mt-3 space-y-2">
                {[
                  '58 founders is a proof, not a market. Coverage and freshness are the real bottleneck.',
                  'Facts can drift. Roles, companies and ventures change; the dataset needs a refresh process.',
                  'No personal founder emails stored. Email patterns are unverified hypotheses and should not be treated as inboxes.',
                  'No inbox integration. Replies, meetings and bounces are manually logged local events.',
                  'Deterministic copy can feel formulaic. That is the price of zero hallucination and zero API cost.',
                  'CV parsing is rule-based and does not OCR scans. Users must review extracted facts.',
                  'Single-tenant demo: no authentication, no team roles, SQLite on one instance.',
                  'Cold outreach is regulated. A real deployment needs a lawful basis, opt-out handling and data-minimisation review.',
                ].map((limitation) => (
                  <li key={limitation} className="flex gap-2 text-[10.5px] leading-5 text-ink-500">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent" />
                    {limitation}
                  </li>
                ))}
              </ul>
            </Card>

            <Card id="beyond" className="scroll-mt-24 p-6">
              <p className="label-eyebrow">09 · Beyond the product</p>
              <h2 className="display mt-2 text-2xl text-ink-950">What I would build next.</h2>
              <div className="mt-3 space-y-2.5">
                {[
                  { icon: Database, title: 'A living data pipeline', body: 'Portfolio-page ingestion, entity resolution, freshness scoring and a two-source verification queue.' },
                  { icon: Gauge, title: 'Reply-informed ranking', body: 'Learn which overlap actually leads to conversations, while keeping the score inspectable.' },
                  { icon: Mail, title: 'Honest inbox loop', body: 'Optional IMAP read-only sync for replies and bounces, with explicit consent and no open-tracking pixels.' },
                  { icon: Users, title: 'Team workspace', body: 'Shared shortlists, ownership, notes and role-aware auth for a small GTM team.' },
                  { icon: Wand2, title: 'Local tone model', body: 'An optional Ollama adapter for linguistic variety, with a hard rule that it can only rewrite grounded facts.' },
                  { icon: Lock, title: 'Compliance layer', body: 'Opt-out registry, retention limits, lawful-basis tracking and per-region data rules.' },
                ].map((item) => (
                  <div key={item.title} className="flex gap-2.5">
                    <item.icon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                    <div>
                      <p className="text-[10.5px] font-semibold text-ink-800">{item.title}</p>
                      <p className="mt-0.5 text-[9.5px] leading-4 text-ink-400">{item.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <div className="rounded-2xl border border-ink-900 bg-ink-950 p-6 text-paper">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-accent">The short version</p>
                <h2 className="display mt-2 max-w-2xl text-2xl leading-tight">A small, sourced dataset; an explainable score; a grounded draft; and a send path that cannot hurt anyone.</h2>
              </div>
              <Link to="/app/discover" className="inline-flex h-10 items-center gap-2 rounded-xl bg-paper px-4 text-[12px] font-medium text-ink-950 transition-colors hover:bg-ink-100">
                Try the flow <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
