import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  AtSign,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Database,
  ExternalLink,
  Filter,
  Globe2,
  GraduationCap,
  Link2,
  Mail,
  MapPin,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import type { DataCoverage, EmailReport, Founder, Startup } from '../../shared/types';
import { api, apiErrorMessage } from '../lib/api';
import { useApp } from '../context/AppContext';
import { Avatar, Badge, Button, Card, PageLoader, ProgressBar, Select, cn } from '../components/ui';
import { SourceLinks } from '../components/email';
import { bandLabel } from '../lib/format';

type Tab = 'startups' | 'founders';

export function DatabasePage() {
  const { bootstrap, toast } = useApp();
  const [startups, setStartups] = useState<Startup[]>([]);
  const [coverage, setCoverage] = useState<DataCoverage | null>(bootstrap?.coverage || null);
  const [report, setReport] = useState<EmailReport | null>(null);
  const [reportHint, setReportHint] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('startups');
  const [search, setSearch] = useState('');
  const [sector, setSector] = useState('');

  useEffect(() => {
    let alive = true;
    Promise.all([api.startups(), api.emailReport().catch(() => ({ report: null, hint: 'Could not load the email report.' }))])
      .then(([data, reportData]) => {
        if (!alive) return;
        setStartups(data.items);
        setCoverage(data.coverage);
        setReport(reportData.report);
        setReportHint(reportData.hint);
      })
      .catch((loadError) => {
        if (alive) setError(apiErrorMessage(loadError));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const sectors = useMemo(() => Array.from(new Set(startups.map((startup) => startup.sector))).sort(), [startups]);

  const filteredStartups = useMemo(() => {
    const query = search.trim().toLowerCase();
    return startups.filter((startup) => {
      if (sector && startup.sector !== sector) return false;
      if (!query) return true;
      return [startup.name, startup.sector, startup.subsector, startup.location, startup.description, ...(startup.founders || []).map((founder) => founder.name)]
        .join(' ')
        .toLowerCase()
        .includes(query);
    });
  }, [startups, search, sector]);

  const founders = useMemo(
    () =>
      startups
        .flatMap((startup) => (startup.founders || []).map((founder) => ({ founder, startup })))
        .filter(({ founder, startup }) => {
          if (sector && startup.sector !== sector) return false;
          const query = search.trim().toLowerCase();
          if (!query) return true;
          return [founder.name, founder.role, founder.bio, startup.name, ...founder.education, ...founder.pastCompanies, ...founder.skills, ...founder.interests]
            .join(' ')
            .toLowerCase()
            .includes(query);
        })
        .sort((a, b) => a.founder.name.localeCompare(b.founder.name)),
    [startups, search, sector],
  );

  const founderCount = startups.reduce((total, startup) => total + (startup.founders?.length || 0), 0);
  const sourceCount = coverage?.sources || 0;

  if (loading) return <PageLoader label="Opening the curated database…" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-eyebrow">Database</p>
          <h1 className="display mt-2 text-[clamp(2rem,3.6vw,3.1rem)] leading-[1.02] text-ink-950">The evidence drawer.</h1>
          <p className="mt-2 max-w-2xl text-[13px] leading-6 text-ink-500">
            Every company and founder used by the matcher, with public sources attached. This is the whole dataset —
            no hidden enrichment layer and no stored founder inboxes.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone="sage" dot>{founderCount} founders</Badge>
          <Badge tone="outline">{startups.length} startups</Badge>
          <Badge tone="outline">{sourceCount} sources</Badge>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Education coverage', value: coverage?.educationCoverage || 0, icon: GraduationCap, tone: 'sage' as const },
          { label: 'Company coverage', value: coverage?.companyCoverage || 0, icon: Building2, tone: 'sky' as const },
          { label: 'Public email coverage', value: coverage?.publicEmailCoverage || 0, icon: Mail, tone: 'gold' as const },
          { label: 'Domains MX-checked', value: coverage?.domainsMxChecked || 0, icon: Globe2, tone: 'accent' as const, raw: true },
        ].map((item) => (
          <Card key={item.label} className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-ink-400">{item.label}</p>
                <p className="display mt-2 text-[1.9rem] leading-none text-ink-950">{item.raw ? item.value : `${item.value}%`}</p>
              </div>
              <item.icon className={cn('h-4 w-4', item.tone === 'sage' ? 'text-sage' : item.tone === 'sky' ? 'text-sky' : item.tone === 'gold' ? 'text-gold' : 'text-accent')} />
            </div>
            {!item.raw ? <ProgressBar value={item.value} tone={item.tone} className="mt-3" /> : null}
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden p-0">
        <div className="flex flex-col gap-3 border-b border-line px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex rounded-lg border border-line bg-ink-50/60 p-0.5">
            {[
              { value: 'startups' as const, label: 'Startups', count: startups.length },
              { value: 'founders' as const, label: 'Founders', count: founderCount },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setTab(option.value)}
                className={cn(
                  'focus-ring inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-medium transition-colors',
                  tab === option.value ? 'bg-surface text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-800',
                )}
              >
                {option.label}
                <span className="tabular text-[9px] text-ink-400">{option.count}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative min-w-0 sm:w-[290px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={tab === 'startups' ? 'Search startups, sectors, cities…' : 'Search founders, schools, companies…'}
                className="h-9 w-full rounded-lg border border-line bg-surface pl-8 pr-3 text-[11.5px] text-ink-800 placeholder:text-ink-400 focus:border-accent/40 focus:outline-none focus:ring-2 focus:ring-accent/10"
                aria-label="Search database"
              />
            </div>
            <Select value={sector} onChange={(event) => setSector(event.target.value)} className="h-9 w-full text-[11.5px] sm:w-[150px]" aria-label="Filter by sector">
              <option value="">All sectors</option>
              {sectors.map((item) => <option key={item} value={item}>{item}</option>)}
            </Select>
          </div>
        </div>

        {error ? (
          <div className="px-5 py-8 text-center text-[11.5px] text-accent-ink">{error}</div>
        ) : tab === 'startups' ? (
          <div className="grid gap-px bg-line/70 sm:grid-cols-2 xl:grid-cols-3">
            {filteredStartups.map((startup) => (
              <article key={startup.id} className="bg-surface p-4 transition-colors hover:bg-ink-50/40">
                <div className="flex items-start gap-3">
                  <Avatar name={startup.name} size="md" square />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="truncate text-[13px] font-semibold text-ink-900">{startup.name}</h2>
                      <a href={startup.website} target="_blank" rel="noreferrer" className="shrink-0 text-ink-300 hover:text-accent-ink" aria-label={`Visit ${startup.name}`}>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                    <p className="mt-0.5 text-[9.5px] text-ink-400">{startup.subsector}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      <Badge tone="outline">{startup.stage}</Badge>
                      <Badge tone="outline"><MapPin className="h-2.5 w-2.5" />{startup.location}</Badge>
                    </div>
                  </div>
                </div>
                <p className="mt-2.5 line-clamp-2 text-[10.5px] leading-5 text-ink-500">{startup.description}</p>
                <div className="mt-2.5 border-t border-line/70 pt-2">
                  <p className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-ink-400">Founders</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {(startup.founders || []).map((founder) => (
                      <Link key={founder.id} to={`/app/founders/${founder.id}`} className="inline-flex items-center gap-1 rounded-full bg-ink-100 px-2 py-0.5 text-[9.5px] text-ink-600 transition-colors hover:bg-ink-950 hover:text-paper">
                        {founder.name}
                        <ArrowUpRight className="h-2 w-2" />
                      </Link>
                    ))}
                  </div>
                </div>
                <div className="mt-2.5">
                  <SourceLinks sources={startup.sources} />
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left">
              <thead>
                <tr className="border-b border-line bg-ink-50/50 text-[9px] uppercase tracking-[0.1em] text-ink-400">
                  <th className="px-4 py-2.5 font-semibold">Founder</th>
                  <th className="px-4 py-2.5 font-semibold">Startup</th>
                  <th className="px-4 py-2.5 font-semibold">Education</th>
                  <th className="px-4 py-2.5 font-semibold">Past companies</th>
                  <th className="px-4 py-2.5 font-semibold">Sources</th>
                  <th className="px-4 py-2.5 font-semibold">Email</th>
                </tr>
              </thead>
              <tbody>
                {founders.map(({ founder, startup }) => (
                  <tr key={founder.id} className="border-b border-line/70 transition-colors last:border-0 hover:bg-ink-50/50">
                    <td className="px-4 py-2.5">
                      <Link to={`/app/founders/${founder.id}`} className="flex items-center gap-2.5">
                        <Avatar name={founder.name} size="sm" />
                        <div>
                          <p className="text-[11.5px] font-medium text-ink-900 hover:text-accent-ink">{founder.name}</p>
                          <p className="text-[9px] text-ink-400">{founder.role}</p>
                        </div>
                      </Link>
                    </td>
                    <td className="px-4 py-2.5 text-[10.5px] text-ink-600">{startup.name}<span className="block text-[9px] text-ink-400">{startup.sector}</span></td>
                    <td className="max-w-[180px] px-4 py-2.5 text-[10px] text-ink-500">{founder.education.join(' · ') || <span className="text-ink-300">—</span>}</td>
                    <td className="max-w-[200px] px-4 py-2.5 text-[10px] text-ink-500">{founder.pastCompanies.join(' · ') || <span className="text-ink-300">—</span>}</td>
                    <td className="px-4 py-2.5"><Badge tone="outline">{founder.sources.length || startup.sources.length}</Badge></td>
                    <td className="px-4 py-2.5">
                      {founder.publicEmail ? <Badge tone="sage">public</Badge> : <Badge tone="outline">not stored</Badge>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-ink-50/40 px-4 py-2.5">
          <span className="text-[9.5px] text-ink-400">
            {tab === 'startups' ? filteredStartups.length : founders.length} records shown
          </span>
          <span className="text-[9.5px] text-ink-400">Curated snapshot · facts can change · verify before sending</span>
        </div>
      </Card>

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Card className="overflow-hidden p-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5">
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-400">Domain MX report</p>
              <h2 className="mt-1 text-[13px] font-semibold text-ink-900">Can these domains accept mail?</h2>
            </div>
            {report ? (
              <div className="flex gap-1.5">
                <Badge tone="sage">{report.mxValid} valid</Badge>
                <Badge tone={report.mxMissing ? 'accent' : 'outline'}>{report.mxMissing} missing</Badge>
              </div>
            ) : null}
          </div>
          {report ? (
            <div className="max-h-[330px] overflow-auto">
              <table className="w-full text-left">
                <thead className="sticky top-0 bg-surface">
                  <tr className="border-b border-line text-[8.5px] uppercase tracking-[0.1em] text-ink-400">
                    <th className="px-5 py-2 font-semibold">Domain</th>
                    <th className="px-3 py-2 font-semibold">MX</th>
                    <th className="px-3 py-2 font-semibold">Records</th>
                    <th className="px-3 py-2 font-semibold">Checked</th>
                  </tr>
                </thead>
                <tbody>
                  {report.rows.map((row) => (
                    <tr key={row.domain} className="border-b border-line/60 last:border-0">
                      <td className="px-5 py-2 text-[10.5px] font-medium text-ink-700">{row.domain}<span className="ml-1.5 text-[9px] font-normal text-ink-400">{row.startup}</span></td>
                      <td className="px-3 py-2">
                        {row.mxValid ? <span className="inline-flex items-center gap-1 text-[9.5px] text-sage-dark"><CheckCircle2 className="h-3 w-3" /> valid</span> : <span className="inline-flex items-center gap-1 text-[9.5px] text-accent-ink"><XCircle className="h-3 w-3" /> {row.error || 'missing'}</span>}
                      </td>
                      <td className="px-3 py-2 text-[9.5px] tabular text-ink-500">{row.records}</td>
                      <td className="px-3 py-2 text-[9px] text-ink-400">{new Date(row.checkedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-5 py-8 text-center">
              <ShieldAlert className="mx-auto h-6 w-6 text-gold" />
              <p className="mt-2 text-[11.5px] font-medium text-ink-700">No MX report generated yet</p>
              <p className="mx-auto mt-1 max-w-sm text-[10px] leading-5 text-ink-400">
                {reportHint || 'Run npm run verify:emails to check every domain and write data/email-report.json.'}
              </p>
              <code className="mt-2 inline-block rounded bg-ink-100 px-2 py-1 text-[10px] text-ink-600">npm run verify:emails</code>
            </div>
          )}
          <div className="border-t border-line bg-ink-50/40 px-5 py-2.5 text-[9px] leading-4 text-ink-400">
            MX proves the domain accepts mail. It does not prove a person's inbox exists, and it is not a deliverability guarantee.
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-400">What we do with emails</p>
            <div className="mt-3 space-y-3">
              {[
                { icon: BadgeCheck, title: 'We store no founder inboxes', body: 'Founder records have no personal email field. Public generic inboxes may appear as company contact routes.' },
                { icon: ShieldCheck, title: 'We only verify domains', body: 'MX lookups are safe and public. There is no SMTP probing, catch-all guess or mailbox login attempt.' },
                { icon: AtSign, title: 'Patterns are labelled', body: 'Name-pattern candidates are hypotheses with confidence scores. They are never presented as verified addresses.' },
              ].map((item) => (
                <div key={item.title} className="flex gap-2.5">
                  <item.icon className="mt-0.5 h-4 w-4 shrink-0 text-sage" />
                  <div>
                    <p className="text-[11px] font-medium text-ink-800">{item.title}</p>
                    <p className="mt-0.5 text-[10px] leading-5 text-ink-400">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <div className="rounded-xl border border-line bg-surface/60 p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-400">A note on scale</p>
            <p className="mt-1.5 text-[10.5px] leading-5 text-ink-500">
              32 startups and 58 founders are enough to prove the flow, not enough to run a real campaign. The methodology
              doc explains how to expand the dataset and what it would cost per 1,000 founders.
            </p>
            <Link to="/app/method" className="mt-2 inline-flex items-center gap-1 text-[10px] font-medium text-accent-ink hover:underline">
              Read the method <ArrowUpRight className="h-2.5 w-2.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
