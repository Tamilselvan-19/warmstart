import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { BootstrapResponse, Profile } from '../../shared/types';
import { api, apiErrorMessage } from '../lib/api';

type ToastTone = 'success' | 'error' | 'info';

export interface Toast {
  id: string;
  title: string;
  message?: string;
  tone: ToastTone;
}

interface AppContextValue {
  bootstrap: BootstrapResponse | null;
  loading: boolean;
  error: string | null;
  refresh: (quiet?: boolean) => Promise<BootstrapResponse | null>;
  setProfile: (profile: Profile) => void;
  openDemo: () => Promise<void>;
  resetDemo: () => Promise<void>;
  toasts: Toast[];
  toast: (title: string, options?: { message?: string; tone?: ToastTone }) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [bootstrap, setBootstrap] = useState<BootstrapResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (title: string, options?: { message?: string; tone?: ToastTone }) => {
      const id = `toast-${Date.now()}-${Math.random().toString(16).slice(2)}`;
      setToasts((current) => [...current.slice(-2), { id, title, message: options?.message, tone: options?.tone || 'info' }]);
      window.setTimeout(() => dismissToast(id), 4600);
    },
    [dismissToast],
  );

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const data = await api.bootstrap();
      setBootstrap(data);
      setError(null);
      return data;
    } catch (loadError) {
      setError(apiErrorMessage(loadError));
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const refresh = useCallback(
    async (quiet = false) => {
      const data = await load(quiet);
      return data;
    },
    [load],
  );

  const setProfile = useCallback((profile: Profile) => {
    setBootstrap((current) => (current ? { ...current, profile, isDemo: profile.id === current.demoProfileId } : current));
  }, []);

  const openDemo = useCallback(async () => {
    try {
      await api.useDemo();
      await load(true);
      toast('Demo workspace loaded', {
        message: 'Aarav Mehta, 58 curated founders, and three sample outreach records.',
        tone: 'success',
      });
    } catch (demoError) {
      toast('Could not open the demo', { message: apiErrorMessage(demoError), tone: 'error' });
      throw demoError;
    }
  }, [load, toast]);

  const resetDemo = useCallback(async () => {
    try {
      await api.resetDemo();
      await load(true);
      toast('Workspace reset', {
        message: 'Sample drafts, saves, events, and the demo profile are back to their original state.',
        tone: 'success',
      });
    } catch (resetError) {
      toast('Could not reset the workspace', { message: apiErrorMessage(resetError), tone: 'error' });
      throw resetError;
    }
  }, [load, toast]);

  const value = useMemo<AppContextValue>(
    () => ({
      bootstrap,
      loading,
      error,
      refresh,
      setProfile,
      openDemo,
      resetDemo,
      toasts,
      toast,
      dismissToast,
    }),
    [bootstrap, loading, error, refresh, setProfile, openDemo, resetDemo, toasts, toast, dismissToast],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider.');
  return context;
}
