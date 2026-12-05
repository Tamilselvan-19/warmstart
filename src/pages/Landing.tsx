import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  AtSign,
  BookOpen,
  Building2,
  Check,
  Compass,
  Database,
  FileSearch,
  GraduationCap,
  Layers,
  PenLine,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  Wand2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Badge, Button, Card, ScoreRing, buttonStyles } from '../components/ui';
import { Wordmark } from '../components/Logo';

const stats = [
  { value: '32', label: 'curated startups' },
  { value: '58', label: 'founder profiles' },
  { value: '100%', label: 'public-source linked' },
  { value: '0', label: 'API keys required' },
];

const steps = [
  {
    icon: FileSearch,
    title: 'Bring your story',
    body: 'Upload a CV or answer four short questions. Warmstart turns it into structured, editable facts — not a black-box embedding.',
  },
  {
    icon: Target,
    title: 'See the warm overlap',
    body: 'Founders are ranked on shared schools, companies, craft, sector, city and stage. Every score opens into its evidence.',
  },
  {
    icon: PenLine,
    title: 'Draft with receipts',
    body: 'The composer writes from specific public hooks and your own facts. Each line carries a source you can inspect.',
  },
  {
    icon: Send,
    title: 'Test safely, track honestly',
    body: 'Test sends only reach your own inbox. Log replies and meetings manually, then export the pipeline as CSV.',
  },
];

const weights = [
  { label: 'Education', value: 25 },
  { label: 'Companies', value: 23 },
  { label: 'Sector', value: 20 },
  { label: 'Craft', value: 17 },
  { label: 'Location', value: 8 },
  { label: 'Stage', value: 7 },
];

const sampleRows = [
  { startup: 'Udaan', sector: 'B2B commerce', founders: '4', stage: 'Growth', city: 'Bengaluru' },
  { startup: 'Eternal (Zomato)', sector: 'Consumer internet', founders: '2', stage: 'Public', city: 'Gurugram' },
  { startup: 'Zerodha', sector: 'Fintech', founders: '2', stage: 'Bootstrapped', city: 'Bengaluru' },
  { startup: 'Postman', sector: 'Developer tools', founders: '2', stage: 'Series D', city: 'Bengaluru' },
  { startup: 'Razorpay', sector: 'Fintech', founders: '2', stage: 'Series F', city: 'Bengaluru' },
];

