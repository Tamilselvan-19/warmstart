import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Building2,
  Check,
  ChevronRight,
  Compass,
  Database,
  FileText,
  Inbox,
  MapPin,
  PenLine,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { FounderListItem, OutreachItem } from '../../shared/types';
import { useApp } from '../context/AppContext';
import { api, apiErrorMessage } from '../lib/api';
import { Avatar, Badge, Button, Card, PageLoader, ProgressBar, ScoreRing, buttonStyles, cn } from '../components/ui';
import { MatchReasons } from '../components/match';
import { StatusBadge } from '../components/email';
import { bandLabel, bandTone, firstName, timeAgo } from '../lib/format';

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function todayLabel(): string {
  return new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
}

export function Dashboard() {
  const { bootstrap, toast } = useApp();
  const navigate = useNavigate();
  const [top, setTop] = useState<FounderListItem[]>([]);
  const [topLoading, setTopLoading] = useState(true);
  const [topError, setTopError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setTopLoading(true);
    const params = new URLSearchParams({ limit: '3' });
    api
      .founders(params)
      .then((data) => {
        if (!alive) return;
        setTop(data.items);
        setTopError(null);
      })
      .catch((error) => {
        if (alive) setTopError(apiErrorMessage(error));
      })
      .finally(() => {
        if (alive) setTopLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [bootstrap?.profile.id]);

  if (!bootstrap) return <PageLoader />;
  const { profile, stats, coverage, isDemo } = bootstrap;
  const maxSector = Math.max(1, ...stats.sectors.map((sector) => sector.count));

  const toggleSaved = async (item: FounderListItem) => {
    setSavingId(item.founder.id);
    try {
      const result = await api.toggleSaved(item.founder.id);
      setTop((current) => current.map((entry) => (entry.founder.id === item.founder.id ? { ...entry, saved: result.saved } : entry)));
      toast(result.saved ? 'Saved to your shortlist' : 'Removed from saved', {
        message: result.saved ? `${item.founder.name} is now in your saved founders.` : `${item.founder.name} was removed from saved founders.`,
        tone: 'success',
      });
    } catch (error) {
      toast('Could not update saved founder', { message: apiErrorMessage(error), tone: 'error' });
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-eyebrow">{todayLabel()}</p>
          <h1 className="display mt-2 text-[clamp(2rem,3.6vw,3.1rem)] leading-[1.02] text-ink-950">
            {greeting()}, {firstName(profile.name)}.
          </h1>
          <p className="mt-2 text-[12.5px] text-ink-500">
            {isDemo ? 'You are in the demo workspace. Every action is safe to try.' : 'Your workspace is live. Everything stays on this machine.'}
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/app/discover" className={buttonStyles({ variant: 'primary' })}>
            <Compass className="h-4 w-4" />
            Find warm matches
          </Link>
          <Link to="/app/outreach" className={buttonStyles({ variant: 'secondary' })}>
            <Send className="h-4 w-4" />
            Outreach
          </Link>
        </div>
      </div>

      <section className="relative overflow-hidden rounded-2xl bg-ink-950 p-6 text-paper shadow-lift sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-accent/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-sage/20 blur-3xl" />
        <div className="relative grid gap-7 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-ink-700 bg-ink-900/70 px-2.5 py-1 text-[9.5px] font-medium uppercase tracking-[0.14em] text-ink-300">
              <Sparkles className="h-3 w-3 text-accent" />
              Your warm start
            </span>
            <h2 className="display mt-4 max-w-xl text-balance text-[clamp(1.9rem,3.2vw,2.8rem)] leading-[1.02]">
              {stats.strongMatches > 0 ? (
                <>
                  {stats.strongMatches} founder{stats.strongMatches === 1 ? '' : 's'} already share a page of your story.
                </>
              ) : (
                <>Your next introduction starts with one honest overlap.</>
              )}
            </h2>
            <p className="mt-3 max-w-lg text-[11.5px] leading-6 text-ink-400">
              Ranked on education, past companies, craft, sector, city and stage. Open any score to see exactly which signal
              earned it — no hidden ranking.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Link to="/app/discover?band=strong" className={buttonStyles({ variant: 'primary', size: 'sm' })}>
                See strong matches
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link to="/app/method" className={buttonStyles({ variant: 'ghost', size: 'sm', className: 'text-ink-300 hover:bg-ink-800 hover:text-paper' })}>
                How ranking works
              </Link>
            </div>
          </div>
          <div className="rounded-xl border border-ink-700/80 bg-ink-900/70 p-4 backdrop-blur">
            <div className="flex items-center justify-between">
              <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-ink-400">Shortlist health</p>
              <Badge tone="sage" className="border border-sage/30 bg-sage/20 text-[#a7d4bb]">{stats.strongMatches} strong</Badge>
            </div>
            <div className="mt-4 space-y-3">
              {[
                { label: 'Strong matches', value: stats.strongMatches, total: stats.totalFounders, tone: 'sage' as const },
                { label: 'Saved founders', value: stats.saved, total: stats.totalFounders, tone: 'accent' as const },
                { label: 'Drafts in progress', value: stats.drafts, total: Math.max(stats.drafts, 5), tone: 'sky' as const },
              ].map((row) => (
                <div key={row.label}>
                  <div className="mb-1 flex items-center justify-between text-[10px]">
                    <span className="text-ink-300">{row.label}</span>
                    <span className="tabular text-ink-200">{row.value}<span className="text-ink-500"> / {row.total}</span></span>
                  </div>
                  <ProgressBar value={(row.value / Math.max(1, row.total)) * 100} tone={row.tone} className="bg-ink-700" />
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-2 border-t border-ink-800 pt-3 text-[9.5px] text-ink-400">
              <ShieldCheck className="h-3 w-3 text-[#9ED3B7]" />
              Test sends only ever reach {profile.email}
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Strong matches', value: stats.strongMatches, icon: Compass, note: `of ${stats.totalFounders} founders`, tone: 'sage' },
          { label: 'Saved', value: stats.saved, icon: Bookmark, note: 'your shortlist', tone: 'accent' },
          { label: 'Drafts', value: stats.drafts, icon: PenLine, note: 'ready to review', tone: 'sky' },
          { label: 'Reply rate', value: `${stats.replyRate}%`, icon: TrendingUp, note: `${stats.testSends} test send${stats.testSends === 1 ? '' : 's'} logged`, tone: 'gold' },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-ink-400">{stat.label}</p>
                  <p className="mt-2 display text-[2rem] leading-none text-ink-950">{stat.value}</p>
                  <p className="mt-1.5 text-[10px] text-ink-400">{stat.note}</p>
                </div>
                <span
                  className={cn(
                    'grid h-8 w-8 place-items-center rounded-lg',
                    stat.tone === 'sage' ? 'bg-sage-soft text-sage-dark' : stat.tone === 'accent' ? 'bg-accent-soft text-accent-ink' : stat.tone === 'sky' ? 'bg-sky-soft text-[#2b536e]' : 'bg-gold-soft text-[#71500a]',
                  )}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.8} />
                </span>
              </div>
            </Card>
          );
        })}
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
        <div className="space-y-6">
          <Card className="overflow-hidden p-0">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-ink-400">Today's shortlist</p>
                <h2 className="mt-1 text-[14px] font-semibold text-ink-900">The warmest overlaps in the database</h2>
              </div>
              <Link to="/app/discover" className="inline-flex items-center gap-1 text-[10.5px] font-medium text-ink-500 transition-colors hover:text-accent-ink">
                View all <ChevronRight className="h-3 w-3" />
              </Link>
            </div>
            {topLoading ? (
              <div className="p-6"><PageLoader label="Ranking founders…" /></div>
            ) : topError ? (
              <div className="p-6 text-[11.5px] text-accent-ink">{topError}</div>
            ) : (
              <div className="divide-y divide-line/70">
                {top.map((item) => (
                  <div key={item.founder.id} className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-ink-50/50">
                    <ScoreRing score={item.match.score} size={48} />
                    <Avatar name={item.founder.name} size="md" />
                    <div className="min-w-0 flex-1">
                      <Link to={`/app/founders/${item.founder.id}`} className="truncate text-[13px] font-semibold text-ink-900 hover:text-accent-ink">
                        {item.founder.name}
                      </Link>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10.5px] text-ink-400">
                        <span className="text-ink-600">{item.founder.role}</span>
                        <span>·</span>
                        <span>{item.founder.startup.name}</span>
                        <span>·</span>
                        <span>{item.founder.startup.sector}</span>
                      </p>
                      <MatchReasons reasons={item.match.reasons} max={2} compact className="mt-1.5" />
                    </div>
                    <div className="hidden items-center gap-1.5 sm:flex">
                      <Badge tone={bandTone(item.match.band)} className="hidden md:inline-flex">{bandLabel(item.match.band)}</Badge>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => void toggleSaved(item)}
                        loading={savingId === item.founder.id}
                        aria-label={item.saved ? 'Remove from saved' : 'Save founder'}
                        title={item.saved ? 'Remove from saved' : 'Save founder'}
                      >
                        <Bookmark className={cn('h-3.5 w-3.5', item.saved && 'fill-sage text-sage')} />
                      </Button>
                      <Button size="sm" variant="primary" onClick={() => navigate(`/app/compose/${item.founder.id}`)}>Draft</Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="border-t border-line bg-ink-50/50 px-5 py-2.5 text-[9.5px] text-ink-400">
              Scores are deterministic. Change your facts or preferences and the list changes with you.
            </div>
          </Card>

          <Card className="overflow-hidden p-0">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-ink-400">Outreach pulse</p>
                <h2 className="mt-1 text-[14px] font-semibold text-ink-900">What happened recently</h2>
              </div>
              <Link to="/app/outreach" className="inline-flex items-center gap-1 text-[10.5px] font-medium text-ink-500 transition-colors hover:text-accent-ink">
                Open pipeline <ChevronRight className="h-3 w-3" />
              </Link>
            </div>
            {stats.recent.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-10 text-center">
                <Inbox className="h-7 w-7 text-ink-300" />
                <p className="mt-3 text-[12px] font-medium text-ink-700">No outreach yet</p>
                <p className="mt-1 max-w-xs text-[10.5px] leading-5 text-ink-400">Generate a draft for a saved founder and run a safe test send to yourself.</p>
                <Link to="/app/discover" className={buttonStyles({ variant: 'secondary', size: 'sm', className: 'mt-3' })}>Find a founder</Link>
              </div>
            ) : (
              <div className="divide-y divide-line/70">
                {stats.recent.map((item: OutreachItem) => (
                  <Link key={item.id} to={`/app/compose/email/${item.id}`} className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-ink-50/50">
                    <Avatar name={item.founder.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11.5px] font-medium text-ink-800">{item.founder.name} <span className="font-normal text-ink-400">· {item.founder.startup.name}</span></p>
                      <p className="mt-0.5 truncate text-[10px] text-ink-400">{item.subject}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <StatusBadge status={item.status} />
                      <span className="text-[9px] text-ink-400">{timeAgo(item.updatedAt)}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-ink-400">Your signal</p>
                <h2 className="mt-1 text-[14px] font-semibold text-ink-900">{profile.headline || 'Your profile'}</h2>
              </div>
              <Link to="/app/settings" className="text-[10px] font-medium text-ink-400 hover:text-accent-ink">Edit</Link>
            </div>
            <p className="mt-2 text-[11px] leading-5 text-ink-500">{profile.answers.superpower || 'Add a superpower to sharpen your signal.'}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {profile.answers.sectors.slice(0, 5).map((sector) => <Badge key={sector} tone="accent">{sector}</Badge>)}
              {profile.answers.sectors.length > 5 ? <Badge tone="outline">+{profile.answers.sectors.length - 5}</Badge> : null}
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-3.5">
              {[
                { value: profile.facts.filter((fact) => fact.type === 'education').length, label: 'schools' },
                { value: profile.facts.filter((fact) => fact.type === 'company').length, label: 'companies' },
                { value: profile.facts.filter((fact) => fact.type === 'skill').length, label: 'skills' },
              ].map((count) => (
                <div key={count.label} className="text-center">
                  <p className="display text-xl text-ink-950">{count.value}</p>
                  <p className="text-[9px] uppercase tracking-[0.1em] text-ink-400">{count.label}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-2 rounded-lg bg-ink-50 px-3 py-2">
              <MapPin className="h-3.5 w-3.5 text-ink-400" />
              <span className="text-[10.5px] text-ink-500">{profile.answers.locations.join(' · ') || profile.location || 'No cities set'}</span>
            </div>
            <Link to="/app/settings" className="mt-3 inline-flex items-center gap-1 text-[10.5px] font-medium text-accent-ink hover:underline">
              Open profile settings <ArrowUpRight className="h-3 w-3" />
            </Link>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-ink-400">Database coverage</p>
                <h2 className="mt-1 text-[14px] font-semibold text-ink-900">{coverage.startups} startups · {coverage.founders} founders</h2>
              </div>
              <Database className="h-4 w-4 text-ink-400" />
            </div>
            <div className="mt-4 space-y-3">
              {[
                { label: 'Education coverage', value: coverage.educationCoverage, tone: 'sage' as const },
                { label: 'Past-company coverage', value: coverage.companyCoverage, tone: 'sky' as const },
                { label: 'Public email coverage', value: coverage.publicEmailCoverage, tone: 'gold' as const },
              ].map((row) => (
                <div key={row.label}>
                  <div className="mb-1 flex items-center justify-between text-[10px]">
                    <span className="text-ink-500">{row.label}</span>
                    <span className="tabular font-medium text-ink-700">{row.value}%</span>
                  </div>
                  <ProgressBar value={row.value} tone={row.tone} />
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-3.5 text-[9.5px] text-ink-400">
              <span className="inline-flex items-center gap-1"><FileText className="h-2.5 w-2.5" /> {coverage.sources} sources</span>
              <span className="inline-flex items-center gap-1"><Check className="h-2.5 w-2.5 text-sage" /> {coverage.domainsMxChecked} domains MX-checked</span>
            </div>
            <Link to="/app/database" className={buttonStyles({ variant: 'secondary', size: 'sm', className: 'mt-3 w-full' })}>
              Inspect the data
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          </Card>

          <div className="rounded-xl border border-line bg-surface/60 p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-400">A small reminder</p>
            <p className="mt-1.5 text-[10.5px] leading-5 text-ink-500">
              Warmstart is a drafting and tracking tool, not an email cannon. It stores no founder inboxes and cannot send to one.
            </p>
            <Link to="/app/method" className="mt-2 inline-flex items-center gap-1 text-[10px] font-medium text-sage-dark hover:underline">
              <ShieldCheck className="h-3 w-3" /> Read the guardrails
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
