import type { FounderListItem, MatchBreakdownItem, MatchReason } from '../../shared/types';
import {
  Bookmark,
  BookmarkCheck,
  Building2,
  Compass,
  GraduationCap,
  HelpCircle,
  MapPin,
  PenLine,
  Sparkles,
  TrendingUp,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Avatar, Badge, Button, Card, ProgressBar, ScoreRing, cn } from './ui';
import { bandLabel, bandTone } from '../lib/format';

const reasonIcons = {
  education: GraduationCap,
  company: Building2,
  skills: Wrench,
  sector: Compass,
  location: MapPin,
  stage: TrendingUp,
  none: HelpCircle,
} as const;

export function MatchReasons({
  reasons,
  max = 3,
  className,
  compact = false,
}: {
  reasons: MatchReason[];
  max?: number;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn('flex flex-wrap gap-1.5', className)}>
      {reasons.slice(0, max).map((reason, index) => {
        const Icon = reasonIcons[reason.type] || Sparkles;
        return (
          <span
            key={`${reason.type}-${reason.label}-${index}`}
            title={reason.detail}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border border-line/80 bg-ink-50/80 font-medium text-ink-600',
              compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[10.5px]',
            )}
          >
            <Icon className="h-3 w-3 text-accent/80" strokeWidth={2} />
            {reason.label}
          </span>
        );
      })}
    </div>
  );
}

export function MatchBreakdown({ items, className }: { items: MatchBreakdownItem[]; className?: string }) {
  return (
    <div className={cn('space-y-3', className)}>
      {items.map((item) => {
        const ratio = item.max > 0 ? item.score / item.max : 0;
        return (
          <div key={item.key}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <span className="text-[11.5px] font-medium text-ink-700">{item.label}</span>
              <span className="tabular text-[10.5px] text-ink-400">
                <span className={cn('font-semibold', item.score > 0 ? 'text-ink-700' : 'text-ink-300')}>{Math.round(item.score)}</span>
                <span className="text-ink-300"> / {item.max}</span>
              </span>
            </div>
            <ProgressBar value={ratio * 100} tone={item.score === 0 ? 'ink' : ratio >= 0.8 ? 'sage' : ratio >= 0.4 ? 'sky' : 'gold'} />
            <p className="mt-1 text-[10.5px] leading-4 text-ink-400">{item.detail}</p>
          </div>
        );
      })}
    </div>
  );
}

export function MatchScoreCard({
  score,
  band,
  reasons,
  breakdown,
  className,
}: {
  score: number;
  band: FounderListItem['match']['band'];
  reasons: MatchReason[];
  breakdown: MatchBreakdownItem[];
  className?: string;
}) {
  return (
    <Card className={cn('p-5', className)}>
      <div className="flex items-center gap-4">
        <ScoreRing score={score} size={76} showBand />
        <div className="min-w-0">
          <Badge tone={bandTone(band)}>{bandLabel(band)}</Badge>
          <p className="mt-1.5 text-[11.5px] leading-5 text-ink-500">
            Weighted across school, companies, craft, sector, city and stage. Every signal is visible below.
          </p>
        </div>
      </div>
      <div className="my-4 h-px bg-line/80" />
      <MatchBreakdown items={breakdown} />
    </Card>
  );
}

export function FounderCard({
  item,
  saved,
  onToggleSave,
  onDraft,
  saving,
}: {
  item: FounderListItem;
  saved: boolean;
  onToggleSave: () => void;
  onDraft: () => void;
  saving?: boolean;
}) {
  const { founder, match } = item;
  const topReason = match.reasons[0];
  return (
    <Card className="group relative overflow-hidden p-0 transition-all duration-300 hover:-translate-y-0.5 hover:border-ink-300 hover:shadow-lift">
      {match.band === 'strong' ? <span className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-sage via-sage/50 to-transparent" /> : null}
      <div className="p-5">
        <div className="flex items-start gap-4">
          <Avatar name={founder.name} size="lg" square className="mt-0.5" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <Link
                to={`/app/founders/${founder.id}`}
                className="truncate text-[16px] font-semibold tracking-[-0.01em] text-ink-950 transition-colors hover:text-accent-ink"
              >
                {founder.name}
              </Link>
              <span className="text-[12px] text-ink-400">·</span>
              <span className="truncate text-[12px] text-ink-500">{founder.role}</span>
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-ink-500">
              <Link to={`/app/founders/${founder.id}`} className="font-medium text-ink-700 hover:text-accent-ink">
                {founder.startup.name}
              </Link>
              <span className="text-ink-300">/</span>
              <span>{founder.startup.sector}</span>
              <span className="text-ink-300">/</span>
              <span>{founder.startup.stage}</span>
              <span className="text-ink-300">/</span>
              <span>{founder.location}</span>
            </p>
            <MatchReasons reasons={match.reasons} max={2} className="mt-2.5" compact />
          </div>
          <div className="flex shrink-0 flex-col items-end gap-2">
            <ScoreRing score={match.score} size={54} />
            <Badge tone={bandTone(match.band)} className="text-[9.5px]">
              {bandLabel(match.band)}
            </Badge>
          </div>
        </div>

        {topReason ? (
          <div className="mt-4 rounded-xl border border-line/70 bg-ink-50/60 px-3.5 py-2.5">
            <p className="text-[11.5px] leading-5 text-ink-600">
              <span className="font-medium text-ink-800">{topReason.label}.</span> {topReason.detail}
            </p>
          </div>
        ) : null}
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-line/70 bg-ink-50/40 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onToggleSave} loading={saving} aria-pressed={saved} icon={saved ? <BookmarkCheck className="h-3.5 w-3.5 text-sage" /> : <Bookmark className="h-3.5 w-3.5" />}>
            {saved ? 'Saved' : 'Save'}
          </Button>
          <Link
            to={`/app/founders/${founder.id}`}
            className="rounded-lg px-2.5 py-1.5 text-[11.5px] font-medium text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-800"
          >
            Profile
          </Link>
        </div>
        <Button
          size="sm"
          variant="primary"
          icon={<PenLine className="h-3.5 w-3.5" />}
          onClick={onDraft}
        >
          Draft email
        </Button>
      </div>
    </Card>
  );
}
