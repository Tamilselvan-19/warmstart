import { useMemo, useRef, useState, type DragEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  Check,
  Compass,
  FileText,
  GraduationCap,
  Lightbulb,
  Loader2,
  MapPin,
  Plus,
  Rocket,
  Sparkles,
  Trash2,
  UploadCloud,
  UserRound,
  Wand2,
} from 'lucide-react';
import type { Fact, FactType, Tone } from '../../shared/types';
import { useApp } from '../context/AppContext';
import { api, apiErrorMessage } from '../lib/api';
import { Avatar, Badge, Button, Card, Field, Input, ProgressBar, Select, Textarea, cn } from '../components/ui';
import { Wordmark } from '../components/Logo';

const STEPS = ['You', 'Your CV', 'Preferences', 'Review'];

const factStyles: Record<FactType, { icon: typeof GraduationCap; label: string; tone: 'sage' | 'sky' | 'gold' | 'accent' | 'neutral' }> = {
  education: { icon: GraduationCap, label: 'Education', tone: 'sage' },
  company: { icon: Building2, label: 'Company', tone: 'sky' },
  skill: { icon: Wand2, label: 'Skill', tone: 'gold' },
  interest: { icon: Compass, label: 'Interest', tone: 'accent' },
  achievement: { icon: Sparkles, label: 'Achievement', tone: 'neutral' },
  location: { icon: MapPin, label: 'Location', tone: 'neutral' },
  project: { icon: FileText, label: 'Project', tone: 'neutral' },
};

const toneOptions: { value: Tone; title: string; description: string }[] = [
  { value: 'warm', title: 'Warm', description: 'Curious, human, a little more context. The default.' },
  { value: 'direct', title: 'Direct', description: 'Short sentences, one ask. For busy operators.' },
  { value: 'curious', title: 'Curious', description: 'Leads with a real question about the product.' },
];

const stageFallback = ['Pre-seed', 'Seed', 'Series A', 'Series B', 'Growth', 'Public'];
const locationFallback = ['Bengaluru', 'Mumbai', 'Delhi NCR', 'Gurugram', 'Pune', 'Hyderabad', 'Chennai', 'Remote'];
const sectorFallback = ['Fintech', 'Consumer internet', 'B2B commerce', 'SaaS', 'AI', 'Developer tools', 'Health', 'Climate'];

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

function toggle(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'focus-ring inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11.5px] font-medium transition-all',
        active
          ? 'border-ink-900 bg-ink-950 text-paper shadow-sm'
          : 'border-line bg-surface text-ink-500 hover:border-ink-300 hover:text-ink-800',
      )}
      aria-pressed={active}
    >
      {active ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
      {children}
    </button>
  );
}

