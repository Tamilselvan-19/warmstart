import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Archive,
  ArrowUpRight,
  CalendarCheck,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  Inbox,
  Mail,
  MessageSquare,
  PenLine,
  Search,
  Send,
  StickyNote,
  XCircle,
} from 'lucide-react';
import type { EmailStatus, OutreachItem, OutreachResponse } from '../../shared/types';
import { api, apiErrorMessage } from '../lib/api';
import { useApp } from '../context/AppContext';
import { Avatar, Badge, Button, Card, Drawer, EmptyState, PageLoader, ProgressBar, Textarea, buttonStyles, cn } from '../components/ui';
import { EventTimeline, StatusBadge } from '../components/email';
import { timeAgo } from '../lib/format';

const TABS: { value: string; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'draft', label: 'Drafts' },
  { value: 'test_sent', label: 'Test sent' },
  { value: 'replied', label: 'Replied' },
  { value: 'meeting', label: 'Meetings' },
  { value: 'bounced', label: 'Bounced' },
  { value: 'archived', label: 'Archived' },
];

export function Outreach() {
  const { toast } = useApp();
  const navigate = useNavigate();
  const [data, setData] = useState<OutreachResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [noteBusy, setNoteBusy] = useState(false);

  const load = async () => {
    try {
      const result = await api.outreach();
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
  }, []);

  const selected = useMemo(() => data?.items.find((item) => item.id === selectedId) || null, [data, selectedId]);

  const items = useMemo(() => {
    if (!data) return [];
    const query = search.trim().toLowerCase();
    return data.items.filter((item) => {
      if (filter !== 'all' && item.status !== filter) return false;
      if (!query) return true;
      return [item.founder.name, item.founder.startup.name, item.subject, item.founder.startup.sector]
        .join(' ')
        .toLowerCase()
        .includes(query);
    });
  }, [data, filter, search]);

  const counts = data?.counts || {};
  const sent = Number(counts.sent || 0);
  const replies = Number(counts.replied || 0) + Number(counts.meeting || 0);
  const replyRate = sent > 0 ? Math.round((replies / sent) * 100) : 0;

  const countFor = (status: string): number => {
    if (status === 'all') return data?.items.length || 0;
    return Number(counts[status as EmailStatus] || 0);
  };

  const openDrawer = (item: OutreachItem) => {
    setSelectedId(item.id || null);
    setNote('');
    setDrawerOpen(true);
  };

  const updateStatus = async (status: EmailStatus) => {
    if (!selected?.id) return;
    setBusy(true);
    try {
      await api.setStatus(selected.id, status);
      await load();
      toast(`Marked ${status.replace('_', ' ')}`, {
        message: 'This is a local tracking event. No inbox was contacted.',
        tone: 'success',
      });
    } catch (statusError) {
      toast('Could not update status', { message: apiErrorMessage(statusError), tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const logNote = async () => {
    if (!selected?.id || !note.trim()) return;
    setNoteBusy(true);
    try {
      await api.addNote(selected.id, note.trim());
      setNote('');
      await load();
      toast('Note added', { message: 'The timeline now includes your note.', tone: 'success' });
    } catch (noteError) {
      toast('Could not add note', { message: apiErrorMessage(noteError), tone: 'error' });
    } finally {
      setNoteBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-eyebrow">Outreach</p>
          <h1 className="display mt-2 text-[clamp(2rem,3.6vw,3.1rem)] leading-[1.02] text-ink-950">The honest pipeline.</h1>
          <p className="mt-2 max-w-xl text-[13px] leading-6 text-ink-500">
            Drafts, safe test sends and manually logged replies. No inbox sync, no fake open-rate theatre, no founder contacts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/api/outreach/export.csv" className={buttonStyles({ variant: 'secondary', size: 'sm' })}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </a>
          <Link to="/app/discover" className={buttonStyles({ variant: 'primary', size: 'sm' })}>
            <Send className="h-3.5 w-3.5" />
            Find more founders
          </Link>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Drafts', value: Number(counts.draft || 0), note: 'waiting for review', icon: PenLine, tone: 'neutral' },
          { label: 'Test sends', value: sent, note: 'to your own inbox', icon: Send, tone: 'sky' },
          { label: 'Replies + meetings', value: replies, note: 'manual local events', icon: CheckCircle2, tone: 'sage' },
          { label: 'Reply rate', value: `${replyRate}%`, note: `${replies} of ${sent} sent`, icon: MessageSquare, tone: 'gold' },
        ].map((stat) => (
          <Card key={stat.label} className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-ink-400">{stat.label}</p>
                <p className="display mt-2 text-[2rem] leading-none text-ink-950">{stat.value}</p>
                <p className="mt-1.5 text-[10px] text-ink-400">{stat.note}</p>
              </div>
              <stat.icon className={cn('h-4 w-4', stat.tone === 'sage' ? 'text-sage' : stat.tone === 'sky' ? 'text-sky' : stat.tone === 'gold' ? 'text-gold' : 'text-ink-400')} />
            </div>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden p-0">
        <div className="flex flex-col gap-3 border-b border-line px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1">
            {TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setFilter(tab.value)}
                className={cn(
                  'focus-ring inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-medium transition-colors',
                  filter === tab.value ? 'bg-ink-950 text-paper' : 'text-ink-500 hover:bg-ink-100 hover:text-ink-800',
                )}
              >
                {tab.label}
                <span className={cn('tabular text-[9px]', filter === tab.value ? 'text-ink-300' : 'text-ink-400')}>{countFor(tab.value)}</span>
              </button>
            ))}
          </div>
          <div className="relative w-full lg:w-[250px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search pipeline…"
              className="h-9 w-full rounded-lg border border-line bg-surface pl-8 pr-3 text-[11.5px] text-ink-800 placeholder:text-ink-400 focus:border-accent/40 focus:outline-none focus:ring-2 focus:ring-accent/10"
              aria-label="Search outreach"
            />
          </div>
        </div>

        {loading ? (
          <PageLoader label="Loading outreach…" />
        ) : error ? (
          <div className="px-5 py-8 text-center text-[11.5px] text-accent-ink">{error}</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Inbox className="h-5 w-5" />}
            title={data?.items.length ? 'Nothing in this view' : 'The pipeline is empty'}
            description={
              data?.items.length
                ? 'Try another status filter or clear the search.'
                : 'Draft a grounded email for a founder, then run a safe test send to yourself. Test events will appear here.'
            }
            action={<Link to="/app/discover" className={buttonStyles({ variant: 'primary' })}>Find a founder</Link>}
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full table-fixed text-left">
                <thead>
                  <tr className="border-b border-line bg-ink-50/50 text-[9px] uppercase tracking-[0.1em] text-ink-400">
                    <th className="w-[21%] px-4 py-2.5 font-semibold">Founder</th>
                    <th className="w-[29%] px-4 py-2.5 font-semibold">Subject</th>
                    <th className="w-[12%] px-4 py-2.5 font-semibold">Status</th>
                    <th className="hidden w-[22%] px-4 py-2.5 font-semibold xl:table-cell">Last event</th>
                    <th className="w-[10%] px-4 py-2.5 font-semibold">Updated</th>
                    <th className="w-[6%] px-4 py-2.5 text-right font-semibold">Open</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id} className="group cursor-pointer border-b border-line/70 transition-colors last:border-0 hover:bg-ink-50/50" onClick={() => openDrawer(item)}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={item.founder.name} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate text-[11.5px] font-medium text-ink-900">{item.founder.name}</p>
                            <p className="truncate text-[9.5px] text-ink-400">{item.founder.startup.name} · {item.founder.startup.sector}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="truncate text-[11px] text-ink-700">{item.subject}</p>
                        <p className="mt-0.5 text-[9px] text-ink-400">{item.edited ? 'edited by you' : `${item.tone} tone`} · {item.body.trim().split(/\s+/).length} words</p>
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={item.status} /></td>
                      <td className="hidden max-w-[220px] px-4 py-3 xl:table-cell">
                        <p className="truncate text-[10px] text-ink-500">{item.lastEvent?.detail || 'No events yet'}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-[10px] text-ink-400">{timeAgo(item.updatedAt)}</td>
                      <td className="px-4 py-3 text-right">
                        <ChevronRight className="ml-auto h-3.5 w-3.5 text-ink-300 transition-transform group-hover:translate-x-0.5 group-hover:text-ink-600" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-line/70 md:hidden">
              {items.map((item) => (
                <button key={item.id} type="button" onClick={() => openDrawer(item)} className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-ink-50/50">
                  <Avatar name={item.founder.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-[12px] font-medium text-ink-900">{item.founder.name}</p>
                      <StatusBadge status={item.status} />
                    </div>
                    <p className="mt-0.5 truncate text-[10px] text-ink-400">{item.founder.startup.name} · {item.subject}</p>
                  </div>
                  <span className="text-[9px] text-ink-400">{timeAgo(item.updatedAt)}</span>
                </button>
              ))}
            </div>
          </>
        )}
        <div className="flex items-center justify-between border-t border-line bg-ink-50/40 px-4 py-2.5">
          <span className="text-[9.5px] text-ink-400">{items.length} {items.length === 1 ? 'record' : 'records'} shown</span>
          <span className="text-[9.5px] text-ink-400">Manual tracking only · no open pixels</span>
        </div>
      </Card>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={selected?.founder.name || 'Outreach record'}
        description={selected ? `${selected.founder.role} · ${selected.founder.startup.name}` : undefined}
        width="lg"
        footer={
          selected ? (
            <>
              <Button variant="secondary" onClick={() => setDrawerOpen(false)}>Close</Button>
              <Button variant="primary" onClick={() => navigate(`/app/compose/email/${selected.id}`)} icon={<PenLine className="h-4 w-4" />}>
                Open in composer
              </Button>
            </>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={selected.status} />
              <Badge tone="outline">{selected.tone} tone</Badge>
              <Badge tone="outline">{selected.body.trim().split(/\s+/).length} words</Badge>
              {selected.edited ? <Badge tone="gold">edited</Badge> : null}
              <span className="ml-auto text-[9.5px] text-ink-400">Updated {timeAgo(selected.updatedAt)}</span>
            </div>

            <div className="rounded-xl border border-line bg-surface p-4">
              <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-400">Subject</p>
              <p className="mt-1 text-[13px] font-semibold text-ink-900">{selected.subject}</p>
              <div className="mt-3 whitespace-pre-wrap border-t border-line pt-3 text-[11.5px] leading-6 text-ink-700">{selected.body}</div>
            </div>

            <div className="rounded-xl border border-line bg-surface p-4">
              <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-400">Log a local status</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Button size="sm" variant="secondary" onClick={() => void updateStatus('replied')} disabled={busy} icon={<CheckCircle2 className="h-3.5 w-3.5 text-sage" />}>Mark replied</Button>
                <Button size="sm" variant="secondary" onClick={() => void updateStatus('meeting')} disabled={busy} icon={<CalendarCheck className="h-3.5 w-3.5 text-sky" />}>Meeting booked</Button>
                <Button size="sm" variant="secondary" onClick={() => void updateStatus('bounced')} disabled={busy} icon={<XCircle className="h-3.5 w-3.5 text-accent" />}>Bounced</Button>
                <Button size="sm" variant="ghost" onClick={() => void updateStatus('archived')} disabled={busy} icon={<Archive className="h-3.5 w-3.5" />}>Archive</Button>
              </div>
              <p className="mt-2 text-[9px] leading-4 text-ink-400">These are manual local events for the demo. Warmstart does not connect to an inbox.</p>
            </div>

            <div>
              <div className="mb-2 flex items-center gap-1.5">
                <StickyNote className="h-3.5 w-3.5 text-ink-400" />
                <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-400">Timeline</p>
              </div>
              <EventTimeline events={selected.events} />
            </div>

            <div className="rounded-xl border border-line bg-ink-50/50 p-4">
              <label className="block">
                <span className="text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-400">Add a note</span>
                <Textarea
                  rows={3}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="What happened? Keep it factual."
                  className="mt-2 bg-surface text-[11.5px]"
                />
              </label>
              <div className="mt-2 flex justify-end">
                <Button size="sm" variant="secondary" onClick={() => void logNote()} loading={noteBusy} disabled={!note.trim()} icon={<StickyNote className="h-3.5 w-3.5" />}>
                  Log note
                </Button>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-gold/20 bg-gold-soft/35 px-4 py-3">
              <Clock className="h-4 w-4 shrink-0 text-gold" />
              <p className="text-[10px] leading-5 text-[#6b5317]">
                Reply rate is calculated from {sent} test sends and {replies} manually logged replies or meetings. It is not a deliverability metric.
              </p>
            </div>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
