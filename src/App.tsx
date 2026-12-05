import { Link, Route, Routes } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowRight } from 'lucide-react';
import { useApp } from './context/AppContext';
import { AppShell } from './components/AppShell';
import { ToastViewport, Button, buttonStyles, PageLoader } from './components/ui';
import { Wordmark } from './components/Logo';
import { Landing } from './pages/Landing';
import { Onboarding } from './pages/Onboarding';
import { Dashboard } from './pages/Dashboard';
import { Discover } from './pages/Discover';
import { FounderProfile } from './pages/FounderProfile';
import { Compose } from './pages/Compose';
import { Outreach } from './pages/Outreach';
import { DatabasePage } from './pages/Database';
import { Settings } from './pages/Settings';
import { Method } from './pages/Method';

function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center px-6">
      <div className="max-w-md text-center">
        <p className="label-eyebrow">404</p>
        <h1 className="display mt-2 text-5xl text-ink-950">A cold trail.</h1>
        <p className="mt-3 text-[13px] leading-6 text-ink-500">
          That page does not exist. The founders are all still in the database, though.
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <Link to="/app" className={buttonStyles({ variant: 'dark' })}>
            Go to workspace
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link to="/" className={buttonStyles({ variant: 'secondary' })}>
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const { loading, error, bootstrap, refresh } = useApp();

  if (loading && !bootstrap) {
    return (
      <div className="grid min-h-screen place-items-center">
        <div className="flex flex-col items-center gap-5">
          <Wordmark tagline />
          <PageLoader />
        </div>
      </div>
    );
  }

  if (error && !bootstrap) {
    return (
      <div className="grid min-h-screen place-items-center px-6">
        <div className="max-w-md text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-accent-soft text-accent-ink">
            <AlertCircle className="h-5 w-5" />
          </span>
          <h1 className="display mt-4 text-3xl text-ink-950">The API is not answering.</h1>
          <p className="mt-2 text-[12.5px] leading-6 text-ink-500">{error}</p>
          <p className="mt-2 text-[11px] leading-5 text-ink-400">
            Start the app with <code className="rounded bg-ink-100 px-1.5 py-0.5 text-[10.5px]">npm run dev</code>, or run the
            production build with <code className="rounded bg-ink-100 px-1.5 py-0.5 text-[10.5px]">npm run build && npm start</code>.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <Button variant="primary" onClick={() => void refresh()}>Try again</Button>
            <Link to="/" className={buttonStyles({ variant: 'secondary' })}>
              <ArrowLeft className="h-4 w-4" />
              Back home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/app" element={<AppShell />}>
          <Route index element={<Dashboard />} />
          <Route path="discover" element={<Discover />} />
          <Route path="founders/:founderId" element={<FounderProfile />} />
          <Route path="compose/email/:emailId" element={<Compose />} />
          <Route path="compose/:founderId" element={<Compose />} />
          <Route path="outreach" element={<Outreach />} />
          <Route path="database" element={<DatabasePage />} />
          <Route path="settings" element={<Settings />} />
          <Route path="method" element={<Method />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
      <ToastViewport />
    </>
  );
}