export function Onboarding() {
  const { bootstrap, refresh, openDemo, toast } = useApp();
  const navigate = useNavigate();
  const fileInput = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [dragging, setDragging] = useState(false);

  const [basics, setBasics] = useState({
    name: '',
    email: '',
    headline: '',
    location: '',
    linkedin: '',
    website: '',
  });
  const [answers, setAnswers] = useState({
    superpower: '',
    lookingFor: '',
    sectors: [] as string[],
    locations: [] as string[],
    stages: [] as string[],
    tone: 'warm' as Tone,
    dealbreaker: '',
  });
  const [facts, setFacts] = useState<Fact[]>([]);
  const [cv, setCv] = useState<{ loading: boolean; source?: string; fileName?: string; meta?: Record<string, string | number | undefined> }>({ loading: false });
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [manual, setManual] = useState<{ type: FactType; label: string; detail: string }>({ type: 'achievement', label: '', detail: '' });

  const sectors = bootstrap?.meta.sectors.length ? bootstrap.meta.sectors : sectorFallback;
  const stages = bootstrap?.meta.stages.length ? bootstrap.meta.stages : stageFallback;
  const locations = Array.from(new Set([...(bootstrap?.meta.locations || []), ...locationFallback]));

  const factCounts = useMemo(() => {
    return facts.reduce<Partial<Record<FactType, number>>>((acc, fact) => {
      acc[fact.type] = (acc[fact.type] || 0) + 1;
      return acc;
    }, {});
  }, [facts]);

  const canContinue = step === 0 ? basics.name.trim().length >= 2 && isValidEmail(basics.email) : true;

  const addFacts = (incoming: Fact[]) => {
    setFacts((current) => {
      const seen = new Set(current.map((fact) => `${fact.type}:${fact.label.toLowerCase()}`));
      return [...current, ...incoming.filter((fact) => !seen.has(`${fact.type}:${fact.label.toLowerCase()}`))];
    });
  };

  const applyCvMeta = (meta: Record<string, string | number | undefined>, source: string) => {
    setBasics((current) => ({
      ...current,
      name: current.name || String(meta.name || ''),
      email: current.email || String(meta.email || ''),
      location: current.location || String(meta.location || ''),
      linkedin: current.linkedin || String(meta.linkedin || ''),
    }));
    setCv((current) => ({ ...current, source, meta }));
  };

  const handleFile = async (file: File) => {
    setError(null);
    if (file.size > 4 * 1024 * 1024) {
      setError('That file is larger than 4 MB. Upload a smaller CV or paste the text.');
      return;
    }
    setCv({ loading: true, fileName: file.name });
    try {
      const parsed = await api.uploadCv(file);
      addFacts(parsed.facts);
      applyCvMeta(parsed.meta, 'upload');
      setCv({ loading: false, fileName: file.name, meta: parsed.meta as Record<string, string | number | undefined>, source: 'upload' });
      toast('CV parsed', { message: `${parsed.facts.length} facts pulled out. Review and edit them before matching.`, tone: 'success' });
    } catch (uploadError) {
      setError(apiErrorMessage(uploadError));
      setCv({ loading: false });
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  const loadSample = async () => {
    setError(null);
    setCv({ loading: true, source: 'sample' });
    try {
      const parsed = await api.sampleCv();
      setFacts([]);
      addFacts(parsed.facts);
      applyCvMeta(parsed.meta, 'sample');
      setCv({ loading: false, source: 'sample', fileName: 'sample-cv.txt', meta: parsed.meta as Record<string, string | number | undefined> });
      toast('Sample CV loaded', { message: 'This is Aarav Mehta’s sample profile — edit anything that is not you.', tone: 'success' });
    } catch (sampleError) {
      setError(apiErrorMessage(sampleError));
      setCv({ loading: false });
    }
  };

  const pasteCv = async () => {
    if (pasteText.trim().length < 30) {
      setError('Paste a little more CV text first.');
      return;
    }
    setError(null);
    setCv({ loading: true, source: 'paste' });
    try {
      const parsed = await api.parseCvText(pasteText);
      addFacts(parsed.facts);
      applyCvMeta(parsed.meta, 'paste');
      setCv({ loading: false, source: 'paste', fileName: 'pasted-cv.txt', meta: parsed.meta as Record<string, string | number | undefined> });
      setPasteOpen(false);
      toast('CV text parsed', { message: `${parsed.facts.length} facts found.`, tone: 'success' });
    } catch (pasteError) {
      setError(apiErrorMessage(pasteError));
      setCv({ loading: false });
    }
  };

  const addManual = () => {
    if (!manual.label.trim()) return;
    addFacts([
      {
        id: `manual-${Date.now()}`,
        type: manual.type,
        label: manual.label.trim(),
        detail: manual.detail.trim() || 'Added by you',
        source: 'manual',
      },
    ]);
    setManual({ type: 'achievement', label: '', detail: '' });
  };

  const next = () => {
    setError(null);
    if (!canContinue) {
      setError('Add your name and a valid email to continue. The email is used only for test sends to yourself.');
      return;
    }
    setStep((current) => Math.min(STEPS.length - 1, current + 1));
  };

  const create = async () => {
    setError(null);
    if (!basics.name.trim() || !isValidEmail(basics.email)) {
      setStep(0);
      setError('Add your name and a valid email first.');
      return;
    }
    setCreating(true);
    try {
      await api.createProfile({
        ...basics,
        answers,
        facts: facts.map(({ id, ...fact }) => ({ ...fact, id })),
      });
      await refresh(true);
      toast('Profile created', { message: 'Your matches are ranked and ready. Test sends can only reach the email you entered.', tone: 'success' });
      navigate('/app');
    } catch (createError) {
      setError(apiErrorMessage(createError));
    } finally {
      setCreating(false);
    }
  };

  const handleDemo = async () => {
    try {
      await openDemo();
      navigate('/app');
    } catch {
      // Toast already shown by context.
    }
  };

  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-paper/85 backdrop-blur">
        <div className="mx-auto flex h-[68px] max-w-5xl items-center justify-between px-5 sm:px-8">
          <Link to="/" aria-label="Warmstart home">
            <Wordmark />
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-[10.5px] text-ink-400 sm:block">Step {step + 1} of {STEPS.length}</span>
            <Link to="/" className="text-[11.5px] font-medium text-ink-500 transition-colors hover:text-ink-900">Exit</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
        <div className="mb-8">
          <div className="mb-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              {STEPS.map((label, index) => (
                <div key={label} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => index < step && setStep(index)}
                    disabled={index > step}
                    className={cn(
                      'flex items-center gap-1.5 text-[10.5px] font-medium transition-colors',
                      index === step ? 'text-ink-950' : index < step ? 'text-ink-500 hover:text-ink-900' : 'text-ink-300',
                    )}
                  >
                    <span
                      className={cn(
                        'grid h-5 w-5 place-items-center rounded-full border text-[9px]',
                        index === step
                          ? 'border-accent bg-accent text-white'
                          : index < step
                            ? 'border-sage bg-sage text-white'
                            : 'border-line bg-surface text-ink-300',
                      )}
                    >
                      {index < step ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : index + 1}
                    </span>
                    <span className="hidden sm:block">{label}</span>
                  </button>
                  {index < STEPS.length - 1 ? <span className="h-px w-4 bg-line sm:w-7" /> : null}
                </div>
              ))}
            </div>
            <span className="text-[10px] text-ink-400">{step === 0 ? 'Takes about 4 minutes' : 'Autosaved in this tab'}</span>
          </div>
          <ProgressBar value={((step + 1) / STEPS.length) * 100} />
        </div>

        {error ? (
          <div className="mb-5 rounded-xl border border-accent/25 bg-accent-soft/60 px-4 py-3 text-[11.5px] leading-5 text-accent-ink">
            {error}
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-[1fr_310px]">
          <Card className="min-h-[520px] p-6 sm:p-8">
            {step === 0 ? (
              <div className="animate-fade-in">
                <p className="label-eyebrow">Start with the basics</p>
                <h1 className="display mt-2 text-[clamp(2rem,4vw,3rem)] leading-[1.02] text-ink-950">Who are we introducing?</h1>
                <p className="mt-2 max-w-lg text-[12.5px] leading-6 text-ink-500">
                  This is your side of the email. Nothing here is sent anywhere until you explicitly run a test send to yourself.
                </p>
                <div className="mt-7 grid gap-4 sm:grid-cols-2">
                  <Field label="Your name">
                    <Input value={basics.name} onChange={(event) => setBasics({ ...basics, name: event.target.value })} placeholder="Aarav Mehta" autoFocus />
                  </Field>
                  <Field label="Your email" hint="The only address Warmstart can test-send to.">
                    <Input type="email" value={basics.email} onChange={(event) => setBasics({ ...basics, email: event.target.value })} placeholder="you@example.com" />
                  </Field>
                  <Field label="Headline" className="sm:col-span-2" hint="One line the founder can place you with. Keep it concrete.">
                    <Input value={basics.headline} onChange={(event) => setBasics({ ...basics, headline: event.target.value })} placeholder="Product manager · consumer marketplaces" />
                  </Field>
                  <Field label="City">
                    <Input value={basics.location} onChange={(event) => setBasics({ ...basics, location: event.target.value })} placeholder="Bengaluru" />
                  </Field>
                  <Field label="LinkedIn" optional>
                    <Input value={basics.linkedin} onChange={(event) => setBasics({ ...basics, linkedin: event.target.value })} placeholder="https://linkedin.com/in/…" />
                  </Field>
                </div>
                <div className="mt-6 rounded-xl border border-line bg-ink-50/60 px-4 py-3">
                  <p className="text-[10.5px] leading-5 text-ink-500">
                    <strong className="font-semibold text-ink-700">Why the email?</strong> It powers a safety guardrail: the test-send API accepts no recipient, only your profile's address. Founder addresses are never stored.
                  </p>
                </div>
              </div>
            ) : null}

            {step === 1 ? (
              <div className="animate-fade-in">
                <p className="label-eyebrow">Build your signal</p>
                <h1 className="display mt-2 text-[clamp(2rem,4vw,3rem)] leading-[1.02] text-ink-950">Bring the raw material.</h1>
                <p className="mt-2 max-w-lg text-[12.5px] leading-6 text-ink-500">
                  Upload a CV and Warmstart extracts schools, companies, skills and interests with transparent rules. You can edit everything afterward.
                </p>

                <div
                  onDragOver={(event) => {
                    event.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={handleDrop}
                  className={cn(
                    'mt-6 rounded-2xl border-2 border-dashed p-8 text-center transition-colors',
                    dragging ? 'border-accent bg-accent-soft/40' : 'border-line bg-ink-50/40 hover:border-ink-300',
                  )}
                >
                  <input
                    ref={fileInput}
                    type="file"
                    accept=".pdf,.docx,.txt,.md,.markdown"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void handleFile(file);
                      event.target.value = '';
                    }}
                  />
                  <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-line bg-surface text-ink-500 shadow-sm">
                    {cv.loading ? <Loader2 className="h-5 w-5 animate-spin text-accent" /> : <UploadCloud className="h-5 w-5" strokeWidth={1.7} />}
                  </span>
                  <p className="mt-3 text-[13px] font-medium text-ink-800">
                    {cv.loading ? 'Reading your CV…' : 'Drop a PDF, DOCX, TXT or Markdown file'}
                  </p>
                  <p className="mt-1 text-[10.5px] text-ink-400">Up to 4 MB. Scanned PDFs are not OCR'd.</p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <Button size="sm" variant="secondary" onClick={() => fileInput.current?.click()} disabled={cv.loading}>
                      Choose file
                    </Button>
                    <Button size="sm" variant="ghost" onClick={loadSample} loading={cv.loading && cv.source === 'sample'} icon={<Sparkles className="h-3.5 w-3.5 text-accent" />}>
                      Try the sample CV
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setPasteOpen((current) => !current)} icon={<FileText className="h-3.5 w-3.5" />}>
                      Paste text
                    </Button>
                  </div>
                </div>

                {pasteOpen ? (
                  <div className="mt-3 rounded-xl border border-line bg-surface p-3.5">
                    <Textarea
                      rows={6}
                      value={pasteText}
                      onChange={(event) => setPasteText(event.target.value)}
                      placeholder="Paste your CV text here…"
                      className="text-[12px]"
                    />
                    <div className="mt-2 flex justify-end">
                      <Button size="sm" variant="primary" onClick={pasteCv} loading={cv.loading && cv.source === 'paste'}>
                        Parse text
                      </Button>
                    </div>
                  </div>
                ) : null}

                {cv.fileName && !cv.loading ? (
                  <div className="mt-4 flex items-center gap-2 text-[10.5px] text-sage-dark">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Parsed {cv.fileName} · {facts.length} facts
                  </div>
                ) : null}

                {facts.length ? (
                  <div className="mt-6">
                    <div className="mb-2.5 flex items-center justify-between">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-400">Extracted facts · {facts.length}</p>
                      <button type="button" onClick={() => setFacts([])} className="text-[10px] text-ink-400 hover:text-accent-ink">Clear all</button>
                    </div>
                    <div className="max-h-[260px] space-y-1.5 overflow-auto pr-1">
                      {facts.map((fact) => {
                        const style = factStyles[fact.type];
                        const Icon = style.icon;
                        return (
                          <div key={fact.id} className="group flex items-start gap-2.5 rounded-lg border border-line/70 bg-surface px-3 py-2">
                            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md bg-ink-100 text-ink-500">
                              <Icon className="h-3 w-3" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="text-[11.5px] font-medium text-ink-800">{fact.label}</p>
                              {fact.detail ? <p className="mt-0.5 line-clamp-1 text-[10px] text-ink-400">{fact.detail}</p> : null}
                            </div>
                            <Badge tone={style.tone} className="hidden sm:inline-flex">{style.label}</Badge>
                            <button
                              type="button"
                              onClick={() => setFacts((current) => current.filter((item) => item.id !== fact.id))}
                              className="rounded p-1 text-ink-300 opacity-0 transition-opacity hover:text-accent-ink group-hover:opacity-100"
                              aria-label={`Remove ${fact.label}`}
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                <div className="mt-5 rounded-xl border border-gold/20 bg-gold-soft/40 px-4 py-3">
                  <p className="text-[10.5px] leading-5 text-[#6b5317]">
                    <strong className="font-semibold">Rule-based, not AI.</strong> The extractor uses aliases and section patterns, so it can miss things. That is why every fact is visible and removable — and why the review step exists.
                  </p>
                </div>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="animate-fade-in">
                <p className="label-eyebrow">Tune the shortlist</p>
                <h1 className="display mt-2 text-[clamp(2rem,4vw,3rem)] leading-[1.02] text-ink-950">What are you looking for?</h1>
                <p className="mt-2 max-w-lg text-[12.5px] leading-6 text-ink-500">
                  These answers drive sector, location and stage fit, and they feed the email's value line. Be specific; the composer will quote you.
                </p>

                <div className="mt-6 space-y-5">
                  <div>
                    <p className="mb-2 text-[11.5px] font-medium text-ink-700">Sectors <span className="font-normal text-ink-400">choose a few</span></p>
                    <div className="flex flex-wrap gap-1.5">
                      {sectors.map((sector) => (
                        <Chip key={sector} active={answers.sectors.includes(sector)} onClick={() => setAnswers({ ...answers, sectors: toggle(answers.sectors, sector) })}>
                          {sector}
                        </Chip>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="mb-2 text-[11.5px] font-medium text-ink-700">Cities <span className="font-normal text-ink-400">and remote</span></p>
                    <div className="flex flex-wrap gap-1.5">
                      {locations.map((location) => (
                        <Chip key={location} active={answers.locations.includes(location)} onClick={() => setAnswers({ ...answers, locations: toggle(answers.locations, location) })}>
                          {location}
                        </Chip>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="mb-2 text-[11.5px] font-medium text-ink-700">Stages</p>
                    <div className="flex flex-wrap gap-1.5">
                      {stages.map((stage) => (
                        <Chip key={stage} active={answers.stages.includes(stage)} onClick={() => setAnswers({ ...answers, stages: toggle(answers.stages, stage) })}>
                          {stage}
                        </Chip>
                      ))}
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Your superpower" hint="One sentence, concrete. The composer uses it sparingly.">
                      <Textarea rows={3} value={answers.superpower} onChange={(event) => setAnswers({ ...answers, superpower: event.target.value })} placeholder="Turning messy user research into a crisp product bet." />
                    </Field>
                    <Field label="What you are looking for" hint="This becomes the value line in the email.">
                      <Textarea rows={3} value={answers.lookingFor} onChange={(event) => setAnswers({ ...answers, lookingFor: event.target.value })} placeholder="A founding product role where I can own 0→1." />
                    </Field>
                  </div>
                  <div>
                    <p className="mb-2 text-[11.5px] font-medium text-ink-700">Default tone</p>
                    <div className="grid gap-2 sm:grid-cols-3">
                      {toneOptions.map((tone) => (
                        <button
                          key={tone.value}
                          type="button"
                          onClick={() => setAnswers({ ...answers, tone: tone.value })}
                          className={cn(
                            'focus-ring rounded-xl border p-3 text-left transition-all',
                            answers.tone === tone.value ? 'border-ink-900 bg-ink-950 text-paper shadow-sm' : 'border-line bg-surface hover:border-ink-300',
                          )}
                        >
                          <span className="flex items-center justify-between text-[12px] font-semibold">
                            {tone.title}
                            {answers.tone === tone.value ? <Check className="h-3.5 w-3.5 text-accent" /> : null}
                          </span>
                          <span className={cn('mt-1 block text-[10px] leading-4', answers.tone === tone.value ? 'text-ink-300' : 'text-ink-400')}>{tone.description}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <Field label="A dealbreaker" optional>
                    <Input value={answers.dealbreaker} onChange={(event) => setAnswers({ ...answers, dealbreaker: event.target.value })} placeholder="No pure services or staffing roles." />
                  </Field>
                </div>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="animate-fade-in">
                <p className="label-eyebrow">One last look</p>
                <h1 className="display mt-2 text-[clamp(2rem,4vw,3rem)] leading-[1.02] text-ink-950">Make it yours, then go.</h1>
                <p className="mt-2 max-w-lg text-[12.5px] leading-6 text-ink-500">
                  Warmstart is only as good as the facts it can see. Add anything missing before the first match run.
                </p>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-line bg-ink-50/50 p-4">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-400">Identity</p>
                    <div className="mt-2 flex items-start gap-3">
                      <Avatar name={basics.name || 'New profile'} size="md" />
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-ink-900">{basics.name || 'Your name'}</p>
                        <p className="truncate text-[10.5px] text-ink-500">{basics.headline || 'Your headline'}</p>
                        <p className="mt-0.5 truncate text-[10px] text-ink-400">{basics.email || 'you@example.com'} · {basics.location || 'City'}</p>
                      </div>
                    </div>
                    <button type="button" onClick={() => setStep(0)} className="mt-3 text-[10px] font-medium text-accent-ink hover:underline">Edit basics</button>
                  </div>
                  <div className="rounded-xl border border-line bg-ink-50/50 p-4">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-400">Signal</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {answers.sectors.slice(0, 4).map((sector) => <Badge key={sector} tone="accent">{sector}</Badge>)}
                      {answers.sectors.length > 4 ? <Badge tone="outline">+{answers.sectors.length - 4}</Badge> : null}
                    </div>
                    <p className="mt-2 text-[10px] leading-4 text-ink-400">{answers.locations.join(' · ') || 'No cities chosen'} · {answers.stages.join(' · ') || 'All stages'}</p>
                    <button type="button" onClick={() => setStep(2)} className="mt-3 text-[10px] font-medium text-accent-ink hover:underline">Edit preferences</button>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-400">Facts used for matching · {facts.length}</p>
                    <div className="flex flex-wrap gap-1">
                      {(Object.keys(factCounts) as FactType[]).map((type) => (
                        <Badge key={type} tone={factStyles[type].tone}>{factCounts[type]} {factStyles[type].label.toLowerCase()}</Badge>
                      ))}
                    </div>
                  </div>
                  <div className="max-h-[250px] space-y-1.5 overflow-auto pr-1">
                    {facts.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-line p-5 text-center">
                        <p className="text-[11.5px] text-ink-500">No facts yet. You can still create a profile, but matching will be weak.</p>
                        <Button size="sm" variant="ghost" className="mt-2" onClick={() => setStep(1)}>Add a CV</Button>
                      </div>
                    ) : (
                      facts.map((fact) => {
                        const style = factStyles[fact.type];
                        const Icon = style.icon;
                        return (
                          <div key={fact.id} className="flex items-center gap-2.5 rounded-lg border border-line/70 bg-surface px-3 py-2">
                            <Icon className="h-3 w-3 shrink-0 text-ink-400" />
                            <span className="min-w-0 flex-1 truncate text-[11.5px] text-ink-700">{fact.label}{fact.detail ? <span className="text-ink-400"> · {fact.detail}</span> : null}</span>
                            <Badge tone={style.tone}>{style.label}</Badge>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <div className="mt-3 rounded-xl border border-line bg-surface p-3">
                    <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-400">Add a fact manually</p>
                    <div className="grid gap-2 sm:grid-cols-[110px_1fr_1fr_auto]">
                      <Select value={manual.type} onChange={(event) => setManual({ ...manual, type: event.target.value as FactType })} className="h-9 text-[11.5px]">
                        {Object.entries(factStyles).map(([type, style]) => <option key={type} value={type}>{style.label}</option>)}
                      </Select>
                      <Input value={manual.label} onChange={(event) => setManual({ ...manual, label: event.target.value })} placeholder="Label (e.g. IIT Delhi)" className="h-9 text-[11.5px]" />
                      <Input value={manual.detail} onChange={(event) => setManual({ ...manual, detail: event.target.value })} placeholder="Detail (optional)" className="h-9 text-[11.5px]" />
                      <Button size="sm" variant="secondary" onClick={addManual} disabled={!manual.label.trim()} icon={<Plus className="h-3.5 w-3.5" />}>Add</Button>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
              <button
                type="button"
                onClick={() => setStep((current) => Math.max(0, current - 1))}
                disabled={step === 0}
                className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-ink-500 transition-colors hover:text-ink-900 disabled:opacity-0"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
              {step < STEPS.length - 1 ? (
                <Button variant="primary" onClick={next} disabled={!canContinue} icon={<ArrowRight className="h-4 w-4" />}>
                  Continue
                </Button>
              ) : (
                <Button variant="primary" size="lg" onClick={create} loading={creating} icon={<Rocket className="h-4 w-4" />}>
                  Create profile & see matches
                </Button>
              )}
            </div>
          </Card>

          <aside className="space-y-4">
            <Card className="p-5">
              <div className="flex items-center gap-2 text-ink-800">
                <UserRound className="h-4 w-4 text-accent" />
                <p className="text-[11.5px] font-semibold">What happens next</p>
              </div>
              <ol className="mt-3 space-y-2.5">
                {[
                  'Your facts are canonicalised and scored against 58 founders.',
                  'You see a ranked list with reasons, not a mystery score.',
                  'The composer drafts from grounded facts only.',
                  'Test sends are hard-wired to your own email.',
                ].map((item, index) => (
                  <li key={item} className="flex gap-2 text-[10.5px] leading-5 text-ink-500">
                    <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-ink-100 text-[8px] font-semibold text-ink-500">{index + 1}</span>
                    {item}
                  </li>
                ))}
              </ol>
            </Card>
            <Card className="border-ink-900 bg-ink-950 p-5 text-paper">
              <Sparkles className="h-4 w-4 text-accent" />
              <p className="mt-3 text-[12px] font-semibold">Just want to look around?</p>
              <p className="mt-1 text-[10.5px] leading-5 text-ink-400">Open the demo workspace with a pre-filled profile, three sample outreach records and all 58 founders.</p>
              <Button variant="secondary" size="sm" className="mt-3 border-ink-700 bg-ink-900 text-ink-100 hover:bg-ink-800" onClick={handleDemo}>
                Use demo instead
              </Button>
            </Card>
            <div className="rounded-xl border border-line bg-surface/60 p-4">
              <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-sage-dark"><BadgeCheck className="h-3 w-3" /> Local-first</p>
              <p className="mt-1 text-[10px] leading-5 text-ink-400">Your profile, facts and drafts live in a SQLite file on this machine. No account, no external AI call, no tracking.</p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
