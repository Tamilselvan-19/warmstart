import type { EmailDraft, EmailPreview, Evidence, OutreachEvent } from '../../shared/types';
import {
  ArrowUpRight,
  AtSign,
  Building2,
  Check,
  Circle,
  FileText,
  GraduationCap,
  Lightbulb,
  Link2,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react';
import { Badge, Card, cn } from './ui';
import { readingTime, statusLabel, statusTone } from '../lib/format';

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <Badge tone={statusTone(status)} dot className={className}>
      {statusLabel(status)}
    </Badge>
  );
}

export function SafetyCallout({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('flex items-start gap-3 rounded-xl border border-sage/20 bg-sage-soft/60 px-3.5 py-3', className)}>
      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sage-dark" strokeWidth={1.8} />
      <div>
        <p className="text-[11px] font-semibold text-sage-dark">Founder-safe by design</p>
        <p className={cn('mt-0.5 text-[10.5px] leading-5 text-[#3f5f4e]', compact && 'line-clamp-2')}>
          This app never sends to a founder. Test sends are hard-wired to the email on your own profile; if SMTP is not
          configured, Warmstart writes a real .eml file instead.
        </p>
      </div>
    </div>
  );
}

export function EmailChecklist({ preview, className }: { preview: EmailPreview; className?: string }) {
  const items: { key: keyof EmailPreview['personalisation']; label: string }[] = [
    { key: 'sharedSchool', label: 'Shared school' },
    { key: 'sharedCompany', label: 'Shared company' },
    { key: 'sectorInterest', label: 'Sector interest' },
    { key: 'specificHook', label: 'Specific company hook' },
    { key: 'clearAsk', label: 'Clear 15-minute ask' },
    { key: 'under150Words', label: 'Under 150 words' },
  ];
  return (
    <div className={className}>
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-400">Personalisation check</p>
        <span className="text-[10px] text-ink-400">
          {preview.wordCount} words · {readingTime(preview.readingSeconds)}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
        {items.map((item) => {
          const passed = preview.personalisation[item.key];
          return (
            <span key={item.key} className={cn('flex items-center gap-1.5 text-[10.5px]', passed ? 'text-sage-dark' : 'text-ink-400')}>
              {passed ? <Check className="h-3 w-3" strokeWidth={2.5} /> : <X className="h-3 w-3" />}
              {item.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}

const evidenceIcons = {
  profile: UserRound,
  profile_fact: UserRound,
  founder_fact: Building2,
  startup_fact: Sparkles,
  answer: Lightbulb,
} as const;

export function EvidenceList({
  evidence,
  compact = false,
  className,
}: {
  evidence: Evidence[];
  compact?: boolean;
  className?: string;
}) {
  return (
    <ul className={cn('space-y-2', className)}>
      {evidence.map((item) => {
        const Icon = evidenceIcons[item.type] || Link2;
        return (
          <li key={item.id} className="flex items-start gap-2.5">
            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md bg-ink-100 text-ink-500">
              <Icon className="h-3 w-3" strokeWidth={1.8} />
            </span>
            <div className="min-w-0">
              <p className={cn('leading-5 text-ink-600', compact ? 'text-[10.5px]' : 'text-[11.5px]')}>{item.label}</p>
              {item.sourceUrl ? (
                <a
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-ink-400 transition-colors hover:text-accent-ink"
                >
                  <ArrowUpRight className="h-2.5 w-2.5" />
                  Public source
                </a>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function GroundingPanel({ draft, className }: { draft: EmailDraft; className?: string }) {
  const bodyLines = draft.body
    .split(/\n{2,}/)
    .map((line) => line.trim())
    .filter(Boolean);
  return (
    <div className={cn('space-y-3', className)}>
      {bodyLines.map((line, index) => {
        const grounding = draft.grounding[index];
        return (
          <div key={`${line.slice(0, 20)}-${index}`} className="rounded-lg border border-line/70 bg-surface px-3 py-2.5">
            <p className="line-clamp-2 text-[11px] leading-5 text-ink-600">{line}</p>
            {grounding?.evidence.length ? (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {grounding.evidence.map((evidence) => (
                  <span key={evidence.id} className="rounded-full bg-ink-100 px-2 py-0.5 text-[9px] text-ink-500">
                    {evidence.label}
                  </span>
                ))}
              </div>
            ) : (
              <span className="mt-1.5 inline-flex items-center gap-1 text-[9px] text-ink-300">
                <Circle className="h-1.5 w-1.5" />
                connective line
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

const eventIcons: Record<string, typeof FileText> = {
  created: Sparkles,
  edited: FileText,
  regenerated: Sparkles,
  test_sent: AtSign,
  test_simulated: FileText,
  replied: Check,
  meeting: Check,
  bounced: X,
  note: FileText,
  archived: FileText,
};

export function EventTimeline({ events, className }: { events: OutreachEvent[]; className?: string }) {
  return (
    <ol className={cn('relative space-y-3 border-l border-line pl-4', className)}>
      {events.map((event) => {
        const Icon = eventIcons[event.type] || Circle;
        return (
          <li key={event.id} className="relative">
            <span className="absolute -left-[23px] grid h-[15px] w-[15px] place-items-center rounded-full border border-line bg-surface text-ink-400">
              <Icon className="h-2 w-2" strokeWidth={2.2} />
            </span>
            <p className="text-[10.5px] leading-5 text-ink-600">{event.detail || event.type.replace(/_/g, ' ')}</p>
            <p className="mt-0.5 text-[9.5px] text-ink-400">
              {new Date(event.createdAt).toLocaleString('en-IN', {
                day: 'numeric',
                month: 'short',
                hour: 'numeric',
                minute: '2-digit',
              })}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

export function EvidenceSummary({ draft }: { draft: EmailDraft }) {
  const counts = draft.evidence.reduce<Record<string, number>>((acc, item) => {
    acc[item.type] = (acc[item.type] || 0) + 1;
    return acc;
  }, {});
  return (
    <div className="flex flex-wrap gap-2">
      {counts.startup_fact ? <Badge tone="accent">{counts.startup_fact} company fact{counts.startup_fact > 1 ? 's' : ''}</Badge> : null}
      {counts.founder_fact ? <Badge tone="sky">{counts.founder_fact} founder fact{counts.founder_fact > 1 ? 's' : ''}</Badge> : null}
      {counts.profile_fact || counts.profile ? (
        <Badge tone="sage">{(counts.profile_fact || 0) + (counts.profile || 0)} profile fact{(counts.profile_fact || 0) + (counts.profile || 0) > 1 ? 's' : ''}</Badge>
      ) : null}
      {counts.answer ? <Badge tone="gold">{counts.answer} answer</Badge> : null}
    </div>
  );
}

export function EmailFrame({ draft, className }: { draft: EmailDraft; className?: string }) {
  return (
    <Card className={cn('overflow-hidden', className)}>
      <div className="border-b border-line/80 bg-ink-50/50 px-5 py-3">
        <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-ink-400">To</p>
        <p className="mt-0.5 text-[11.5px] text-ink-600">Founder inbox (not sent)</p>
      </div>
      <div className="px-5 py-5">
        <h3 className="text-[15px] font-semibold leading-6 text-ink-950">{draft.subject}</h3>
        <div className="mt-3 whitespace-pre-wrap text-[12.5px] leading-6 text-ink-700">{draft.body}</div>
      </div>
    </Card>
  );
}

export function SourceLinks({ sources }: { sources: { label: string; url: string }[] }) {
  if (!sources.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {sources.map((source, index) => (
        <a
          key={`${source.url}-${index}`}
          href={source.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-full border border-line bg-ink-50 px-2.5 py-1 text-[10px] text-ink-500 transition-colors hover:border-ink-300 hover:text-ink-800"
        >
          <Link2 className="h-2.5 w-2.5" />
          {source.label}
          <ArrowUpRight className="h-2.5 w-2.5 opacity-50" />
        </a>
      ))}
    </div>
  );
}
