import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Compass,
  Database,
  LayoutDashboard,
  Menu,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Avatar, Badge, cn } from './ui';
import { Wordmark } from './Logo';

const NAV = [
  { to: '/app', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/app/discover', label: 'Discover', icon: Compass },
  { to: '/app/outreach', label: 'Outreach', icon: Send },
  { to: '/app/database', label: 'Database', icon: Database },
  { to: '/app/method', label: 'Method', icon: BookOpen },
];

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  const { bootstrap } = useApp();
  const navigate = useNavigate();
  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-6 pt-5">
        <Link to="/" onClick={onNavigate} aria-label="Warmstart home">
          <Wordmark inverted tagline />
        </Link>
      </div>

      <div className="px-3">
        <p className="mb-2 px-2 text-[9px] font-semibold uppercase tracking-[0.18em] text-ink-500">Workspace</p>
        <nav className="space-y-0.5" aria-label="Workspace navigation">
          {NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'group flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[12.5px] font-medium transition-colors',
                    isActive
                      ? 'bg-ink-800 text-paper shadow-[inset_2px_0_0_0_#E94E2B]'
                      : 'text-ink-300 hover:bg-ink-900 hover:text-ink-100',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={cn('h-[16px] w-[16px]', isActive ? 'text-accent' : 'text-ink-500 group-hover:text-ink-300')} strokeWidth={1.8} />
                    <span className="flex-1">{item.label}</span>
                    {item.label === 'Discover' && bootstrap ? (
                      <span className="rounded-full bg-ink-700/80 px-1.5 py-0.5 text-[9.5px] tabular text-ink-300">
                        {bootstrap.stats.totalFounders}
                      </span>
                    ) : null}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="mt-auto space-y-3 px-4 pb-4">
        <div className="rounded-xl border border-ink-700/70 bg-ink-900/80 p-3.5">
          <div className="flex items-center gap-2 text-ink-200">
            <ShieldCheck className="h-4 w-4 text-[#9ED3B7]" strokeWidth={1.8} />
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em]">Test-only sending</span>
          </div>
          <p className="mt-2 text-[11px] leading-[1.55] text-ink-400">
            Test sends can only reach the email on your own profile. Founder addresses are never contacted.
          </p>
          <button
            type="button"
            onClick={() => {
              onNavigate?.();
              navigate('/app/method');
            }}
            className="mt-2.5 inline-flex items-center gap-1 text-[10.5px] font-medium text-[#C9A98B] transition-colors hover:text-paper"
          >
            <Sparkles className="h-3 w-3" />
            How the guardrail works
          </button>
        </div>

        {bootstrap ? (
          <Link
            to="/app/settings"
            onClick={onNavigate}
            className="flex items-center gap-2.5 rounded-xl border border-ink-800 bg-ink-900/50 p-2.5 transition-colors hover:bg-ink-900"
          >
            <Avatar name={bootstrap.profile.name} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[11.5px] font-medium text-ink-100">{bootstrap.profile.name}</span>
              <span className="mt-0.5 block truncate text-[9.5px] uppercase tracking-[0.12em] text-ink-500">
                {bootstrap.isDemo ? 'Demo workspace' : 'Your workspace'}
              </span>
            </span>
            <Settings className="h-3.5 w-3.5 text-ink-600" />
          </Link>
        ) : null}
      </div>
    </div>
  );
}

