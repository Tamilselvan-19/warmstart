import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Compass,
  Filter,
  GraduationCap,
  MapPin,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import type { FounderListItem, FounderListResponse } from '../../shared/types';
import { useApp } from '../context/AppContext';
import { api, apiErrorMessage } from '../lib/api';
import { Badge, Button, Card, EmptyState, PageLoader, ProgressBar, Select, cn } from '../components/ui';
import { FounderCard, MatchBreakdown } from '../components/match';
import { bandLabel, plural } from '../lib/format';

const LIMIT = 12;

export function Discover() {
  const { bootstrap, toast } = useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState<FounderListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [search, setSearch] = useState(searchParams.get('q') || '');

  const q = searchParams.get('q') || '';
  const sector = searchParams.get('sector') || '';
  const stage = searchParams.get('stage') || '';
  const location = searchParams.get('location') || '';
  const band = searchParams.get('band') || '';
  const savedOnly = searchParams.get('saved') === '1';
  const page = Math.max(1, Number(searchParams.get('page') || '1') || 1);
  const queryString = searchParams.toString();

  const patchParams = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams);
      for (const [key, value] of Object.entries(patch)) {
        if (value === null || value === '') next.delete(key);
        else next.set(key, value);
      }
      next.delete('page');
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    const params = new URLSearchParams(searchParams);
    params.set('limit', String(LIMIT));
    params.set('offset', String((page - 1) * LIMIT));
    api
      .founders(params)
      .then((result) => {
        if (alive) setData(result);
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
  }, [queryString, page, bootstrap?.profile.id]);

  useEffect(() => {
    const external = searchParams.get('q') || '';
    setSearch(external);
  }, [searchParams]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const current = searchParams.get('q') || '';
      if (search.trim() === current) return;
      const next = new URLSearchParams(searchParams);
      if (search.trim()) next.set('q', search.trim());
      else next.delete('q');
      next.delete('page');
      setSearchParams(next, { replace: true });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [search, searchParams, setSearchParams]);

  const activeFilters = [sector, stage, location, band].filter(Boolean).length + (savedOnly ? 1 : 0) + (q ? 1 : 0);

  const toggleSave = async (item: FounderListItem) => {
    setSavingId(item.founder.id);
    try {
      const result = await api.toggleSaved(item.founder.id);
      setData((current) =>
        current
          ? {
              ...current,
              items: current.items.map((entry) => (entry.founder.id === item.founder.id ? { ...entry, saved: result.saved } : entry)),
              savedCount: Math.max(0, current.savedCount + (result.saved ? 1 : -1)),
            }
          : current,
      );
      toast(result.saved ? 'Saved to shortlist' : 'Removed from saved', {
        message: result.saved ? item.founder.name : `${item.founder.name} removed.`,
        tone: 'success',
      });
    } catch (saveError) {
      toast('Could not save founder', { message: apiErrorMessage(saveError), tone: 'error' });
    } finally {
      setSavingId(null);
    }
  };

  const clearAll = () => {
    setSearch('');
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  if (!bootstrap) return <PageLoader />;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / LIMIT)) : 1;
  const rangeStart = data && data.total > 0 ? (page - 1) * LIMIT + 1 : 0;
  const rangeEnd = data ? Math.min(page * LIMIT, data.total) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-eyebrow">Discover</p>
          <h1 className="display mt-2 text-[clamp(2rem,3.6vw,3.1rem)] leading-[1.02] text-ink-950">Founders worth knowing.</h1>
          <p className="mt-2 max-w-xl text-[13px] leading-6 text-ink-500">
            A ranked, explainable shortlist from {bootstrap.stats.totalStartups} curated companies. Every result shows the
            overlap that earned it.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={savedOnly ? 'dark' : 'secondary'}
            size="sm"
            onClick={() => patchParams({ saved: savedOnly ? null : '1' })}
            icon={<Bookmark className={cn('h-3.5 w-3.5', savedOnly && 'fill-paper')} />}
          >
            Saved {data ? `(${data.savedCount})` : ''}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              if (data) {
                setLoading(true);
                const params = new URLSearchParams(searchParams);
                params.set('limit', String(LIMIT));
                params.set('offset', String((page - 1) * LIMIT));
                api.founders(params).then(setData).catch((refreshError) => setError(apiErrorMessage(refreshError))).finally(() => setLoading(false));
              }
            }}
            icon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Refresh
          </Button>
        </div>
      </div>

      <Card className="p-3.5">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search a founder, startup, school, past company or skill…"
              className="focus-ring h-10 w-full rounded-xl border border-line bg-surface pl-9 pr-9 text-[12.5px] text-ink-800 placeholder:text-ink-400"
              aria-label="Search founders"
            />
            {search ? (
              <button type="button" onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-ink-400 hover:text-ink-700" aria-label="Clear search">
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <Select value={sector} onChange={(event) => patchParams({ sector: event.target.value })} className="h-10 w-[150px] text-[11.5px]" aria-label="Filter by sector">
              <option value="">All sectors</option>
              {bootstrap.meta.sectors.map((item) => <option key={item} value={item}>{item}</option>)}
            </Select>
            <Select value={stage} onChange={(event) => patchParams({ stage: event.target.value })} className="h-10 w-[130px] text-[11.5px]" aria-label="Filter by stage">
              <option value="">All stages</option>
              {bootstrap.meta.stages.map((item) => <option key={item} value={item}>{item}</option>)}
            </Select>
            <Select value={location} onChange={(event) => patchParams({ location: event.target.value })} className="h-10 w-[140px] text-[11.5px]" aria-label="Filter by city">
              <option value="">All cities</option>
              {bootstrap.meta.locations.map((item) => <option key={item} value={item}>{item}</option>)}
            </Select>
            {activeFilters > 0 ? (
              <Button variant="ghost" size="sm" onClick={clearAll} className="h-10" icon={<X className="h-3.5 w-3.5" />}>
                Clear {activeFilters}
              </Button>
            ) : null}
          </div>
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-line/70 pt-2.5">
          <span className="mr-1 inline-flex items-center gap-1 text-[9.5px] uppercase tracking-[0.1em] text-ink-400"><Filter className="h-2.5 w-2.5" /> Match</span>
          {[
            { value: '', label: 'All', count: data ? Object.values(data.bandCounts).reduce((a, b) => a + b, 0) : null },
            { value: 'strong', label: 'Strong', count: data?.bandCounts.strong },
            { value: 'good', label: 'Good', count: data?.bandCounts.good },
            { value: 'fair', label: 'Fair', count: data?.bandCounts.fair },
            { value: 'low', label: 'Low', count: data?.bandCounts.low },
          ].map((option) => (
            <button
              key={option.value || 'all'}
              type="button"
              onClick={() => patchParams({ band: option.value || null })}
              className={cn(
                'focus-ring inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-medium transition-colors',
                band === option.value ? 'bg-ink-950 text-paper' : 'bg-ink-100/70 text-ink-500 hover:text-ink-800',
              )}
            >
              {option.label}
              {option.count !== null && option.count !== undefined ? <span className={cn('tabular text-[9px]', band === option.value ? 'text-ink-300' : 'text-ink-400')}>{option.count}</span> : null}
            </button>
          ))}
          <span className="ml-auto text-[10px] text-ink-400">
            {data ? `${data.total} ${plural(data.total, 'founder')}` : 'Ranking…'}
          </span>
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
        <div>
          {loading && !data ? (
            <PageLoader label="Scoring 58 founders against your profile…" />
          ) : error ? (
            <Card className="border-accent/30 p-6">
              <p className="text-[12.5px] font-medium text-accent-ink">Could not load founders</p>
              <p className="mt-1 text-[11.5px] leading-5 text-ink-500">{error}</p>
            </Card>
          ) : data && data.items.length === 0 ? (
            <Card>
              <EmptyState
                icon={<Compass className="h-5 w-5" />}
                title="No founders match those filters"
                description="Try removing a filter or searching for a broader term. The full curated database is 58 founders across 32 companies."
                action={<Button variant="primary" onClick={clearAll}>Clear all filters</Button>}
              />
            </Card>
          ) : (
            <div className={cn('space-y-3.5 transition-opacity', loading && 'opacity-60')}>
              {data?.items.map((item) => (
                <FounderCard
                  key={item.founder.id}
                  item={item}
                  saved={item.saved}
                  saving={savingId === item.founder.id}
                  onToggleSave={() => void toggleSave(item)}
                  onDraft={() => navigate(`/app/compose/${item.founder.id}`)}
                />
              ))}
            </div>
          )}

          {data && data.total > 0 ? (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[10.5px] text-ink-400">
                Showing <span className="font-medium text-ink-600">{rangeStart}–{rangeEnd}</span> of {data.total}
              </p>
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={page <= 1 || loading}
                  onClick={() => {
                    const next = new URLSearchParams(searchParams);
                    next.set('page', String(page - 1));
                    setSearchParams(next);
                  }}
                  icon={<ArrowLeft className="h-3.5 w-3.5" />}
                >
                  Previous
                </Button>
                <span className="px-2 text-[10.5px] tabular text-ink-500">{page} / {totalPages}</span>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={page >= totalPages || loading}
                  onClick={() => {
                    const next = new URLSearchParams(searchParams);
                    next.set('page', String(page + 1));
                    setSearchParams(next);
                  }}
                >
                  Next
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ) : null}
        </div>

        <aside className="space-y-4">
          <Card className="p-4">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-ink-950 text-paper"><Sparkles className="h-3.5 w-3.5 text-accent" /></span>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-400">Scoring model</p>
                <p className="text-[11.5px] font-medium text-ink-800">Six visible signals</p>
              </div>
            </div>
            <div className="mt-3.5 space-y-2.5">
              {[
                { label: 'Education', value: 25 },
                { label: 'Companies', value: 23 },
                { label: 'Sector', value: 20 },
                { label: 'Craft', value: 17 },
                { label: 'Location', value: 8 },
                { label: 'Stage', value: 7 },
              ].map((weight) => (
                <div key={weight.label}>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-ink-500">{weight.label}</span>
                    <span className="tabular text-ink-700">{weight.value}</span>
                  </div>
                  <ProgressBar value={(weight.value / 25) * 100} tone="ink" className="mt-1 h-1" />
                </div>
              ))}
            </div>
            <p className="mt-3 border-t border-line pt-2.5 text-[9.5px] leading-4 text-ink-400">
              Deterministic and local. No model inference, no embedding, no hallucinated signal.
            </p>
          </Card>

          <Card className="p-4">
            <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-400">Your signal</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {bootstrap.profile.answers.sectors.slice(0, 6).map((item) => <Badge key={item} tone="accent">{item}</Badge>)}
            </div>
            <div className="mt-3 space-y-1.5 text-[10px] text-ink-400">
              <p className="flex items-center gap-1.5"><GraduationCap className="h-3 w-3" /> {bootstrap.profile.facts.filter((fact) => fact.type === 'education').length} education facts</p>
              <p className="flex items-center gap-1.5"><MapPin className="h-3 w-3" /> {bootstrap.profile.answers.locations.join(' · ') || 'No cities'}</p>
            </div>
            <Button variant="ghost" size="sm" className="mt-2.5 w-full justify-start px-0 text-accent-ink" onClick={() => navigate('/app/settings')}>
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Tune preferences
            </Button>
          </Card>

          <div className="rounded-xl border border-gold/20 bg-gold-soft/40 p-4">
            <p className="text-[10px] font-semibold text-[#6b5317]">A note on ordering</p>
            <p className="mt-1 text-[10px] leading-5 text-[#7a6328]">
              Sorted by score, then founder ID. There is no paid placement, popularity boost or engagement ranking.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
