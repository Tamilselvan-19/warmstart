import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  AtSign,
  Bookmark,
  BookmarkCheck,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Compass,
  ExternalLink,
  FileText,
  Globe2,
  GraduationCap,
  Linkedin,
  Mail,
  MapPin,
  PenLine,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Twitter,
  Users,
  Wand2,
} from 'lucide-react';
import type { EmailFinderResult, FounderDetailResponse } from '../../shared/types';
import { api, apiErrorMessage } from '../lib/api';
import { useApp } from '../context/AppContext';
import { Avatar, Badge, Button, Card, PageLoader, ProgressBar, cn } from '../components/ui';
import { MatchReasons, MatchScoreCard } from '../components/match';
import { EmailFrame, SafetyCallout, SourceLinks, StatusBadge } from '../components/email';
import { bandLabel, bandTone, formatDate, plural, timeAgo } from '../lib/format';

function SectionCard({
  icon: Icon,
  title,
  children,
  action,
  className,
}: {
  icon: typeof Building2;
  title: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn('p-5', className)}>
      <div className="mb-3.5 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-[12px] font-semibold text-ink-900">
          <Icon className="h-3.5 w-3.5 text-ink-400" />
          {title}
        </h2>
        {action}
      </div>
      {children}
    </Card>
  );
}