export function AppShell() {
  const { bootstrap } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);

  const crumbs = (() => {
    if (location.pathname === '/app') return [{ label: 'Overview' }];
    if (location.pathname.startsWith('/app/discover')) return [{ label: 'Discover' }, ...(new URLSearchParams(location.search).get('q') ? [{ label: 'Search' }] : [])];
    if (location.pathname.startsWith('/app/founders/')) return [{ label: 'Discover', to: '/app/discover' }, { label: 'Founder profile' }];
    if (location.pathname.startsWith('/app/compose')) return [{ label: 'Outreach', to: '/app/outreach' }, { label: 'Composer' }];
    if (location.pathname.startsWith('/app/outreach')) return [{ label: 'Outreach' }];
    if (location.pathname.startsWith('/app/database')) return [{ label: 'Database' }];
    if (location.pathname.startsWith('/app/settings')) return [{ label: 'Settings' }];
    if (location.pathname.startsWith('/app/method')) return [{ label: 'Method' }];
    return [{ label: 'Workspace' }];
  })();

  return (
    <div className="grain min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] border-r border-ink-900 bg-ink-950 lg:block">
        <SidebarBody />
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-ink-950/60 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative h-full w-[280px] animate-slide-in border-r border-ink-900 bg-ink-950 shadow-lift">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3 rounded-lg p-2 text-ink-400 hover:bg-ink-800 hover:text-paper"
              aria-label="Close menu"
            >
              <X className="h-4 w-4" />
            </button>
            <SidebarBody onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-30 border-b border-line/80 bg-paper/85 backdrop-blur-md">
          <div className="flex h-[60px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="focus-ring -ml-1 rounded-lg p-2 text-ink-600 hover:bg-ink-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to="/app" className="lg:hidden">
              <Wordmark />
            </Link>

            <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-[11.5px] text-ink-400 sm:flex">
              {crumbs.map((crumb, index) => (
                <span key={`${crumb.label}-${index}`} className="flex items-center gap-1.5">
                  {index > 0 ? <span className="text-ink-300">/</span> : null}
                  {crumb.to ? (
                    <Link to={crumb.to} className="transition-colors hover:text-ink-700">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className={index === crumbs.length - 1 ? 'font-medium text-ink-700' : ''}>{crumb.label}</span>
                  )}
                </span>
              ))}
            </nav>

            <form
              className="ml-auto hidden w-full max-w-[310px] items-center sm:flex"
              onSubmit={(event) => {
                event.preventDefault();
                const query = search.trim();
                navigate(`/app/discover${query ? `?q=${encodeURIComponent(query)}` : ''}`);
              }}
              role="search"
            >
              <div className="relative w-full">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search founders, schools, companies…"
                  className="h-8 w-full rounded-lg border border-line bg-surface/80 pl-8 pr-14 text-[11.5px] text-ink-800 placeholder:text-ink-400 focus:border-accent/40 focus:outline-none focus:ring-2 focus:ring-accent/10"
                  aria-label="Search founders"
                />
                <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-line bg-ink-50 px-1.5 py-0.5 text-[9px] text-ink-400 md:block">
                  Enter
                </kbd>
              </div>
            </form>

            <div className="ml-auto flex items-center gap-2 sm:ml-2">
              {bootstrap ? (
                <Badge tone="outline" className="hidden bg-surface/60 md:inline-flex" dot>
                  {bootstrap.stats.totalFounders} founders · {bootstrap.stats.totalStartups} companies
                </Badge>
              ) : null}
              <span className="hidden items-center gap-1.5 rounded-full border border-sage/20 bg-sage-soft/60 px-2.5 py-1 text-[10px] font-medium text-sage-dark sm:inline-flex">
                <ShieldCheck className="h-3 w-3" />
                Test mode
              </span>
              {bootstrap ? (
                <Link
                  to="/app/settings"
                  className="focus-ring flex items-center gap-2 rounded-full border border-line bg-surface p-0.5 pr-2 transition-colors hover:border-ink-300"
                  aria-label="Open profile settings"
                >
                  <Avatar name={bootstrap.profile.name} size="xs" />
                  <span className="hidden max-w-[92px] truncate text-[10.5px] font-medium text-ink-600 md:block">
                    {bootstrap.isDemo ? 'Demo' : bootstrap.profile.name.split(' ')[0]}
                  </span>
                </Link>
              ) : null}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1500px] px-4 pb-20 pt-6 sm:px-6 lg:px-8 lg:pt-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
