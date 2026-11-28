const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';
export const WS = process.env.NEXT_PUBLIC_WS_URL ?? 'http://localhost:3001';

// NOTE: localStorage é simples para o MVP; em produção prefira cookie httpOnly (mitiga XSS).
export const getToken = () => (typeof window === 'undefined' ? null : localStorage.getItem('nh_token'));
export const setToken = (t: string) => localStorage.setItem('nh_token', t);
export const clearToken = () => localStorage.removeItem('nh_token');

export async function api<T = any>(path: string, opts: { method?: string; json?: any } = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API}${path}`, {
    method: opts.method ?? (opts.json ? 'POST' : 'GET'),
    headers: { ...(opts.json ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: opts.json ? JSON.stringify(opts.json) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(Array.isArray(data.message) ? data.message.join(', ') : data.message ?? 'Erro inesperado');
  return data;
}

export async function upload(path: string, file: File): Promise<any> {
  const fd = new FormData();
  fd.append('file', file);
  const res = await fetch(`${API}${path}`, { method: 'POST', headers: { Authorization: `Bearer ${getToken()}` }, body: fd });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message ?? 'Falha no upload');
  return data;
}

export async function openPrivate(path: string) {
  const res = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${getToken()}` } });
  if (!res.ok) return alert('Documento não encontrado');
  window.open(URL.createObjectURL(await res.blob()), '_blank');
}

export const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const dist = (m?: number | null, origin = 'da UFC') => (m == null ? '' : m < 1000 ? `${m} m ${origin}` : `${(m / 1000).toFixed(1)} km ${origin}`);
