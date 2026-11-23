'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { api, upload } from '@/lib/api';
import { useUser } from '@/lib/useUser';

const CONTAS = ['Água', 'Energia Elétrica', 'Internet Wi-Fi', 'Gás', 'IPTU'];
const REGRAS = ['Permite Visitas', 'Aceita Pets', 'Proibido Fumar', 'Silêncio após 22h'];
const TAGS = ['Casa Silenciosa', 'Ambiente de Estudo', 'República Festiva'];
const AMBIENTES: [string, string][] = [['quarto', 'Quarto'], ['banheiro', 'Banheiro'], ['fachada', 'Fachada'], ['areasComuns', 'Áreas Comuns']];

export default function NovoImovel() {
  const { user } = useUser(['PROPRIETARIO']);
  const router = useRouter();
  const [f, setF] = useState<any>({ titulo: '', tipoImovel: 'Casa', endereco: '', bairro: '', latitude: '', longitude: '', contasInclusas: [], regras: [], tags: [], publicoAlvo: 'Misto', fotos: { quarto: [], banheiro: [], fachada: [], areasComuns: [] }, quartos: [{ nome: 'Quarto 01', tipoVaga: 'INDIVIDUAL', valorMensal: '' }] });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: any) => setF((p: any) => ({ ...p, [k]: v }));
  const flip = (k: string, v: string) => set(k, f[k].includes(v) ? f[k].filter((x: string) => x !== v) : [...f[k], v]);
  const setRoom = (i: number, k: string, v: any) => set('quartos', f.quartos.map((q: any, j: number) => (j === i ? { ...q, [k]: v } : q)));

  async function addPhoto(amb: string, files: FileList | null) {
    if (!files) return;
    try { const urls = await Promise.all([...files].map((file) => upload('/uploads/foto', file).then((r) => r.url))); set('fotos', { ...f.fotos, [amb]: [...f.fotos[amb], ...urls] }); }
    catch (e: any) { setErr(e.message); }
  }
  async function submit() {
    setErr('');
    if (AMBIENTES.some(([k]) => !f.fotos[k].length)) return setErr('É obrigatório enviar fotos do quarto, banheiro, fachada e áreas comuns');
    setBusy(true);
    try {
      await api('/properties', { json: { ...f, latitude: Number(f.latitude), longitude: Number(f.longitude), quartos: f.quartos.map((q: any) => ({ ...q, valorMensal: Number(q.valorMensal) })) } });
      router.push('/proprietario');
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  const chips = (key: string, opts: string[]) => <div className="flex flex-wrap gap-2">{opts.map((o) => <span key={o} onClick={() => flip(key, o)} className={`chip ${f[key].includes(o) ? 'chip-on' : ''}`}>{o}</span>)}</div>;

  return (<>
    <Navbar user={user} />
    <div className="mx-auto max-w-[1200px] px-6 py-8"><div className="card space-y-8">
      <h1 className="text-xl font-semibold">Cadastrar Novo Imóvel e Anúncio</h1>
      {err && <p role="alert" className="rounded-lg bg-danger/15 p-3 text-sm text-danger">{err}</p>}
      <div className="grid grid-cols-2 gap-8">
        <section className="space-y-4"><h2 className="font-medium">1. Identificação</h2>
          <div><label className="label">Título</label><input className="input" value={f.titulo} onChange={(e) => set('titulo', e.target.value)} /></div>
          <div><label className="label">Tipo de Imóvel</label><select className="input" value={f.tipoImovel} onChange={(e) => set('tipoImovel', e.target.value)}><option>Casa</option><option>Kitnet</option><option>Apartamento</option></select></div>
          <div><label className="label">Endereço</label><input className="input" value={f.endereco} onChange={(e) => set('endereco', e.target.value)} /></div>
          <div><label className="label">Bairro</label><input className="input" value={f.bairro} onChange={(e) => set('bairro', e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-3"><div><label className="label">Latitude</label><input className="input" placeholder="-4.97..." value={f.latitude} onChange={(e) => set('latitude', e.target.value)} /></div><div><label className="label">Longitude</label><input className="input" placeholder="-39.01..." value={f.longitude} onChange={(e) => set('longitude', e.target.value)} /></div></div>
        </section>
        <section className="space-y-4"><h2 className="font-medium">2. Contas e 3. Regras</h2>
          <div><p className="label">Contas inclusas</p>{chips('contasInclusas', CONTAS)}</div>
          <div><p className="label">Regras do local</p>{chips('regras', REGRAS)}</div>
          <div><p className="label">Perfil da casa</p>{chips('tags', TAGS)}</div>
          <div><label className="label">Público</label><select className="input" value={f.publicoAlvo} onChange={(e) => set('publicoAlvo', e.target.value)}><option>Misto</option><option>Mulheres</option><option>Homens</option></select></div>
        </section>
      </div>
      <section className="space-y-3"><h2 className="font-medium">4. Quartos</h2>
        {f.quartos.map((q: any, i: number) => (<div key={i} className="grid grid-cols-[1fr_1fr_1fr_auto] gap-3">
          <input className="input" placeholder="Nome" value={q.nome} onChange={(e) => setRoom(i, 'nome', e.target.value)} />
          <select className="input" value={q.tipoVaga} onChange={(e) => setRoom(i, 'tipoVaga', e.target.value)}><option value="INDIVIDUAL">Quarto Individual</option><option value="COMPARTILHADO">Quarto Compartilhado</option><option value="IMOVEL_COMPLETO">Imóvel Completo</option></select>
          <input className="input" type="number" placeholder="Valor mensal (R$)" value={q.valorMensal} onChange={(e) => setRoom(i, 'valorMensal', e.target.value)} />
          {f.quartos.length > 1 && <button className="btn-ghost" onClick={() => set('quartos', f.quartos.filter((_: any, j: number) => j !== i))}>✕</button>}</div>))}
        <button className="btn-ghost" onClick={() => set('quartos', [...f.quartos, { nome: `Quarto ${String(f.quartos.length + 1).padStart(2, '0')}`, tipoVaga: 'INDIVIDUAL', valorMensal: '' }])}>+ Adicionar quarto</button>
      </section>
      <section className="space-y-3"><h2 className="font-medium">Fotos obrigatórias</h2>
        <div className="grid grid-cols-4 gap-4">{AMBIENTES.map(([k, l]) => (
          <label key={k} className={`grid h-32 cursor-pointer place-items-center rounded-xl border-2 border-dashed text-center text-sm ${f.fotos[k].length ? 'border-ok text-ok' : 'border-line text-slate-400'}`}>
            <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => addPhoto(k, e.target.files)} />{l}<br />{f.fotos[k].length ? `${f.fotos[k].length} foto(s)` : 'Enviar fotos'}</label>))}</div>
      </section>
      <div className="flex justify-end"><button className="btn-primary" disabled={busy} onClick={submit}>{busy ? 'Enviando...' : 'Publicar (enviar para análise)'}</button></div>
    </div></div>
  </>);
}