export function Landing() {
  const { openDemo, bootstrap } = useApp();
  const navigate = useNavigate();
  const [opening, setOpening] = useState(false);

  const handleDemo = async () => {
    setOpening(true);
    try {
      await openDemo();
      navigate('/app');
    } finally {
      setOpening(false);
    }
  };

  return (
    <div className="grain min-h-screen overflow-x-hidden">
      <header className="sticky top-0 z-40 border-b border-line/60 bg-paper/85 backdrop-blur-lg">
        <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link to="/" aria-label="Warmstart home">
            <Wordmark tagline />
          </Link>
          <nav className="hidden items-center gap-7 text-[12px] font-medium text-ink-500 md:flex">
            <a href="#how" className="transition-colors hover:text-ink-900">How it works</a>
            <a href="#method" className="transition-colors hover:text-ink-900">The method</a>
            <a href="#data" className="transition-colors hover:text-ink-900">The data</a>
            <a href="#safety" className="transition-colors hover:text-ink-900">Safety</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/onboarding" className="hidden text-[12px] font-medium text-ink-600 transition-colors hover:text-ink-950 sm:block">
              Build my profile
            </Link>
            <Button size="sm" variant="dark" onClick={handleDemo} loading={opening} icon={<ArrowRight className="h-3.5 w-3.5" />}>
              Open the demo
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section className="relative mx-auto max-w-6xl px-5 pb-16 pt-14 sm:px-8 lg:pb-24 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
            <div className="animate-fade-up">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-surface/80 py-1 pl-1 pr-3 text-[10.5px] text-ink-500 shadow-sm">
                <span className="rounded-full bg-accent px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white">Demo</span>
                Built for the Proofr founding engineer assignment
              </div>
              <h1 className="display text-balance text-[clamp(3.2rem,7.4vw,5.6rem)] leading-[0.92] tracking-[-0.035em] text-ink-950">
                Cold emails,
                <br />
                <em className="text-accent">warm context.</em>
              </h1>
              <p className="mt-6 max-w-xl text-pretty text-[15px] leading-7 text-ink-600 sm:text-[16px]">
                Warmstart maps your story to India's startup founders, shows the overlap behind every match, and drafts a
                short email grounded in public facts. You review it. You test it on yourself. Nobody's inbox gets surprise mail.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to="/onboarding" className={buttonStyles({ variant: 'primary', size: 'lg' })}>
                  Build my profile
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Button size="lg" variant="secondary" onClick={handleDemo} loading={opening} icon={<Sparkles className="h-4 w-4 text-accent" />}>
                  Explore the demo
                </Button>
              </div>
              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[10.5px] text-ink-400">
                <span className="inline-flex items-center gap-1.5"><Check className="h-3 w-3 text-sage" /> No sign-up</span>
                <span className="inline-flex items-center gap-1.5"><Check className="h-3 w-3 text-sage" /> No API keys</span>
                <span className="inline-flex items-center gap-1.5"><Check className="h-3 w-3 text-sage" /> No founder email stored</span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[480px] animate-fade-up [animation-delay:120ms]">
              <div className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-gradient-to-br from-accent/10 via-transparent to-sage/10 blur-2xl" />
              <Card className="relative overflow-hidden p-0 shadow-lift">
                <div className="flex items-center justify-between border-b border-line/80 bg-ink-950 px-5 py-4 text-paper">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-paper/10 text-[11px] font-semibold">SK</span>
                    <div>
                      <p className="text-[12px] font-medium">Sujeet Kumar</p>
                      <p className="text-[9.5px] text-ink-400">Co-founder · Udaan</p>
                    </div>
                  </div>
                  <ScoreRing score={92} size={50} stroke={4} className="[&_span]:text-paper [&_svg_circle:first-child]:stroke-ink-700" />
                </div>
                <div className="space-y-3 p-5">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone="sage" dot>Strong match</Badge>
                    <Badge tone="outline"><GraduationCap className="h-2.5 w-2.5" /> IIT Delhi</Badge>
                    <Badge tone="outline"><Building2 className="h-2.5 w-2.5" /> Flipkart</Badge>
                    <Badge tone="outline"><Compass className="h-2.5 w-2.5" /> B2B commerce</Badge>
                  </div>
                  <div className="rounded-xl border border-line/70 bg-ink-50/60 p-3.5">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-ink-400">Why this match</p>
                    <p className="mt-1.5 text-[11.5px] leading-5 text-ink-700">
                      You both studied at <strong className="font-semibold text-ink-900">IIT Delhi</strong> and spent time at{' '}
                      <strong className="font-semibold text-ink-900">Flipkart</strong>. Udaan is rebuilding India's B2B supply chain — directly on your stated interest.
                    </p>
                  </div>
                  <div className="rounded-xl border border-line/80 bg-surface p-3.5 shadow-sm">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-accent-ink">Draft · grounded</p>
                      <span className="text-[9px] text-ink-400">121 words</span>
                    </div>
                    <p className="mt-2 text-[12px] font-medium text-ink-900">IIT Delhi → Udaan</p>
                    <p className="mt-1 line-clamp-3 text-[10.5px] leading-5 text-ink-500">
                      Hi Sujeet — I'm Aarav, a product manager who spent three years at Flipkart. We've both spent time there,
                      and I'm also an IIT Delhi alum. Udaan kept coming up while I was mapping B2B commerce teams…
                    </p>
                    <div className="mt-2.5 flex items-center gap-1.5">
                      <span className="rounded-full bg-sage-soft px-2 py-0.5 text-[8.5px] text-sage-dark">2 profile facts</span>
                      <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[8.5px] text-accent-ink">1 public hook</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-line bg-ink-50/50 px-5 py-3">
                  <span className="inline-flex items-center gap-1.5 text-[9.5px] text-ink-400"><ShieldCheck className="h-3 w-3 text-sage" /> test send only to you</span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-ink-700">Open draft <ArrowUpRight className="h-3 w-3" /></span>
                </div>
              </Card>
              <div className="absolute -bottom-5 -left-4 hidden rotate-[-2deg] rounded-xl border border-line bg-surface px-3.5 py-2.5 shadow-card sm:block">
                <p className="text-[9px] uppercase tracking-[0.12em] text-ink-400">Evidence</p>
                <p className="mt-0.5 text-[10.5px] font-medium text-ink-700">Every line, source-linked</p>
              </div>
              <div className="absolute -right-4 -top-4 hidden rotate-[3deg] rounded-xl border border-line bg-gold-soft px-3.5 py-2.5 shadow-card sm:block">
                <p className="text-[9px] uppercase tracking-[0.12em] text-[#7a5a12]">Formula</p>
                <p className="mt-0.5 text-[10.5px] font-semibold text-[#5d440d]">Transparent, not magic</p>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-line/80 bg-surface/60">
          <div className="mx-auto grid max-w-6xl grid-cols-2 divide-x divide-line/70 px-5 sm:px-8 lg:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label} className="px-4 py-6 first:pl-0 last:pr-0 sm:px-6 lg:py-7">
                <p className="display text-[clamp(1.9rem,3vw,2.6rem)] leading-none text-ink-950">{stat.value}</p>
                <p className="mt-1.5 text-[10px] uppercase tracking-[0.12em] text-ink-400">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
          <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
            <div>
              <p className="label-eyebrow">The problem</p>
              <h2 className="display mt-3 text-balance text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[1.0] text-ink-950">
                Most cold emails fail before the first sentence.
              </h2>
              <p className="mt-5 max-w-md text-[14px] leading-7 text-ink-500">
                Generic templates create work for the founder and none for you. Mapped showed how far a little context goes.
                Warmstart is a smaller, more honest version for the Indian startup ecosystem: a directory you can inspect,
                a match you can argue with, and a draft you can trace.
              </p>
              <Link to="/app/method" className="mt-6 inline-flex items-center gap-2 text-[12px] font-medium text-accent-ink hover:underline">
                Read the full method
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { icon: Compass, title: 'Context before copy', body: 'The database carries public hooks, not scraped biographies. If we cannot source it, we do not say it.' },
                { icon: Layers, title: 'A score you can open', body: 'Six weighted dimensions, 100 points. No hidden model, no black-box ranking, no “AI score” theatre.' },
                { icon: PenLine, title: 'Drafting with receipts', body: 'Each paragraph maps to a profile fact, a founder fact or a startup fact. Personalisation becomes checkable.' },
                { icon: ShieldCheck, title: 'Safety is a feature', body: 'No founder is emailed. Test sends go to you. Email patterns are labelled as hypotheses, never as verified inboxes.' },
              ].map((item) => (
                <div key={item.title} className="rounded-2xl border border-line bg-surface p-5 shadow-card">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-ink-950 text-paper">
                    <item.icon className="h-4 w-4" strokeWidth={1.8} />
                  </span>
                  <h3 className="mt-4 text-[13px] font-semibold text-ink-900">{item.title}</h3>
                  <p className="mt-1.5 text-[11.5px] leading-5 text-ink-500">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="how" className="border-y border-line/80 bg-ink-950 py-20 text-paper lg:py-28">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-500">The flow</p>
                <h2 className="display mt-3 max-w-xl text-balance text-[clamp(2.2rem,4.4vw,3.5rem)] leading-[1.02]">
                  Four steps. No black boxes.
                </h2>
              </div>
              <p className="max-w-sm text-[12px] leading-6 text-ink-400">
                The whole journey takes a few minutes in the demo workspace. Every intermediate signal stays visible and editable.
              </p>
            </div>
            <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-ink-800 bg-ink-800 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step, index) => (
                <div key={step.title} className="bg-ink-950 p-6 transition-colors hover:bg-ink-900/60">
                  <div className="flex items-center justify-between">
                    <span className="grid h-10 w-10 place-items-center rounded-xl border border-ink-700 bg-ink-900 text-accent">
                      <step.icon className="h-4.5 w-4.5" strokeWidth={1.7} />
                    </span>
                    <span className="display text-2xl text-ink-700">0{index + 1}</span>
                  </div>
                  <h3 className="mt-5 text-[13.5px] font-semibold text-ink-100">{step.title}</h3>
                  <p className="mt-2 text-[11.5px] leading-6 text-ink-400">{step.body}</p>
                </div>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button variant="primary" size="lg" onClick={handleDemo} loading={opening} icon={<ArrowRight className="h-4 w-4" />}>
                Walk through the demo
              </Button>
              <Link to="/onboarding" className={buttonStyles({ variant: 'ghost', size: 'lg', className: 'text-ink-200 hover:bg-ink-800 hover:text-paper' })}>
                Start with my own CV
              </Link>
            </div>
          </div>
        </section>

        <section id="method" className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
          <div className="grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
            <div>
              <p className="label-eyebrow">The matching method</p>
              <h2 className="display mt-3 text-balance text-[clamp(2.2rem,4.4vw,3.5rem)] leading-[1.0] text-ink-950">
                A ranked shortlist that can explain itself.
              </h2>
              <p className="mt-5 max-w-lg text-[13.5px] leading-7 text-ink-500">
                Warmstart canonicalises schools, companies, skills and sectors before scoring. “IIT-D” becomes “IIT Delhi”;
                “ex-Flipkart” and “Flipkart” become the same signal. The result is a 0–100 score with six visible
                components and a plain-English reason for each.
              </p>
              <div className="mt-7 space-y-2.5">
                {weights.map((weight) => (
                  <div key={weight.label} className="flex items-center gap-3">
                    <span className="w-20 text-[10.5px] text-ink-400">{weight.label}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-100">
                      <div className="h-full rounded-full bg-ink-900" style={{ width: `${(weight.value / 25) * 100}%` }} />
                    </div>
                    <span className="w-6 text-right text-[10.5px] font-semibold tabular text-ink-600">{weight.value}</span>
                  </div>
                ))}
              </div>
            </div>
            <Card className="overflow-hidden p-0">
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <div>
                  <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-ink-400">Match breakdown</p>
                  <p className="mt-1 text-[13px] font-semibold text-ink-900">Aarav → Sujeet Kumar</p>
                </div>
                <div className="flex items-center gap-2">
                  <ScoreRing score={92} size={52} />
                  <Badge tone="sage">Strong</Badge>
                </div>
              </div>
              <div className="space-y-3.5 p-5">
                {[
                  { label: 'Shared education', detail: 'IIT Delhi', score: 25, max: 25 },
                  { label: 'Shared company', detail: 'Flipkart', score: 23, max: 23 },
                  { label: 'Sector fit', detail: 'B2B commerce · Consumer internet', score: 20, max: 20 },
                  { label: 'Shared craft', detail: 'Product strategy · Analytics', score: 8.5, max: 17 },
                  { label: 'Location', detail: 'Bengaluru', score: 8, max: 8 },
                  { label: 'Stage fit', detail: 'Growth stage', score: 7, max: 7 },
                ].map((row) => (
                  <div key={row.label}>
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-[11px] font-medium text-ink-700">{row.label}</p>
                      <p className="text-[10px] tabular text-ink-400"><span className="font-semibold text-ink-600">{row.score}</span> / {row.max}</p>
                    </div>
                    <div className="mt-1 h-1 overflow-hidden rounded-full bg-ink-100">
                      <div className="h-full rounded-full bg-sage" style={{ width: `${(row.score / row.max) * 100}%` }} />
                    </div>
                    <p className="mt-0.5 text-[9.5px] text-ink-400">{row.detail}</p>
                  </div>
                ))}
              </div>
              <div className="border-t border-line bg-ink-50/60 px-5 py-3 text-[9.5px] text-ink-400">
                Score = sum of six weighted components. No machine-learned ranking.
              </div>
            </Card>
          </div>
        </section>

        <section id="data" className="border-y border-line/80 bg-surface/60 py-20 lg:py-28">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="label-eyebrow">The database</p>
                <h2 className="display mt-3 text-balance text-[clamp(2.2rem,4.4vw,3.5rem)] leading-[1.0] text-ink-950">
                  Small on purpose. Sourced on purpose.
                </h2>
                <p className="mt-4 max-w-xl text-[13px] leading-6 text-ink-500">
                  32 Indian startups and 58 founders, selected across fintech, consumer internet, B2B commerce, SaaS, AI,
                  health and climate. Each profile links back to public sources. Founder emails are deliberately not stored.
                </p>
              </div>
              <Link to="/app/database" className={buttonStyles({ variant: 'secondary' })}>
                <Database className="h-3.5 w-3.5" />
                Inspect the database
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="mt-8 overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px] text-left">
                  <thead>
                    <tr className="border-b border-line bg-ink-50/60 text-[9px] uppercase tracking-[0.12em] text-ink-400">
                      <th className="px-5 py-3 font-semibold">Startup</th>
                      <th className="px-5 py-3 font-semibold">Sector</th>
                      <th className="px-5 py-3 font-semibold">Founders</th>
                      <th className="px-5 py-3 font-semibold">Stage</th>
                      <th className="px-5 py-3 font-semibold">City</th>
                      <th className="px-5 py-3 font-semibold">Source</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sampleRows.map((row) => (
                      <tr key={row.startup} className="border-b border-line/70 last:border-0 hover:bg-ink-50/40">
                        <td className="px-5 py-3.5 text-[12px] font-medium text-ink-900">{row.startup}</td>
                        <td className="px-5 py-3.5 text-[11.5px] text-ink-500">{row.sector}</td>
                        <td className="px-5 py-3.5 text-[11.5px] tabular text-ink-500">{row.founders}</td>
                        <td className="px-5 py-3.5 text-[11.5px] text-ink-500">{row.stage}</td>
                        <td className="px-5 py-3.5 text-[11.5px] text-ink-500">{row.city}</td>
                        <td className="px-5 py-3.5"><span className="inline-flex items-center gap-1 text-[10px] text-ink-400"><AtSign className="h-2.5 w-2.5" /> public link</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-ink-50/40 px-5 py-3">
                <p className="text-[9.5px] text-ink-400">A representative slice — not the full database.</p>
                <p className="text-[9.5px] text-ink-400">Domain MX checks are run separately; patterns are never presented as verified.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="safety" className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
          <div className="overflow-hidden rounded-3xl bg-ink-950 text-paper">
            <div className="grid gap-10 p-7 sm:p-10 lg:grid-cols-[1.05fr_0.95fr] lg:p-14">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-accent">Guardrails</p>
                <h2 className="display mt-3 text-balance text-[clamp(2.1rem,4vw,3.2rem)] leading-[1.02]">
                  The safest cold-email tool is one that cannot send the cold email.
                </h2>
                <p className="mt-5 max-w-md text-[12.5px] leading-6 text-ink-400">
                  This is a working product, not a spam cannon. The send path takes no recipient argument. It reads the
                  email from your own profile and refuses to use anything else.
                </p>
                <div className="mt-7 flex flex-wrap gap-2 text-[10px]">
                  <span className="rounded-full border border-ink-700 px-3 py-1.5 text-ink-300">No founder email storage</span>
                  <span className="rounded-full border border-ink-700 px-3 py-1.5 text-ink-300">No SMTP probing</span>
                  <span className="rounded-full border border-ink-700 px-3 py-1.5 text-ink-300">No hidden API keys</span>
                  <span className="rounded-full border border-ink-700 px-3 py-1.5 text-ink-300">No dark patterns</span>
                </div>
              </div>
              <div className="space-y-3">
                {[
                  { icon: ShieldCheck, title: 'Test send → your inbox only', body: 'The API always resolves the recipient from your profile. Without SMTP, a real .eml file is written to data/outbox.' },
                  { icon: AtSign, title: 'Email routes are hypotheses', body: 'MX records only prove a domain accepts mail. Pattern candidates are labelled “unverified” until a real verifier says otherwise.' },
                  { icon: BookOpen, title: 'Nothing invented', body: 'The composer only uses facts in the curated database and your own profile. If the evidence is thin, the copy says less.' },
                ].map((item) => (
                  <div key={item.title} className="flex gap-3 rounded-xl border border-ink-800 bg-ink-900/60 p-4">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-ink-800 text-accent">
                      <item.icon className="h-4 w-4" strokeWidth={1.8} />
                    </span>
                    <div>
                      <p className="text-[11.5px] font-semibold text-ink-100">{item.title}</p>
                      <p className="mt-1 text-[10.5px] leading-5 text-ink-400">{item.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 pb-24 sm:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-line bg-surface px-6 py-12 text-center shadow-card sm:px-12 sm:py-16">
            <div className="absolute -left-16 -top-20 h-56 w-56 rounded-full bg-accent/10 blur-3xl" />
            <div className="absolute -bottom-24 -right-16 h-64 w-64 rounded-full bg-sage/10 blur-3xl" />
            <div className="relative">
              <p className="label-eyebrow">Ready when you are</p>
              <h2 className="display mx-auto mt-3 max-w-2xl text-balance text-[clamp(2.2rem,5vw,3.8rem)] leading-[0.98] text-ink-950">
                Find the founders who already share a page of your story.
              </h2>
              <p className="mx-auto mt-4 max-w-md text-[12.5px] leading-6 text-ink-500">
                Start with the sample profile to see the whole flow, or bring your own CV. Everything stays local.
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Button variant="dark" size="lg" onClick={handleDemo} loading={opening} icon={<Sparkles className="h-4 w-4 text-accent" />}>
                  Open the demo workspace
                </Button>
                <Link to="/onboarding" className={buttonStyles({ variant: 'secondary', size: 'lg' })}>
                  Build my profile
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              {bootstrap ? (
                <p className="mt-4 text-[10px] text-ink-400">
                  Current workspace: {bootstrap.profile.name} · {bootstrap.isDemo ? 'demo profile' : 'your profile'}
                </p>
              ) : null}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-surface/50">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-8 sm:px-8 md:flex-row md:items-center md:justify-between">
          <div>
            <Wordmark />
            <p className="mt-2 max-w-xs text-[10.5px] leading-5 text-ink-400">
              A working cold-emailing tool for Proofr's founding full-stack internship assignment. Built frugally, sourced carefully.
            </p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-[10.5px] text-ink-500">
            <Link to="/onboarding" className="hover:text-ink-900">Build a profile</Link>
            <Link to="/app" className="hover:text-ink-900">Workspace</Link>
            <Link to="/app/method" className="hover:text-ink-900">Method</Link>
            <a href="https://tally.so/r/KplXXz" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-ink-900">
              Submission form <ArrowUpRight className="h-2.5 w-2.5" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
