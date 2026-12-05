import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AtSign,
  BadgeCheck,
  BookOpen,
  Check,
  CheckCircle2,
  Database,
  FileText,
  GraduationCap,
  KeyRound,
  Link2,
  Mail,
  MapPin,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trash2,
  UserRound,
  Wand2,
} from 'lucide-react';
import type { Fact, FactType, ProfileAnswers, Tone } from '../../shared/types';
import { useApp } from '../context/AppContext';
import { api, apiErrorMessage } from '../lib/api';
import { Avatar, Badge, Button, Card, Field, Input, Modal, ProgressBar, Segmented, Select, Textarea, cn } from '../components/ui';
import { SafetyCallout } from '../components/email';
import { Wordmark } from '../components/Logo';

const factStyles: Record<FactType, { icon: typeof GraduationCap; label: string; tone: 'sage' | 'sky' | 'gold' | 'accent' | 'neutral' }> = {
  education: { icon: GraduationCap, label: 'Education', tone: 'sage' },
  company: { icon: Database, label: 'Company', tone: 'sky' },
  skill: { icon: Wand2, label: 'Skill', tone: 'gold' },
  interest: { icon: Sparkles, label: 'Interest', tone: 'accent' },
  achievement: { icon: FileText, label: 'Achievement', tone: 'neutral' },
  location: { icon: MapPin, label: 'Location', tone: 'neutral' },
  project: { icon: Link2, label: 'Project', tone: 'neutral' },
};

