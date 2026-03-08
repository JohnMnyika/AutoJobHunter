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

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    cache: 'no-store'
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export function saveToken(t: string) {
  localStorage.setItem('autojobhunter_token', t);
}

export function clearToken() {
  localStorage.removeItem('autojobhunter_token');
}
