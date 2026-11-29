'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AuthShell from '@/components/AuthShell';
import { api, setToken } from '@/lib/api';
import { HOME } from '@/lib/home';



export default function Login() {
  const router = useRouter();
  const [f, setF] = useState({ email: '', senha: '' });
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const { token, user } = await api('/auth/login', { json: f });
      setToken(token); router.push(HOME[user.role]);
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }

  return (
    <AuthShell>
      <form onSubmit={submit} className="card w-full max-w-[440px] space-y-4">
        <h2 className="text-xl font-semibold">Entrar</h2>
        {err && <p role="alert" className="rounded-lg bg-danger/15 p-3 text-sm text-danger">{err}</p>}
        <div><label className="label" htmlFor="email">E-mail</label><input id="email" type="email" required className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
        <div>
          <label className="label" htmlFor="senha">Senha</label>
          <div className="relative"><input id="senha" type={show ? 'text' : 'password'} required className="input pr-16" value={f.senha} onChange={(e) => setF({ ...f, senha: e.target.value })} />
            <button
              type="button"
              onClick={() => setShow(!show)}
              aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}
              aria-pressed={show}
              className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded text-slate-400 transition hover:text-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
                <path d="M2.25 12s3.5-6.75 9.75-6.75S21.75 12 21.75 12s-3.5 6.75-9.75 6.75S2.25 12 2.25 12Z" />
                <circle cx="12" cy="12" r="3" />
                {show && <path d="m3 3 18 18" />}
              </svg>
            </button></div>
        </div>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Entrando...' : 'Entrar'}</button>
        <Link href="/cadastro" className="btn-ghost w-full">Criar nova conta</Link>
      </form>
    </AuthShell>
  );
}
