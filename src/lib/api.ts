import type {
  BootstrapResponse,
  DraftBundle,
  EmailDraft,
  EmailFinderResult,
  EmailReport,
  EmailStatus,
  FounderDetailResponse,
  FounderListResponse,
  Fact,
  OutreachEvent,
  OutreachResponse,
  Profile,
  Startup,
  TestSendResult,
} from '../../shared/types';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const response = await fetch(`/api${path}`, {
    ...init,
    headers,
    credentials: 'same-origin',
  });
  const isJson = (response.headers.get('content-type') || '').includes('application/json');
  const payload = isJson ? await response.json().catch(() => null) : await response.text();
  if (!response.ok) {
    const message =
      payload && typeof payload === 'object' && 'error' in payload
        ? String((payload as { error: unknown }).error)
        : typeof payload === 'string' && payload
          ? payload
          : `Request failed (${response.status}).`;
    throw new ApiError(response.status, message);
  }
  return payload as T;
}

export const api = {
  bootstrap: () => request<BootstrapResponse>('/bootstrap'),
  updateProfile: (patch: Record<string, unknown>) =>
    request<Profile>('/profile', { method: 'PATCH', body: JSON.stringify(patch) }),
  createProfile: (input: Record<string, unknown>) =>
    request<Profile>('/profiles', { method: 'POST', body: JSON.stringify(input) }),
  useDemo: () => request<Profile>('/session/demo', { method: 'POST' }),
  resetDemo: () =>
    request<{ profile: Profile; stats: BootstrapResponse['stats'] }>('/demo/reset', { method: 'POST' }),
  sampleCv: () =>
    request<{
      facts: Fact[];
      meta: {
        name?: string;
        email?: string;
        linkedin?: string;
        location?: string;
        characters: number;
        method: string;
      };
      sample: boolean;
    }>('/profile/cv/sample'),
  uploadCv: async (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<{ facts: Fact[]; meta: { name?: string; email?: string; linkedin?: string; location?: string; characters: number } }>(
      '/profile/cv',
      { method: 'POST', body: form },
    );
  },
  parseCvText: (text: string) =>
    request<{ facts: Fact[]; meta: { name?: string; email?: string; linkedin?: string; location?: string; characters: number } }>(
      '/profile/cv',
      { method: 'POST', body: JSON.stringify({ text, filename: 'pasted-cv.txt' }) },
    ),
  founders: (params: URLSearchParams) => request<FounderListResponse>(`/founders?${params.toString()}`),
  founder: (id: string) => request<FounderDetailResponse>(`/founders/${encodeURIComponent(id)}`),
  toggleSaved: (id: string) =>
    request<{ saved: boolean }>(`/founders/${encodeURIComponent(id)}/save`, { method: 'POST' }),
  emailRoutes: (id: string, refresh = false) =>
    request<EmailFinderResult>(`/founders/${encodeURIComponent(id)}/email-routes${refresh ? '?refresh=1' : ''}`),
  generateDraft: (input: { founderId: string; tone?: string; variant?: number; replaceEmailId?: string }) =>
    request<DraftBundle>('/drafts/generate', { method: 'POST', body: JSON.stringify(input) }),
  getEmail: (id: string) =>
    request<DraftBundle & { founder: FounderDetailResponse['founder'] }>(`/emails/${encodeURIComponent(id)}`),
  updateEmail: (id: string, patch: { subject?: string; body?: string; tone?: string }) =>
    request<DraftBundle>(`/emails/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  testSend: (id: string) =>
    request<TestSendResult>(`/emails/${encodeURIComponent(id)}/test-send`, { method: 'POST', body: '{}' }),
  setStatus: (id: string, status: EmailStatus, note?: string) =>
    request<EmailDraft>(`/emails/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, note }),
    }),
  addNote: (id: string, detail: string) =>
    request<{ ok: boolean }>(`/emails/${encodeURIComponent(id)}/note`, {
      method: 'POST',
      body: JSON.stringify({ detail }),
    }),
  outreach: (status?: string) =>
    request<OutreachResponse>(`/outreach${status ? `?status=${encodeURIComponent(status)}` : ''}`),
  startups: () => request<{ items: Startup[]; coverage: BootstrapResponse['coverage'] }>('/startups'),
  emailReport: () =>
    request<{ report: EmailReport | null; hint: string | null }>('/report/emails'),
  mailStatus: () => request<BootstrapResponse['mail']>('/mail/status'),
  stats: () => request<BootstrapResponse['stats']>('/stats'),
  addEventNote: (id: string, detail: string) =>
    request<OutreachEvent>(`/emails/${encodeURIComponent(id)}/note`, {
      method: 'POST',
      body: JSON.stringify({ detail }),
    }),
};

export function apiErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Something went wrong. Please try again.';
}
