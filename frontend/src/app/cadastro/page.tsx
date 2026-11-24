'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, setToken, upload } from '@/lib/api';
import { HOME } from '@/lib/home';

const ROTINA = ['Noturno', 'Diurno', 'Silêncio Absoluto'];
const HABITOS = ['Não Fumante', 'Aceita Pets', 'Recebe Visitas', 'Organizado'];

export default function Cadastro() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [f, setF] = useState<any>({ role: 'ESTUDANTE', nome: '', cpf: '', telefone: '', email: '', senha: '', universidade: 'UFC - Campus Quixadá', matricula: '', semestreIngresso: '', estiloVida: [], buscaCompartilhado: false });
  const [file, setFile] = useState<File | null>(null);
  const [lgpd, setLgpd] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: any) => setF((p: any) => ({ ...p, [k]: v }));
  const isStudent = f.role === 'ESTUDANTE';
  const last = isStudent ? 3 : 2;
  const toggle = (t: string) => set('estiloVida', f.estiloVida.includes(t) ? f.estiloVida.filter((x: string) => x !== t) : [...f.estiloVida, t]);
  const strong = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(f.senha);

  function next() {
    setErr('');
    if (step === 1) {
      if (!/^[\p{L}]+(?:[ '-][\p{L}]+)*$/u.test(f.nome.trim()) || f.nome.trim().length > 100)
        return setErr('Informe um nome com até 100 caracteres, usando letras, espaços, hífens ou apóstrofos.');
      if (!f.email || !strong) return setErr('Preencha o e-mail e uma senha com 8+ caracteres, letras e números.');
      if (f.cpf && !/^\d{11}$/.test(f.cpf)) return setErr('O CPF deve conter 11 dígitos.');
      if (f.telefone && !/^\d{10,11}$/.test(f.telefone)) return setErr('O telefone deve conter 10 ou 11 dígitos.');
    }
    if (step === 2 && !isStudent && !file) return setErr('Anexe o documento solicitado.');
    if (step === 2 && isStudent && f.matricula && !/^\d{1,6}$/.test(f.matricula))
      return setErr('A matrícula deve conter no máximo 6 dígitos.');
    if (step < last) setStep(step + 1); else finish();
  }

  async function finish() {
    if (!lgpd && isStudent) return setErr('É necessário aceitar os Termos de Uso e a Política de Privacidade.');
    setBusy(true);
    try {
      const { token, user } = await api('/auth/register', { json: {
        ...f,
        nome: f.nome.trim(),
        cpf: f.cpf || undefined,
        telefone: f.telefone || undefined,
        universidade: isStudent ? f.universidade : undefined,
        matricula: isStudent ? f.matricula || undefined : undefined,
      } });
      setToken(token);
      if (file) await upload('/uploads/documento', file);
      router.push(HOME[user.role]);
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }

  const steps = ['Dados Pessoais', isStudent ? 'Vínculo Acadêmico' : 'Documento', ...(isStudent ? ['Estilo de Vida'] : [])];
  return (
    <main className="grid min-h-screen place-items-center py-10">
      <div className="card w-[720px] space-y-6">
        <ol className="flex gap-2 text-xs">{steps.map((s, i) => <li key={s} className={`flex-1 rounded-lg border p-2 ${i + 1 === step ? 'border-primary text-white' : 'border-line text-slate-500'}`}>Etapa {i + 1} · {s}</li>)}</ol>
        {err && <p role="alert" className="rounded-lg bg-danger/15 p-3 text-sm text-danger">{err}</p>}

        {step === 1 && (<div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {[['ESTUDANTE', '🎓 Sou Estudante'], ['PROPRIETARIO', '🏠 Sou Proprietário']].map(([v, l]) => (
              <button key={v} onClick={() => set('role', v)} className={`rounded-xl border-2 p-4 text-left ${f.role === v ? 'border-primary' : 'border-line'}`}>{l}</button>))}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Nome Completo</label><input className="input" maxLength={100} value={f.nome} onChange={(e) => set('nome', e.target.value.replace(/[^\p{L} '-]/gu, ''))} /></div>
            <div><label className="label">CPF</label><input className="input" inputMode="numeric" maxLength={11} value={f.cpf} onChange={(e) => set('cpf', e.target.value.replace(/\D/g, '').slice(0, 11))} /></div>
            <div><label className="label">Telefone (WhatsApp)</label><input className="input" inputMode="numeric" maxLength={11} value={f.telefone} onChange={(e) => set('telefone', e.target.value.replace(/\D/g, '').slice(0, 11))} /></div>
            <div><label className="label">E-mail</label><input type="email" className="input" value={f.email} onChange={(e) => set('email', e.target.value)} /></div>
            <div className="col-span-2"><label className="label">Criar Senha</label><input type="password" className="input" value={f.senha} onChange={(e) => set('senha', e.target.value)} />
              <p className={`mt-1 text-xs ${strong ? 'text-ok' : 'text-slate-500'}`}>{strong ? 'Senha forte' : 'Mínimo 8 caracteres, com letras e números'}</p></div>
          </div>
        </div>)}

        {step === 2 && (<div className="space-y-4">
          {isStudent && (<div className="grid grid-cols-3 gap-4">
            <div><label className="label">Universidade</label><select className="input" value={f.universidade} onChange={(e) => set('universidade', e.target.value)}><option>UFC - Campus Quixadá</option><option>UECE - FECLESC</option><option>IFCE</option><option>Unicatólica</option></select></div>
            <div><label className="label">Número de Matrícula</label><input className="input" inputMode="numeric" maxLength={6} value={f.matricula} onChange={(e) => set('matricula', e.target.value.replace(/\D/g, '').slice(0, 6))} /></div>
            <div><label className="label">Semestre de Ingresso</label><input className="input" placeholder="2026.1" value={f.semestreIngresso} onChange={(e) => set('semestreIngresso', e.target.value)} /></div>
          </div>)}
          <label className="grid h-40 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-line text-sm text-slate-400">
            <input type="file" accept=".pdf,image/*" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            {file ? <span className="badge bg-primary/20 text-primary">{file.name}</span> : isStudent ? 'Declaração de matrícula ou atestado de vínculo (opcional por enquanto)' : 'Anexar documento oficial com foto (PDF/Imagem)'}
          </label>
          {isStudent && <p className="text-xs text-slate-500">Você poderá enviar a declaração depois, em Minha conta.</p>}
          <p className="text-xs text-slate-500">Sua conta ficará "Em Análise" até a validação pela equipe.</p>
        </div>)}

        {step === 3 && (<div className="space-y-4">
          <p className="text-slate-300">Ajude-nos a encontrar colegas de quarto e imóveis compatíveis</p>
          {[['Rotina de Estudos', ROTINA], ['Hábitos', HABITOS]].map(([t, opts]: any) => (
            <div key={t}><p className="label">{t}</p><div className="flex flex-wrap gap-2">{opts.map((o: string) => <span key={o} onClick={() => toggle(o)} className={`chip ${f.estiloVida.includes(o) ? 'chip-on' : ''}`}>{o}</span>)}</div></div>))}
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.buscaCompartilhado} onChange={(e) => set('buscaCompartilhado', e.target.checked)} /> Busco quarto compartilhado / república</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={lgpd} onChange={(e) => setLgpd(e.target.checked)} /> Concordo com os Termos de Uso e Política de Privacidade (LGPD)</label>
        </div>)}

        <div className="flex justify-between">
          {step > 1 ? <button className="btn-ghost" onClick={() => setStep(step - 1)}>Voltar</button> : <Link href="/login" className="btn-ghost">Já tenho conta</Link>}
          <button className={step === last ? 'btn-ok' : 'btn-primary'} onClick={next} disabled={busy}>{step === last ? (busy ? 'Enviando...' : 'Finalizar Cadastro') : `Avançar para Etapa ${step + 1}`}</button>
        </div>
      </div>
    </main>
  );
}
