'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
    <main className="grid min-h-screen grid-cols-2">
      <section className="flex flex-col justify-center px-20 border-r border-line">
        <h1 className="text-4xl font-bold">NewHouse <span className="text-primary">Quixadá</span></h1>
        <p className="mt-3 text-xl text-slate-300">Moradia universitária segura e verificada</p>
        <ul className="mt-8 space-y-3 text-slate-300">
          <li>✓ Fotos auditadas por moderadores</li><li>✓ Proprietários verificados</li><li>✓ Filtros por distância e estilo de vida</li>
        </ul>
      </section>
      <section className="grid place-items-center">
        <form onSubmit={submit} className="card w-[440px] space-y-4">
          <h2 className="text-xl font-semibold">Entrar</h2>
          {err && <p role="alert" className="rounded-lg bg-danger/15 p-3 text-sm text-danger">{err}</p>}
          <div><label className="label" htmlFor="email">E-mail</label><input id="email" type="email" required className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
          <div>
            <label className="label" htmlFor="senha">Senha</label>
            <div className="relative"><input id="senha" type={show ? 'text' : 'password'} required className="input pr-16" value={f.senha} onChange={(e) => setF({ ...f, senha: e.target.value })} />
              <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-2 text-xs text-slate-400">{show ? 'Ocultar' : 'Mostrar'}</button></div>
          </div>
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Entrando...' : 'Entrar'}</button>
          <div className="text-center text-xs text-slate-500">ou</div>
          <button type="button" disabled title="RF004 — em implementação" className="btn-ghost w-full">Entrar com Google (em breve)</button>
          <Link href="/cadastro" className="btn-ghost w-full">Criar nova conta</Link>
          <p className="text-center text-xs text-slate-500">🔒 Conexão criptografada HTTPS / TLS 1.3 · Conformidade LGPD</p>
        </form>
      </section>
    </main>
  );
}
