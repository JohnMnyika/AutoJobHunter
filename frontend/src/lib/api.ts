const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

function token() {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem('autojobhunter_token') || '';
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined)
  };

  const t = token();
  if (t) headers.Authorization = `Bearer ${t}`;

  async function requestJson(url: string) {
    const res = await fetch(url, {
      ...options,
      headers,
      cache: 'no-store'
    });

    const contentType = res.headers.get('content-type') || '';
    const text = await res.text();
    const isJson = contentType.includes('application/json');

    if (!isJson) {
      const snippet = text.slice(0, 140).replace(/\s+/g, ' ');
      throw new Error(`API returned non-JSON (${res.status}) from ${url}: ${snippet}`);
    }

    let data: { error?: string };
    try {
      data = JSON.parse(text) as { error?: string };
    } catch {
      throw new Error(`API returned invalid JSON (${res.status}) from ${url}`);
    }
    if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
    return data as T;
  }

  const primaryUrl = `${API_URL}${path}`;
  try {
    return await requestJson(primaryUrl);
  } catch (err) {
    const fallbackUrl = `/api${path}`;
    const apiUrlLooksRelative = API_URL.startsWith('/');
    const sameOriginPrimary =
      typeof window !== 'undefined' && primaryUrl.startsWith(`${window.location.origin}/`);
    const shouldRetrySameOrigin =
      typeof window !== 'undefined' && primaryUrl !== fallbackUrl && (apiUrlLooksRelative || sameOriginPrimary);
    if (!shouldRetrySameOrigin) throw err;
    return requestJson(fallbackUrl);
  }
}

export function saveToken(t: string) {
  localStorage.setItem('autojobhunter_token', t);
}

export function clearToken() {
  localStorage.removeItem('autojobhunter_token');
}
