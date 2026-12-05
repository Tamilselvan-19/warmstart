import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  AtSign,
  Bookmark,
  BookmarkCheck,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Mail,
  MapPin,
  PenLine,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type { DraftBundle, EmailDraft, EmailPreview, FounderWithStartup, TestSendResult, Tone } from '../../shared/types';
import { api, apiErrorMessage } from '../lib/api';
import { useApp } from '../context/AppContext';
import { Avatar, Badge, Button, Card, Input, Modal, PageLoader, Segmented, Textarea, cn } from '../components/ui';
import { EmailChecklist, EvidenceList, EvidenceSummary, GroundingPanel, SafetyCallout, StatusBadge } from '../components/email';
import { MatchReasons } from '../components/match';
import { bandLabel, bandTone, readingTime, timeAgo } from '../lib/format';

const toneOptions: { value: Tone; label: string; description: string }[] = [
  { value: 'warm', label: 'Warm', description: 'Context first, conversational.' },
  { value: 'direct', label: 'Direct', description: 'Short, one clear ask.' },
  { value: 'curious', label: 'Curious', description: 'Leads with a question.' },
];

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export function Compose() {
  const { emailId, founderId } = useParams();
  const navigate = useNavigate();
  const { bootstrap, toast, refresh } = useApp();

  const [founder, setFounder] = useState<FounderWithStartup | null>(null);
  const [draft, setDraft] = useState<EmailDraft | null>(null);
  const [preview, setPreview] = useState<EmailPreview | null>(null);
  const [subjectOptions, setSubjectOptions] = useState<string[]>([]);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [tone, setTone] = useState<Tone>('warm');
  const [loading, setLoading] = useState(true);
  const [initializing, setInitializing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [dirty, setDirty] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [savingSaved, setSavingSaved] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [testOpen, setTestOpen] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<TestSendResult | null>(null);
  const [testError, setTestError] = useState<string | null>(null);
  const [evidenceTab, setEvidenceTab] = useState<'sources' | 'lines'>('sources');

  const aliveRef = useRef(true);
  const dirtyRef = useRef(false);
  const draftRef = useRef<EmailDraft | null>(null);
  const subjectRef = useRef('');
  const bodyRef = useRef('');
  const toneRef = useRef<Tone>('warm');

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);
  useEffect(() => {
    subjectRef.current = subject;
  }, [subject]);
  useEffect(() => {
    bodyRef.current = body;
  }, [body]);
  useEffect(() => {
    toneRef.current = tone;
  }, [tone]);

  const applyBundle = useCallback((bundle: DraftBundle, nextFounder?: FounderWithStartup) => {
    if (nextFounder) setFounder(nextFounder);
    setDraft(bundle.draft);
    setPreview(bundle.preview);
    setSubjectOptions(bundle.subjectOptions);
    setSubject(bundle.draft.subject);
    setBody(bundle.draft.body);
    setTone(bundle.draft.tone);
    setSavedAt(bundle.draft.updatedAt || null);
    setDirty(false);
    dirtyRef.current = false;
    setSaveState('idle');
  }, []);

  useEffect(() => {
    aliveRef.current = true;
    setLoading(true);
    setLoadError(null);
    setTestResult(null);
    setTestOpen(false);

    const init = async () => {
      try {
        if (emailId) {
          const result = await api.getEmail(emailId);
          if (!aliveRef.current) return;
          applyBundle(result, result.founder);
          setLoading(false);
          return;
        }
        if (!founderId) {
          setLoadError('No founder was specified.');
          setLoading(false);
          return;
        }
        if (!bootstrap) return;
        const detail = await api.founder(founderId);
        if (!aliveRef.current) return;
        setFounder(detail.founder);
        setSaved(detail.saved);
        const existingDraft = detail.emails.find((email) => email.status === 'draft' && email.id);
        if (existingDraft?.id) {
          const existing = await api.getEmail(existingDraft.id);
          if (!aliveRef.current) return;
          applyBundle(existing, detail.founder);
        } else {
          setInitializing(true);
          const generated = await api.generateDraft({
            founderId,
            tone: bootstrap.profile.answers.tone,
            variant: 0,
          });
          if (!aliveRef.current) return;
          applyBundle(generated, detail.founder);
          setInitializing(false);
        }
      } catch (initError) {
        if (aliveRef.current) setLoadError(apiErrorMessage(initError));
      } finally {
        if (aliveRef.current) {
          setInitializing(false);
          setLoading(false);
        }
      }
    };

    void init();
    return () => {
      aliveRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emailId, founderId, bootstrap?.profile.id]);

  const persist = useCallback(async (): Promise<EmailDraft | null> => {
    const current = draftRef.current;
    if (!current?.id) return current;
    if (!dirtyRef.current) return current;
    setSaveState('saving');
    try {
      const result = await api.updateEmail(current.id, {
        subject: subjectRef.current,
        body: bodyRef.current,
        tone: toneRef.current,
      });
      setDraft(result.draft);
      setPreview(result.preview);
      setSubjectOptions(result.subjectOptions);
      setSavedAt(result.draft.updatedAt || new Date().toISOString());
      setDirty(false);
      dirtyRef.current = false;
      setSaveState('saved');
      return result.draft;
    } catch (saveError) {
      setSaveState('error');
      toast('Draft could not be saved', { message: apiErrorMessage(saveError), tone: 'error' });
      return null;
    }
  }, [toast]);

  useEffect(() => {
    if (!dirty || !draft?.id) return;
    const timer = window.setTimeout(() => {
      void persist();
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [subject, body, dirty, draft?.id, persist]);

  const markDirty = () => {
    setDirty(true);
    dirtyRef.current = true;
    setSaveState('idle');
  };

  const regenerate = async (nextTone: Tone = tone, nextVariant?: number) => {
    if (!founder || !draft?.id) return;
    setRegenerating(true);
    setSaveState('idle');
    try {
      const result = await api.generateDraft({
        founderId: founder.id,
        tone: nextTone,
        variant: nextVariant ?? (draft.variant + 1) % 3,
        replaceEmailId: draft.id,
      });
      applyBundle(result);
      setTone(nextTone);
      toast('Draft regenerated', {
        message: `${nextTone} tone · variant ${((nextVariant ?? (draft.variant + 1)) % 3) + 1}. Edit anything you like.`,
        tone: 'success',
      });
    } catch (regenerateError) {
      toast('Could not regenerate', { message: apiErrorMessage(regenerateError), tone: 'error' });
    } finally {
      setRegenerating(false);
    }
  };

  const onToneChange = (next: Tone) => {
    setTone(next);
    if (next !== tone) {
      setSaveState('idle');
      if (!dirtyRef.current) {
        void regenerate(next, 0);
      } else {
        setDirty(true);
        dirtyRef.current = true;
      }
    }
  };

  const toggleSave = async () => {
    if (!founder) return;
    setSavingSaved(true);
    try {
      const result = await api.toggleSaved(founder.id);
      setSaved(result.saved);
      toast(result.saved ? 'Saved to shortlist' : 'Removed from saved', { message: founder.name, tone: 'success' });
    } catch (saveError) {
      toast('Could not update saved founder', { message: apiErrorMessage(saveError), tone: 'error' });
    } finally {
      setSavingSaved(false);
    }
  };

  const openTest = () => {
    setTestError(null);
    setTestOpen(true);
  };

  const runTest = async () => {
    if (!draft?.id) return;
    setTesting(true);
    setTestError(null);
    try {
      const savedDraft = await persist();
      if (!savedDraft) {
        setTestError('The draft could not be saved, so it was not sent.');
        return;
      }
      const result = await api.testSend(savedDraft.id as string);
      setTestResult(result);
      setTestOpen(false);
      setDraft(result.draft);
      setSavedAt(result.draft.updatedAt || new Date().toISOString());
      await refresh(true);
      toast(result.mode === 'smtp' ? 'Test email delivered to you' : 'Test send simulated safely', {
        message: result.message,
        tone: 'success',
      });
    } catch (testSendError) {
      setTestError(apiErrorMessage(testSendError));
    } finally {
      setTesting(false);
    }
  };

  if (loading) return <PageLoader label={initializing ? 'Writing a grounded first draft…' : 'Loading the composer…'} />;

  if (loadError || !founder || !draft) {
    return (
      <div className="mx-auto max-w-xl py-16 text-center">
        <p className="label-eyebrow">Composer unavailable</p>
        <h1 className="display mt-2 text-4xl text-ink-950">No draft to write.</h1>
        <p className="mt-2 text-[12.5px] leading-6 text-ink-500">{loadError || 'The founder or draft could not be loaded.'}</p>
        <div className="mt-5 flex justify-center gap-2">
          <Button variant="primary" onClick={() => navigate(founderId ? `/app/founders/${founderId}` : '/app/discover')}>Go back</Button>
          <Button variant="secondary" onClick={() => window.location.reload()}>Reload</Button>
        </div>
      </div>
    );
  }

  const mode = bootstrap?.mail.mode || 'simulated';
  const recipient = bootstrap?.profile.email || '';
  const savedLabel =
    saveState === 'saving'
      ? 'Saving…'
      : saveState === 'error'
        ? 'Save failed'
        : dirty
          ? 'Unsaved changes'
          : savedAt
            ? `Saved ${timeAgo(savedAt)}`
            : 'Saved';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link to={`/app/founders/${founder.id}`} className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-400 transition-colors hover:text-ink-800">
            <ArrowLeft className="h-3.5 w-3.5" />
            {founder.name}
          </Link>
          <span className="text-ink-300">/</span>
          <span className="text-[11px] font-medium text-ink-700">Composer</span>
          {draft.status !== 'draft' ? <StatusBadge status={draft.status} /> : null}
        </div>
        <div className="flex items-center gap-2">
          <span className={cn('hidden items-center gap-1 text-[10px] sm:inline-flex', saveState === 'error' ? 'text-accent-ink' : 'text-ink-400')}>
            {saveState === 'saving' ? <Loader2 className="h-3 w-3 animate-spin" /> : saveState === 'saved' ? <Check className="h-3 w-3 text-sage" /> : <Clock className="h-3 w-3" />}
            {savedLabel}
          </span>
          <Button variant="secondary" size="sm" onClick={() => void toggleSave()} loading={savingSaved} icon={saved ? <BookmarkCheck className="h-3.5 w-3.5 text-sage" /> : <Bookmark className="h-3.5 w-3.5" />}>
            {saved ? 'Saved' : 'Save founder'}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => void persist()} disabled={!dirty} icon={<Save className="h-3.5 w-3.5" />}>
            Save draft
          </Button>
          <Button variant="primary" size="sm" onClick={openTest} icon={<Send className="h-3.5 w-3.5" />}>
            Run a test send
          </Button>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <Card className="overflow-hidden p-0">
          <div className="flex flex-wrap items-center gap-3 border-b border-line bg-ink-50/40 px-5 py-3.5">
            <Avatar name={founder.name} size="sm" square />
            <div className="min-w-0">
              <p className="text-[11.5px] font-semibold text-ink-900">To {founder.name}</p>
              <p className="text-[9.5px] text-ink-400">{founder.role} · {founder.startup.name} · {founder.location}</p>
            </div>
            <Badge tone="outline" className="hidden sm:inline-flex">Founder inbox · never sent</Badge>
            <div className="ml-auto flex items-center gap-2">
              <Badge tone="outline"><Sparkles className="h-2.5 w-2.5 text-accent" />grounded draft</Badge>
            </div>
          </div>

          <div className="border-b border-line px-5 py-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-ink-400">Tone</span>
                <Segmented value={tone} onChange={onToneChange} options={toneOptions.map((option) => ({ value: option.value, label: option.label }))} />
                <span className="hidden text-[9.5px] text-ink-400 md:block">{toneOptions.find((option) => option.value === tone)?.description}</span>
              </div>
              <Button variant="ghost" size="sm" onClick={() => void regenerate(tone)} loading={regenerating} icon={<RefreshCw className="h-3.5 w-3.5" />}>
                Try another angle
              </Button>
            </div>
          </div>

          <div className="px-5 pt-5">
            <label className="block">
              <span className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-400">
                Subject
                <span className="font-normal normal-case tracking-normal text-ink-300">{subject.length}/120</span>
              </span>
              <Input
                value={subject}
                onChange={(event) => {
                  setSubject(event.target.value);
                  markDirty();
                }}
                maxLength={120}
                className="h-11 text-[14px] font-medium"
                placeholder="A short, specific subject"
              />
            </label>
            {subjectOptions.length > 1 ? (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[9px] uppercase tracking-[0.1em] text-ink-400">Suggestions</span>
                {subjectOptions.filter((option) => option !== subject).slice(0, 3).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => {
                      setSubject(option);
                      markDirty();
                    }}
                    className="max-w-full truncate rounded-full border border-line bg-ink-50/70 px-2.5 py-1 text-[9.5px] text-ink-500 transition-colors hover:border-ink-300 hover:text-ink-800"
                  >
                    {option}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="px-5 pb-5 pt-4">
            <label className="block">
              <span className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-400">
                Body
                <span className="font-normal normal-case tracking-normal text-ink-300">{body.trim() ? body.trim().split(/\s+/).length : 0} words · {readingTime(Math.max(15, Math.ceil(((body.trim() ? body.trim().split(/\s+/).length : 0) / 200) * 60)))}</span>
              </span>
              <Textarea
                value={body}
                onChange={(event) => {
                  setBody(event.target.value);
                  markDirty();
                }}
                rows={21}
                className="min-h-[430px] resize-y text-[13.5px] leading-7"
                placeholder="Hi…"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-ink-50/40 px-5 py-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[9.5px] text-ink-400">
              <span className="inline-flex items-center gap-1"><ShieldCheck className="h-3 w-3 text-sage" /> test recipient: {recipient}</span>
              <span className="inline-flex items-center gap-1"><FileText className="h-3 w-3" /> {preview?.wordCount || 0} words</span>
              <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {readingTime(preview?.readingSeconds || 0)}</span>
            </div>
            <Button variant="primary" onClick={openTest} icon={<Send className="h-4 w-4" />}>
              {mode === 'smtp' ? 'Send test to myself' : 'Simulate a test send'}
            </Button>
          </div>
        </Card>

        <aside className="space-y-4">
          <Card className="p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-400">Quality gate</p>
              <Badge tone={preview?.personalisation.under150Words ? 'sage' : 'gold'}>{preview?.personalisation.under150Words ? 'tight' : 'long'}</Badge>
            </div>
            {preview ? <EmailChecklist preview={preview} className="mt-2.5" /> : null}
            <div className="mt-3 border-t border-line pt-2.5 text-[9.5px] leading-4 text-ink-400">
              The checklist is mechanical: shared school/company, sector, a specific hook, a 15-minute ask and a word limit. It does not judge writing quality.
            </div>
          </Card>

          <Card className="overflow-hidden p-0">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-400">Grounding receipts</p>
              <div className="flex rounded-md bg-ink-100 p-0.5">
                <button type="button" onClick={() => setEvidenceTab('sources')} className={cn('rounded px-2 py-0.5 text-[9px] font-medium', evidenceTab === 'sources' ? 'bg-surface text-ink-800 shadow-sm' : 'text-ink-400')}>Sources</button>
                <button type="button" onClick={() => setEvidenceTab('lines')} className={cn('rounded px-2 py-0.5 text-[9px] font-medium', evidenceTab === 'lines' ? 'bg-surface text-ink-800 shadow-sm' : 'text-ink-400')}>Lines</button>
              </div>
            </div>
            <div className="px-4 py-3">
              <EvidenceSummary draft={draft} />
              <div className="mt-3 max-h-[330px] overflow-auto pr-1">
                {evidenceTab === 'sources' ? (
                  <EvidenceList evidence={draft.evidence} compact />
                ) : (
                  <GroundingPanel draft={draft} />
                )}
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-start gap-3">
              <Avatar name={founder.name} size="sm" square />
              <div className="min-w-0 flex-1">
                <Link to={`/app/founders/${founder.id}`} className="text-[11.5px] font-semibold text-ink-900 hover:text-accent-ink">{founder.name}</Link>
                <p className="mt-0.5 text-[9.5px] text-ink-400">{founder.role} · {founder.startup.name}</p>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {founder.startup.sector ? <Badge tone="outline">{founder.startup.sector}</Badge> : null}
                  <Badge tone="outline"><MapPin className="h-2.5 w-2.5" />{founder.location}</Badge>
                </div>
              </div>
              <ChevronRight className="h-3.5 w-3.5 text-ink-300" />
            </div>
            <div className="mt-3 border-t border-line pt-2.5">
              <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-400">Founder context</p>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {founder.education.slice(0, 2).map((school) => <Badge key={school} tone="outline">{school}</Badge>)}
                {founder.pastCompanies.slice(0, 2).map((company) => <Badge key={company} tone="outline">{company}</Badge>)}
              </div>
              <p className="mt-1.5 text-[9.5px] leading-4 text-ink-400">Open the founder profile for the full six-dimension breakdown and public sources.</p>
            </div>
          </Card>

          <SafetyCallout />
        </aside>
      </div>

      <Modal
        open={testOpen}
        onClose={() => (testing ? undefined : setTestOpen(false))}
        title="Run a safe test send"
        description="This cannot contact the founder. The recipient is taken from your own profile, not from the draft."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setTestOpen(false)} disabled={testing}>Cancel</Button>
            <Button variant="primary" onClick={() => void runTest()} loading={testing} icon={<Send className="h-4 w-4" />}>
              {mode === 'smtp' ? `Send to ${recipient}` : 'Simulate the send'}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="rounded-xl border border-line bg-ink-50/60 p-4">
            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-400">
              <ShieldCheck className="h-3.5 w-3.5 text-sage" />
              Hard-wired recipient
            </div>
            <p className="mt-1.5 break-all text-[12.5px] font-medium text-ink-900">{recipient}</p>
            <p className="mt-1 text-[10px] leading-5 text-ink-400">
              The API accepts no recipient parameter. It always reads the email on your profile. Founder addresses are never stored or contacted.
            </p>
          </div>
          <div className="rounded-xl border border-line bg-surface p-4">
            <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-400">What happens</p>
            <p className="mt-1.5 text-[11px] leading-5 text-ink-600">
              {mode === 'smtp'
                ? 'SMTP is configured, so a copy with a [Test] subject prefix will be delivered to your inbox. The founder will not receive anything.'
                : 'SMTP is not configured, so Warmstart will write a complete .eml file to data/outbox and log a simulated test event. Nothing leaves this machine.'}
            </p>
          </div>
          <div className="flex items-start gap-2 rounded-xl border border-gold/20 bg-gold-soft/40 px-4 py-3">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
            <p className="text-[10px] leading-5 text-[#6b5317]">
              A test send is for you to check rendering and tone. It does not mean the founder has been contacted or that the email address is verified.
            </p>
          </div>
          {testError ? <div className="rounded-lg border border-accent/25 bg-accent-soft/60 px-3 py-2 text-[10.5px] leading-5 text-accent-ink">{testError}</div> : null}
        </div>
      </Modal>

      <Modal
        open={Boolean(testResult)}
        onClose={() => setTestResult(null)}
        title={testResult?.mode === 'smtp' ? 'Test delivered to you' : 'Safe simulation complete'}
        description="No founder was contacted. This event is now in your outreach timeline."
        size="md"
        footer={
          <>
            {testResult?.artifact && testResult.mode === 'simulated' ? (
              <a href={`/api/emails/${testResult.draft.id}/artifact`} className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-medium text-ink-800 hover:bg-ink-50">
                <Download className="h-4 w-4" />
                Download .eml
              </a>
            ) : null}
            <Link to="/app/outreach" className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink-950 px-4 text-sm font-medium text-paper hover:bg-ink-800">
              Open outreach
              <ChevronRight className="h-4 w-4" />
            </Link>
          </>
        }
      >
        {testResult ? (
          <div className="space-y-3">
            <div className="flex items-start gap-3 rounded-xl border border-sage/25 bg-sage-soft/60 p-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-sage-dark" />
              <div>
                <p className="text-[12px] font-semibold text-sage-dark">{testResult.mode === 'smtp' ? 'Sent via SMTP' : 'Written to disk only'}</p>
                <p className="mt-1 text-[11px] leading-5 text-[#3f5f4e]">{testResult.message}</p>
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-lg border border-line bg-surface px-3 py-2.5">
                <p className="text-[9px] uppercase tracking-[0.1em] text-ink-400">Recipient</p>
                <p className="mt-0.5 break-all text-[10.5px] font-medium text-ink-800">{testResult.recipient}</p>
              </div>
              <div className="rounded-lg border border-line bg-surface px-3 py-2.5">
                <p className="text-[9px] uppercase tracking-[0.1em] text-ink-400">Artifact</p>
                <p className="mt-0.5 truncate text-[10.5px] font-medium text-ink-800">{testResult.artifact || 'SMTP message ID'}</p>
              </div>
            </div>
            <p className="text-[10px] leading-5 text-ink-400">
              To track a reply or meeting, use the outreach workspace. Those are manual local events, not an inbox integration.
            </p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