export function FounderProfile() {
  const { founderId = '' } = useParams();
  const navigate = useNavigate();
  const { toast } = useApp();
  const [data, setData] = useState<FounderDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [finder, setFinder] = useState<EmailFinderResult | null>(null);
  const [finderLoading, setFinderLoading] = useState(false);
  const [finderError, setFinderError] = useState<string | null>(null);
  const [finderOpen, setFinderOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const result = await api.founder(founderId);
      setData(result);
      setError(null);
    } catch (loadError) {
      setError(apiErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [founderId]);

  const toggleSave = async () => {
    if (!data) return;
    setSaving(true);
    try {
      const result = await api.toggleSaved(data.founder.id);
      setData({ ...data, saved: result.saved });
      toast(result.saved ? 'Saved to shortlist' : 'Removed from saved', { message: data.founder.name, tone: 'success' });
    } catch (saveError) {
      toast('Could not update saved founder', { message: apiErrorMessage(saveError), tone: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const findRoutes = async (refresh = false) => {
    if (!data) return;
    setFinderOpen(true);
    setFinderLoading(true);
    setFinderError(null);
    try {
      const result = await api.emailRoutes(data.founder.id, refresh);
      setFinder(result);
    } catch (routeError) {
      setFinderError(apiErrorMessage(routeError));
    } finally {
      setFinderLoading(false);
    }
  };

  if (loading) return <PageLoader label="Opening founder profile…" />;
  if (error || !data) {
    return (
      <div className="mx-auto max-w-xl py-16 text-center">
        <p className="label-eyebrow">Not found</p>
        <h1 className="display mt-2 text-4xl text-ink-950">This profile could not be opened.</h1>
        <p className="mt-2 text-[12.5px] text-ink-500">{error || 'Unknown error.'}</p>
        <Button variant="primary" className="mt-5" onClick={() => navigate('/app/discover')}>Back to discover</Button>
      </div>
    );
  }

  const { founder, match, saved } = data;
  const startup = founder.startup;

  return (
    <div className="space-y-5">
      <Link to="/app/discover" className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-400 transition-colors hover:text-ink-800">
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to ranked founders
      </Link>

      <Card className="relative overflow-hidden p-0">
        <div className="relative h-24 overflow-hidden bg-gradient-to-r from-ink-950 via-ink-900 to-[#3b2a20]">
          <div className="absolute -right-8 top-0 h-40 w-40 rounded-full bg-accent/20 blur-3xl" />
          <div className="absolute inset-x-5 top-4 flex items-center justify-between sm:inset-x-6">
            <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-ink-400">Founder profile</p>
            <p className="text-[9px] font-medium uppercase tracking-[0.16em] text-ink-500">{startup.name}</p>
          </div>
        </div>
        <div className="relative px-5 pb-5 sm:px-6">
          <div className="flex flex-wrap items-start gap-4">
            <Avatar name={founder.name} size="xl" square className="-mt-10 ring-4 ring-surface" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={bandTone(match.band)} dot>{bandLabel(match.band)} · {match.score}</Badge>
                <Badge tone="outline">{startup.stage}</Badge>
                <Badge tone="outline">{startup.sector}</Badge>
              </div>
              <h1 className="display mt-2 text-[clamp(2rem,4vw,3rem)] leading-none text-ink-950">{founder.name}</h1>
              <p className="mt-1.5 text-[12.5px] text-ink-500">
                {founder.role} at <Link to={`/app/founders/${founder.id}`} className="font-medium text-ink-800 hover:text-accent-ink">{startup.name}</Link>
                <span className="mx-1.5 text-ink-300">·</span>
                <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{founder.location || startup.location}</span>
              </p>
            </div>
            <div className="flex flex-wrap gap-2 pb-1">
              <Button variant="secondary" onClick={() => void toggleSave()} loading={saving} icon={saved ? <BookmarkCheck className="h-4 w-4 text-sage" /> : <Bookmark className="h-4 w-4" />}>
                {saved ? 'Saved' : 'Save'}
              </Button>
              <Button variant="primary" onClick={() => navigate(`/app/compose/${founder.id}`)} icon={<PenLine className="h-4 w-4" />}>
                Draft an email
              </Button>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
            <MatchReasons reasons={match.reasons} max={4} />
            <div className="ml-auto flex flex-wrap gap-2">
              {founder.linkedin ? (
                <a href={founder.linkedin} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[10px] text-ink-500 transition-colors hover:border-ink-300 hover:text-ink-800">
                  <Linkedin className="h-3 w-3" /> LinkedIn <ArrowUpRight className="h-2.5 w-2.5 opacity-50" />
                </a>
              ) : null}
              {founder.twitter ? (
                <a href={founder.twitter} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[10px] text-ink-500 transition-colors hover:border-ink-300 hover:text-ink-800">
                  <Twitter className="h-3 w-3" /> X / Twitter <ArrowUpRight className="h-2.5 w-2.5 opacity-50" />
                </a>
              ) : null}
              <a href={startup.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[10px] text-ink-500 transition-colors hover:border-ink-300 hover:text-ink-800">
                <Globe2 className="h-3 w-3" /> Website <ArrowUpRight className="h-2.5 w-2.5 opacity-50" />
              </a>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[1fr_350px]">
        <div className="space-y-5">
          <SectionCard icon={FileText} title="The short version">
            <p className="text-[13px] leading-7 text-ink-700">{founder.bio}</p>
          </SectionCard>

          <SectionCard icon={GraduationCap} title="Background">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-400">Education</p>
                <div className="mt-2 space-y-1.5">
                  {founder.education.length ? founder.education.map((school) => (
                    <p key={school} className="flex items-center gap-1.5 text-[11.5px] text-ink-700"><GraduationCap className="h-3 w-3 text-sage" />{school}</p>
                  )) : <p className="text-[10.5px] text-ink-400">Not listed in public sources.</p>}
                </div>
              </div>
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-400">Past companies</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {founder.pastCompanies.length ? founder.pastCompanies.map((company) => (
                    <Badge key={company} tone="sky">{company}</Badge>
                  )) : <p className="text-[10.5px] text-ink-400">Not listed in public sources.</p>}
                </div>
              </div>
            </div>
            <div className="mt-4 border-t border-line pt-3.5">
              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-400">Craft & interests</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[...founder.skills, ...founder.interests].slice(0, 10).map((tag) => <Badge key={tag} tone="outline">{tag}</Badge>)}
              </div>
            </div>
          </SectionCard>

          <SectionCard icon={Building2} title={`About ${startup.name}`} action={<a href={startup.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] text-ink-400 hover:text-accent-ink">Visit site <ExternalLink className="h-2.5 w-2.5" /></a>}>
            <p className="text-[12.5px] leading-6 text-ink-700">{startup.description}</p>
            <div className="mt-3 rounded-xl border border-accent/15 bg-accent-soft/35 px-3.5 py-3">
              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-accent-ink">Why now</p>
              <p className="mt-1 text-[11px] leading-5 text-ink-600">{startup.whyNow}</p>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <div className="rounded-lg bg-ink-50 px-3 py-2">
                <p className="text-[9px] uppercase tracking-[0.1em] text-ink-400">Conversation hooks</p>
                <ul className="mt-1 space-y-1">
                  {startup.conversationHooks.slice(0, 3).map((hook) => (
                    <li key={hook} className="flex gap-1.5 text-[10px] leading-4 text-ink-600"><span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent" />{hook}</li>
                  ))}
                </ul>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { icon: CalendarDays, label: 'Founded', value: String(startup.founded) },
                  { icon: Users, label: 'Team', value: startup.headcount },
                  { icon: Compass, label: 'Sector', value: startup.sector },
                  { icon: MapPin, label: 'HQ', value: startup.location },
                ].map((item) => (
                  <div key={item.label} className="rounded-lg border border-line/70 px-2.5 py-2">
                    <p className="flex items-center gap-1 text-[8.5px] uppercase tracking-[0.1em] text-ink-400"><item.icon className="h-2.5 w-2.5" />{item.label}</p>
                    <p className="mt-0.5 truncate text-[10.5px] font-medium text-ink-700">{item.value}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <a href={startup.careersUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] font-medium text-ink-500 hover:text-accent-ink">
                Careers page <ArrowUpRight className="h-2.5 w-2.5" />
              </a>
              {startup.publicEmail ? (
                <Badge tone="sage"><Mail className="h-2.5 w-2.5" /> public company inbox</Badge>
              ) : null}
            </div>
          </SectionCard>

          <SectionCard
            icon={AtSign}
            title="Email routes"
            action={
              <Button size="sm" variant={finderOpen ? 'ghost' : 'secondary'} onClick={() => (finder ? setFinderOpen((current) => !current) : void findRoutes())} loading={finderLoading} icon={<Wand2 className="h-3 w-3" />}>
                {finder ? (finderOpen ? 'Hide' : 'Show') : 'Find routes'}
              </Button>
            }
          >
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-ink-400">
              <span className="inline-flex items-center gap-1"><Globe2 className="h-3 w-3" /> {startup.domain}</span>
              <span className="inline-flex items-center gap-1"><ShieldAlert className="h-3 w-3 text-gold" /> patterns are unverified hypotheses</span>
              <span className="inline-flex items-center gap-1"><ShieldCheck className="h-3 w-3 text-sage" /> no SMTP probing</span>
            </div>

            {!finder && !finderLoading ? (
              <div className="mt-3 rounded-xl border border-dashed border-line bg-ink-50/40 px-4 py-4 text-center">
                <p className="text-[11px] leading-5 text-ink-500">
                  Check the domain's MX record, scan public contact pages, and generate common name patterns.
                  Nothing is verified, and nothing is sent.
                </p>
                <Button size="sm" variant="primary" className="mt-3" onClick={() => void findRoutes()} icon={<AtSign className="h-3.5 w-3.5" />}>
                  Check email routes
                </Button>
              </div>
            ) : null}

            {finderLoading ? <div className="mt-3"><PageLoader label="Checking public DNS and contact pages…" /></div> : null}
            {finderError ? <div className="mt-3 rounded-lg border border-accent/25 bg-accent-soft/50 px-3 py-2 text-[10.5px] text-accent-ink">{finderError}</div> : null}

            {finder && finderOpen ? (
              <div className="mt-3 animate-fade-in space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={finder.mx.valid ? 'sage' : 'accent'} dot>{finder.mx.valid ? `MX valid · ${finder.mx.records.length} record${finder.mx.records.length === 1 ? '' : 's'}` : `MX ${finder.mx.error || 'invalid'}`}</Badge>
                  <span className="text-[9.5px] text-ink-400">Checked {timeAgo(finder.checkedAt)}</span>
                  <Button size="sm" variant="ghost" className="ml-auto h-7 px-2 text-[10px]" onClick={() => void findRoutes(true)} loading={finderLoading} icon={<RefreshCw className="h-3 w-3" />}>
                    Refresh
                  </Button>
                </div>

                {finder.mx.records.length ? (
                  <div className="rounded-lg bg-ink-50 px-3 py-2 font-mono text-[9.5px] leading-5 text-ink-500">
                    {finder.mx.records.slice(0, 3).map((record) => <div key={record}>{record}</div>)}
                  </div>
                ) : null}

                <div>
                  <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-400">Candidate patterns</p>
                  <div className="mt-1.5 space-y-1">
                    {finder.candidates.slice(0, 5).map((candidate) => (
                      <div key={candidate.email} className="flex items-center gap-2.5 rounded-lg border border-line/70 bg-surface px-3 py-2">
                        <span className="min-w-0 flex-1 truncate font-mono text-[10px] text-ink-700">{candidate.email}</span>
                        <span className="hidden text-[9px] text-ink-400 sm:block">{candidate.pattern}</span>
                        <div className="flex w-14 items-center gap-1.5">
                          <ProgressBar value={candidate.confidence} tone="gold" className="h-1" />
                          <span className="w-5 text-right text-[9px] tabular text-ink-500">{candidate.confidence}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {finder.publicEmails.length ? (
                  <div>
                    <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-400">Public company inboxes</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {finder.publicEmails.map((email) => (
                        <Badge key={email.email} tone="sky"><AtSign className="h-2.5 w-2.5" />{email.email}</Badge>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="rounded-lg border border-gold/20 bg-gold-soft/35 px-3 py-2.5">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-[#6b5317]">Read before using</p>
                  <ul className="mt-1 space-y-1">
                    {finder.notes.map((note) => <li key={note} className="text-[9.5px] leading-4 text-[#7a6328]">• {note}</li>)}
                  </ul>
                </div>
              </div>
            ) : null}
          </SectionCard>

          {data.emails.length ? (
            <SectionCard icon={Mail} title="Your drafts with this founder" action={<Badge tone="outline">{data.emails.length}</Badge>}>
              <div className="space-y-2">
                {data.emails.map((email) => (
                  <Link
                    key={email.id}
                    to={`/app/compose/email/${email.id}`}
                    className="flex items-center gap-3 rounded-lg border border-line/70 bg-surface px-3.5 py-2.5 transition-colors hover:border-ink-300 hover:bg-ink-50/60"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11.5px] font-medium text-ink-800">{email.subject}</p>
                      <p className="mt-0.5 text-[9.5px] text-ink-400">{email.tone} tone · updated {timeAgo(email.updatedAt)}</p>
                    </div>
                    <StatusBadge status={email.status} />
                    <ChevronRight className="h-3.5 w-3.5 text-ink-300" />
                  </Link>
                ))}
              </div>
            </SectionCard>
          ) : null}
        </div>

        <aside className="space-y-5">
          <MatchScoreCard score={match.score} band={match.band} reasons={match.reasons} breakdown={match.breakdown} />

          <Card className="p-5">
            <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-400">Why this person</p>
            <div className="mt-3 space-y-3">
              {match.reasons.map((reason, index) => (
                <div key={`${reason.type}-${index}`} className="flex gap-2.5">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent-soft text-[9px] font-semibold text-accent-ink">{index + 1}</span>
                  <div>
                    <p className="text-[11.5px] font-medium text-ink-800">{reason.label}</p>
                    <p className="mt-0.5 text-[10px] leading-5 text-ink-500">{reason.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-400">Sources</p>
            <p className="mt-1 text-[10px] leading-5 text-ink-400">Public pages used to build this profile. Facts may drift; verify before a real send.</p>
            <div className="mt-3"><SourceLinks sources={founder.sources.length ? founder.sources : startup.sources} /></div>
            <p className="mt-3 border-t border-line pt-2.5 text-[9px] text-ink-400">Last profile update: {formatDate(founder.id ? new Date().toISOString() : undefined)} · curated snapshot</p>
          </Card>

          <SafetyCallout />

          <Card className="border-ink-900 bg-ink-950 p-5 text-paper">
            <Sparkles className="h-4 w-4 text-accent" />
            <p className="mt-3 text-[12px] font-semibold">Not sure what to say?</p>
            <p className="mt-1 text-[10.5px] leading-5 text-ink-400">
              The composer will use the strongest shared signal and a specific public hook. You can rewrite everything before a test send.
            </p>
            <Button variant="secondary" size="sm" className="mt-3 border-ink-700 bg-ink-900 text-ink-100 hover:bg-ink-800" onClick={() => navigate(`/app/compose/${founder.id}`)}>
              Open the composer
            </Button>
          </Card>
        </aside>
      </div>
    </div>
  );
}