function toggle(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

export function Settings() {
  const { bootstrap, setProfile, refresh, toast, openDemo, resetDemo } = useApp();
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetConfirm, setResetConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [basics, setBasics] = useState({
    name: '',
    email: '',
    headline: '',
    location: '',
    linkedin: '',
    website: '',
  });
  const [answers, setAnswers] = useState<ProfileAnswers>({
    superpower: '',
    lookingFor: '',
    sectors: [],
    locations: [],
    stages: [],
    tone: 'warm',
    dealbreaker: '',
  });
  const [facts, setFacts] = useState<Fact[]>([]);
  const [manual, setManual] = useState({ type: 'achievement' as FactType, label: '', detail: '' });

  const profile = bootstrap?.profile;

  useEffect(() => {
    if (!profile) return;
    setBasics({
      name: profile.name,
      email: profile.email,
      headline: profile.headline,
      location: profile.location,
      linkedin: profile.linkedin || '',
      website: profile.website || '',
    });
    setAnswers({
      ...profile.answers,
      sectors: [...profile.answers.sectors],
      locations: [...profile.answers.locations],
      stages: [...profile.answers.stages],
      dealbreaker: profile.answers.dealbreaker || '',
    });
    setFacts(profile.facts);
  }, [profile?.id, profile?.updatedAt]);

  const completeness = useMemo(() => {
    let score = 0;
    if (basics.name.trim()) score += 10;
    if (basics.email.trim()) score += 10;
    if (basics.headline.trim()) score += 10;
    if (basics.location.trim()) score += 5;
    if (answers.superpower.trim()) score += 10;
    if (answers.lookingFor.trim()) score += 10;
    if (answers.sectors.length) score += 15;
    if (answers.locations.length) score += 5;
    if (answers.stages.length) score += 5;
    if (facts.some((fact) => fact.type === 'education')) score += 5;
    if (facts.some((fact) => fact.type === 'company')) score += 5;
    if (facts.some((fact) => fact.type === 'skill')) score += 5;
    if (facts.length >= 6) score += 5;
    return Math.min(100, score);
  }, [basics, answers, facts]);

  if (!bootstrap || !profile) return null;

  const sectors = bootstrap.meta.sectors;
  const locations = Array.from(new Set([...bootstrap.meta.locations, 'Remote', ...answers.locations]));
  const stages = bootstrap.meta.stages;

  const save = async () => {
    setError(null);
    if (!basics.name.trim() || !basics.email.trim()) {
      setError('Name and email are required. The email is the only test-send destination.');
      return;
    }
    setSaving(true);
    try {
      const updated = await api.updateProfile({
        ...basics,
        answers,
        facts: facts.map(({ id, ...fact }) => ({ ...fact, id })),
      });
      setProfile(updated);
      await refresh(true);
      toast('Profile saved', { message: 'Your matches, composer context and email guardrail now use the updated profile.', tone: 'success' });
    } catch (saveError) {
      setError(apiErrorMessage(saveError));
      toast('Profile could not be saved', { message: apiErrorMessage(saveError), tone: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const addFact = () => {
    if (!manual.label.trim()) return;
    setFacts((current) => [
      ...current,
      {
        id: `manual-${Date.now()}`,
        type: manual.type,
        label: manual.label.trim(),
        detail: manual.detail.trim() || 'Added manually',
        source: 'manual',
      },
    ]);
    setManual({ type: 'achievement', label: '', detail: '' });
  };

  const handleDemo = async () => {
    setSwitching(true);
    try {
      await openDemo();
      toast('Demo workspace loaded', { message: 'Your own profile is still saved locally and can be reached by creating a new profile later.', tone: 'success' });
    } finally {
      setSwitching(false);
    }
  };

  const handleReset = async () => {
    if (resetConfirm !== 'RESET') return;
    setResetting(true);
    try {
      await resetDemo();
      setResetOpen(false);
      setResetConfirm('');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-eyebrow">Settings</p>
          <h1 className="display mt-2 text-[clamp(2rem,3.6vw,3.1rem)] leading-[1.02] text-ink-950">Your side of the story.</h1>
          <p className="mt-2 max-w-xl text-[13px] leading-6 text-ink-500">
            Facts, preferences and the send guardrail. Everything here is editable; changes flow straight into ranking and drafting.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden text-[10px] text-ink-400 sm:block">Profile {completeness}% complete</span>
          <Button variant="primary" onClick={() => void save()} loading={saving} icon={<Save className="h-4 w-4" />}>Save changes</Button>
        </div>
      </div>

      {error ? <div className="rounded-xl border border-accent/25 bg-accent-soft/60 px-4 py-3 text-[11.5px] text-accent-ink">{error}</div> : null}

      <div className="grid gap-5 xl:grid-cols-[1fr_330px]">
        <div className="space-y-5">
          <Card className="p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-[12px] font-semibold text-ink-900"><UserRound className="h-3.5 w-3.5 text-ink-400" />Identity</h2>
              <Badge tone={bootstrap.isDemo ? 'gold' : 'sage'}>{bootstrap.isDemo ? 'Demo profile' : 'Your profile'}</Badge>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Name"><Input value={basics.name} onChange={(event) => setBasics({ ...basics, name: event.target.value })} /></Field>
              <Field label="Email" hint="The only address a test send can reach."><Input type="email" value={basics.email} onChange={(event) => setBasics({ ...basics, email: event.target.value })} /></Field>
              <Field label="Headline" className="sm:col-span-2"><Input value={basics.headline} onChange={(event) => setBasics({ ...basics, headline: event.target.value })} placeholder="Product manager · consumer marketplaces" /></Field>
              <Field label="City"><Input value={basics.location} onChange={(event) => setBasics({ ...basics, location: event.target.value })} /></Field>
              <Field label="LinkedIn" optional><Input value={basics.linkedin} onChange={(event) => setBasics({ ...basics, linkedin: event.target.value })} /></Field>
              <Field label="Website" optional className="sm:col-span-2"><Input value={basics.website} onChange={(event) => setBasics({ ...basics, website: event.target.value })} /></Field>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-[12px] font-semibold text-ink-900"><Sparkles className="h-3.5 w-3.5 text-ink-400" />What you are looking for</h2>
            <div className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Superpower" hint="Used sparingly in the composer."><Textarea rows={3} value={answers.superpower} onChange={(event) => setAnswers({ ...answers, superpower: event.target.value })} /></Field>
                <Field label="Looking for" hint="Feeds the email's value line."><Textarea rows={3} value={answers.lookingFor} onChange={(event) => setAnswers({ ...answers, lookingFor: event.target.value })} /></Field>
              </div>
              <div>
                <p className="mb-2 text-[11.5px] font-medium text-ink-700">Sectors</p>
                <div className="flex flex-wrap gap-1.5">
                  {sectors.map((sector) => (
                    <button key={sector} type="button" onClick={() => setAnswers({ ...answers, sectors: toggle(answers.sectors, sector) })} className={cn('focus-ring rounded-full border px-2.5 py-1 text-[10.5px] font-medium transition-colors', answers.sectors.includes(sector) ? 'border-ink-900 bg-ink-950 text-paper' : 'border-line bg-surface text-ink-500 hover:border-ink-300')}>
                      {sector}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="mb-2 text-[11.5px] font-medium text-ink-700">Cities</p>
                  <div className="flex flex-wrap gap-1.5">
                    {locations.map((location) => (
                      <button key={location} type="button" onClick={() => setAnswers({ ...answers, locations: toggle(answers.locations, location) })} className={cn('focus-ring rounded-full border px-2.5 py-1 text-[10.5px] font-medium transition-colors', answers.locations.includes(location) ? 'border-ink-900 bg-ink-950 text-paper' : 'border-line bg-surface text-ink-500 hover:border-ink-300')}>
                        {location}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-[11.5px] font-medium text-ink-700">Stages</p>
                  <div className="flex flex-wrap gap-1.5">
                    {stages.map((stage) => (
                      <button key={stage} type="button" onClick={() => setAnswers({ ...answers, stages: toggle(answers.stages, stage) })} className={cn('focus-ring rounded-full border px-2.5 py-1 text-[10.5px] font-medium transition-colors', answers.stages.includes(stage) ? 'border-ink-900 bg-ink-950 text-paper' : 'border-line bg-surface text-ink-500 hover:border-ink-300')}>
                        {stage}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-[1fr_220px]">
                <Field label="Dealbreaker" optional><Input value={answers.dealbreaker || ''} onChange={(event) => setAnswers({ ...answers, dealbreaker: event.target.value })} placeholder="No pure services roles." /></Field>
                <div>
                  <p className="mb-2 text-[11.5px] font-medium text-ink-700">Default tone</p>
                  <Segmented
                    value={answers.tone}
                    onChange={(tone: Tone) => setAnswers({ ...answers, tone })}
                    options={[
                      { value: 'warm', label: 'Warm' },
                      { value: 'direct', label: 'Direct' },
                      { value: 'curious', label: 'Curious' },
                    ]}
                  />
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-[12px] font-semibold text-ink-900"><GraduationCap className="h-3.5 w-3.5 text-ink-400" />Facts used for matching <Badge tone="outline">{facts.length}</Badge></h2>
              <span className="text-[9.5px] text-ink-400">Editable raw signal</span>
            </div>
            <div className="mt-3 max-h-[360px] space-y-1.5 overflow-auto pr-1">
              {facts.map((fact) => {
                const style = factStyles[fact.type];
                const Icon = style.icon;
                return (
                  <div key={fact.id} className="group flex items-center gap-2.5 rounded-lg border border-line/70 bg-surface px-3 py-2">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-ink-100 text-ink-500"><Icon className="h-3 w-3" /></span>
                    <span className="min-w-0 flex-1 truncate text-[11.5px] text-ink-700">{fact.label}{fact.detail ? <span className="text-ink-400"> · {fact.detail}</span> : null}</span>
                    <Badge tone={style.tone}>{style.label}</Badge>
                    <span className="hidden text-[8.5px] uppercase tracking-[0.08em] text-ink-300 sm:block">{fact.source}</span>
                    <button type="button" onClick={() => setFacts((current) => current.filter((item) => item.id !== fact.id))} className="rounded p-1 text-ink-300 opacity-0 hover:text-accent-ink group-hover:opacity-100" aria-label={`Remove ${fact.label}`}><Trash2 className="h-3 w-3" /></button>
                  </div>
                );
              })}
              {facts.length === 0 ? <p className="rounded-lg border border-dashed border-line px-3 py-4 text-center text-[10.5px] text-ink-400">No facts yet. Matching will be weak.</p> : null}
            </div>
            <div className="mt-3 rounded-xl border border-line bg-ink-50/50 p-3">
              <p className="mb-2 text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-400">Add a fact</p>
              <div className="grid gap-2 sm:grid-cols-[110px_1fr_1fr_auto]">
                <Select value={manual.type} onChange={(event) => setManual({ ...manual, type: event.target.value as FactType })} className="h-9 text-[11.5px]">
                  {Object.entries(factStyles).map(([type, style]) => <option key={type} value={type}>{style.label}</option>)}
                </Select>
                <Input value={manual.label} onChange={(event) => setManual({ ...manual, label: event.target.value })} placeholder="Label (e.g. IIT Delhi)" className="h-9 text-[11.5px]" />
                <Input value={manual.detail} onChange={(event) => setManual({ ...manual, detail: event.target.value })} placeholder="Detail (optional)" className="h-9 text-[11.5px]" />
                <Button size="sm" variant="secondary" onClick={addFact} disabled={!manual.label.trim()} icon={<Plus className="h-3.5 w-3.5" />}>Add</Button>
              </div>
            </div>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center gap-3">
              <Avatar name={profile.name} size="lg" />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-ink-900">{profile.name}</p>
                <p className="truncate text-[10px] text-ink-400">{profile.headline}</p>
                <p className="mt-0.5 truncate text-[9.5px] text-ink-400">{profile.email}</p>
              </div>
            </div>
            <div className="mt-4">
              <div className="mb-1 flex items-center justify-between text-[10px]"><span className="text-ink-500">Profile completeness</span><span className="font-semibold text-ink-700">{completeness}%</span></div>
              <ProgressBar value={completeness} tone={completeness >= 80 ? 'sage' : completeness >= 50 ? 'sky' : 'gold'} />
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {answers.sectors.slice(0, 5).map((sector) => <Badge key={sector} tone="accent">{sector}</Badge>)}
            </div>
          </Card>

          <Card className="overflow-hidden p-0">
            <div className="border-b border-line px-5 py-3.5">
              <h2 className="flex items-center gap-2 text-[12px] font-semibold text-ink-900"><Mail className="h-3.5 w-3.5 text-ink-400" />Mail & test sending</h2>
            </div>
            <div className="p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] uppercase tracking-[0.1em] text-ink-400">Mode</span>
                <Badge tone={bootstrap.mail.mode === 'smtp' ? 'sage' : 'gold'} dot>{bootstrap.mail.mode === 'smtp' ? 'SMTP configured' : 'Simulated .eml'}</Badge>
              </div>
              <div className="mt-3 space-y-2 text-[10px] text-ink-500">
                <p className="flex items-start gap-1.5"><ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-sage" /> Recipient is always your profile email: <strong className="font-medium text-ink-700">{profile.email}</strong></p>
                <p className="flex items-start gap-1.5"><KeyRound className="mt-0.5 h-3 w-3 shrink-0 text-ink-400" /> No API keys. SMTP is optional and read from local env.</p>
              </div>
              {bootstrap.mail.mode === 'simulated' ? (
                <div className="mt-3 rounded-lg bg-ink-950 p-3 text-ink-200">
                  <p className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-400"><Terminal className="h-2.5 w-2.5" />.env (optional)</p>
                  <pre className="mt-1.5 overflow-x-auto text-[9px] leading-4 text-ink-300">{`SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=you@gmail.com
SMTP_PASS=app-password
MAIL_FROM=you@gmail.com`}</pre>
                </div>
              ) : null}
              <p className="mt-3 text-[9px] leading-4 text-ink-400">
                Without SMTP, a real .eml file is written to <code className="rounded bg-ink-100 px-1 py-0.5 text-[8.5px]">data/outbox</code>. The guardrail does not weaken when SMTP is added.
              </p>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-[12px] font-semibold text-ink-900"><Database className="h-3.5 w-3.5 text-ink-400" />Workspace</h2>
            <div className="mt-3 space-y-2">
              <Button variant="secondary" size="sm" className="w-full justify-start" onClick={() => void handleDemo()} loading={switching} icon={<Sparkles className="h-3.5 w-3.5 text-accent" />}>
                Open the demo workspace
              </Button>
              <Button variant="secondary" size="sm" className="w-full justify-start" onClick={() => setResetOpen(true)} icon={<RotateCcw className="h-3.5 w-3.5" />}>
                Reset demo data
              </Button>
              <a href="/api/outreach/export.csv" className="inline-flex h-8 w-full items-center justify-start gap-1.5 rounded-lg px-3 text-[12.5px] font-medium text-ink-600 transition-colors hover:bg-ink-100">
                <FileText className="h-3.5 w-3.5" />
                Export outreach CSV
              </a>
            </div>
            <p className="mt-2 border-t border-line pt-2.5 text-[9px] leading-4 text-ink-400">
              Reset restores the demo profile, sample drafts, saves and events. Your own profile is a separate record and is not deleted.
            </p>
          </Card>

          <SafetyCallout />

          <div className="rounded-xl border border-line bg-surface/60 p-4">
            <Wordmark />
            <p className="mt-2 text-[9.5px] leading-5 text-ink-400">
              Built for Proofr's founding full-stack internship assignment · December 2026. Vite, React, Express, SQLite.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Link to="/app/method" className="inline-flex items-center gap-1 text-[9.5px] font-medium text-accent-ink hover:underline"><BookOpen className="h-2.5 w-2.5" />Method</Link>
              <a href="https://tally.so/r/KplXXz" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[9.5px] font-medium text-ink-500 hover:text-ink-900"><CheckCircle2 className="h-2.5 w-2.5" />Submission form</a>
            </div>
          </div>
        </aside>
      </div>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset the demo workspace?"
        description="This deletes demo drafts, events, saves and profile edits, then restores the original sample. Your own profile is not affected."
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setResetOpen(false)} disabled={resetting}>Cancel</Button>
            <Button variant="danger" onClick={() => void handleReset()} loading={resetting} disabled={resetConfirm !== 'RESET'} icon={<RotateCcw className="h-4 w-4" />}>
              Reset demo
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="flex items-start gap-2 rounded-xl border border-gold/20 bg-gold-soft/40 px-4 py-3">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
            <p className="text-[10px] leading-5 text-[#6b5317]">This cannot be undone. You will be switched back to the demo profile afterward.</p>
          </div>
          <Field label="Type RESET to confirm">
            <Input value={resetConfirm} onChange={(event) => setResetConfirm(event.target.value)} placeholder="RESET" />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
