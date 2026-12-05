import type { MatchBand } from '../../shared/types';

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

export function formatDate(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function timeAgo(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 45) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86_400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604_800) return `${Math.floor(seconds / 86_400)}d ago`;
  return formatDate(value);
}

export function plural(count: number, singular: string, pluralWord?: string): string {
  return count === 1 ? singular : pluralWord || `${singular}s`;
}

export function bandLabel(band: MatchBand): string {
  return { strong: 'Strong match', good: 'Good match', fair: 'Fair match', low: 'Low overlap' }[band];
}

export function bandTone(band: MatchBand): 'sage' | 'sky' | 'gold' | 'neutral' {
  return { strong: 'sage', good: 'sky', fair: 'gold', low: 'neutral' }[band] as
    | 'sage'
    | 'sky'
    | 'gold'
    | 'neutral';
}

export function scoreColor(score: number): string {
  if (score >= 78) return '#2F6B4F';
  if (score >= 62) return '#3E6E8E';
  if (score >= 45) return '#A97712';
  return '#746758';
}

export function statusLabel(status: string): string {
  return {
    draft: 'Draft',
    test_sent: 'Test sent',
    replied: 'Replied',
    meeting: 'Meeting',
    bounced: 'Bounced',
    archived: 'Archived',
  }[status] || status;
}

export function statusTone(status: string): 'neutral' | 'accent' | 'sage' | 'gold' | 'sky' | 'ink' {
  return {
    draft: 'neutral',
    test_sent: 'sky',
    replied: 'sage',
    meeting: 'sage',
    bounced: 'accent',
    archived: 'neutral',
  }[status] as 'neutral' | 'accent' | 'sage' | 'gold' | 'sky' | 'ink';
}

export function readingTime(seconds: number): string {
  if (seconds < 60) return `${Math.max(10, seconds)} sec read`;
  return `${Math.round(seconds / 60)} min read`;
}

export function compactNumber(value: number): string {
  return new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

export function downloadUrl(path: string): string {
  return path;
}
