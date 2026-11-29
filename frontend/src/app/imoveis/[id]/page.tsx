'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Modal from '@/components/Modal';
import { api, brl, dist } from '@/lib/api';
import { formatPropertySpecifications } from '@/lib/property-specifications';
import { useUser } from '@/lib/useUser';

const MOTIVOS = ['Fotos falsas / suspeita de golpe', 'Valor abusivo ou divergente', 'Discriminação / regras ilegais', 'Informações inconsistentes', 'Outro motivo'];

export default function Detalhes() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useUser();
  const [r, setR] = useState<any>(null);
  const [modal, setModal] = useState<'visita' | 'denuncia' | null>(null);
  const [msg, setMsg] = useState('');
  const [v, setV] = useState({ tipo: 'PRESENCIAL', data: '', horario: '14:00', observacao: '' });
  const [d, setD] = useState({ motivo: MOTIVOS[0], detalhes: '' });

  useEffect(() => { api(`/rooms/${id}`).then(setR).catch(() => setR(false)); }, [id]);
  if (r === false) return <><Navbar user={user} /><p className="p-10 text-center">Anúncio indisponível.</p></>;
  if (!r) return <><Navbar user={user} /><p className="p-10 text-center">Carregando...</p></>;

  const needLogin = () => { if (!user) { router.push('/login'); return true; } return false; };
  const photos = [
    ...(r.fotos?.capa ?? []),
    ...Object.entries(r.fotos ?? {}).filter(([group]) => group !== 'capa').flatMap(([, images]) => images as string[]),
  ];
  const specifications = formatPropertySpecifications(r.tipoImovel, r.especificacoes ?? {});

  async function chat() {
    if (needLogin()) return;
    const c = await api('/conversations', { json: { roomId: id } });
    router.push(`/mensagens?c=${c.id}`);
  }
  async function visita() {
    try { await api('/visits', { json: { roomId: id, ...v } }); setModal(null); setMsg('Solicitação de visita enviada. Aguarde o aceite do proprietário.'); }
    catch (e: any) { setMsg(e.message); }
  }
  async function denunciar() {
    try { await api('/reports', { json: { roomId: id, ...d } }); setModal(null); router.push('/catalogo'); }
    catch (e: any) { setMsg(e.message); }
  }
  async function fav() { if (!needLogin()) { await api(`/favorites/${id}`, { method: 'POST' }); setMsg('Salvo nos favoritos.'); } }

  return (<>
    <Navbar user={user} />
    <div className="mx-auto grid max-w-[1200px] grid-cols-[1fr_360px] gap-8 px-6 py-8">
      <div className="space-y-6">
        <div className="grid grid-cols-4 grid-rows-2 gap-2 h-[380px] overflow-hidden rounded-xl">
          {photos.slice(0, 5).map((p, i) => <img key={p} src={p} alt="" className={`h-full w-full object-cover ${i === 0 ? 'col-span-2 row-span-2' : ''}`} />)}
        </div>
        <h1 className="text-2xl font-bold">{r.titulo} · {r.nome}</h1>
        <p className="text-slate-400">{r.endereco}{r.numero ? `, ${r.numero}` : ''} — {r.bairro}{r.cep ? ` · CEP ${r.cep}` : ''}</p>
        {r.descricao?.trim() && (
          <section className="card space-y-2">
            <h2 className="font-semibold">Descrição do imóvel</h2>
            <p className="whitespace-pre-wrap text-sm text-slate-300">{r.descricao}</p>
          </section>
        )}
        <div className="flex flex-wrap gap-2">
          <span className="badge bg-line">{r.tipoImovel}</span>
          <span className="badge bg-primary/20 text-primary">{r.tipoVaga.replace('_', ' ')}</span>
          {r.contasInclusas.map((c: string) => <span key={c} className="badge bg-line">{c} inclusa</span>)}
          {[...r.tags, ...r.regras].map((t: string) => <span key={t} className="badge bg-line">{t}</span>)}
        </div>
        {specifications.length > 0 && (
          <section className="card">
            <h2 className="mb-3 font-semibold">Características do imóvel</h2>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {specifications.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3 border-b border-line pb-2">
                  <dt className="text-slate-400">{label}</dt>
                  <dd className="text-right">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        <div className="card"><h2 className="mb-3 font-semibold">Avaliações {r.avaliacaoMedia && `· ★ ${r.avaliacaoMedia.toFixed(1)}`}</h2>
          {r.avaliacoes.length === 0 ? <p className="text-sm text-slate-400">Ainda sem avaliações.</p> : r.avaliacoes.map((a: any, i: number) => <p key={i} className="border-t border-line py-2 text-sm">★ {a.nota} — {a.comentario}</p>)}</div>
      </div>
      <aside className="card sticky top-24 h-fit space-y-4">
        <div className="text-3xl font-bold">{brl(r.valorMensal)}<span className="text-sm font-normal text-slate-400">/mês</span></div>
        <p className="text-sm text-slate-300">{dist(r.distanciaM)}</p>
        <div className="rounded-lg bg-bg p-3 text-sm">{r.owner.nome} {r.owner.verificado && <span className="badge bg-ok/20 text-ok ml-1">✓ Proprietário Verificado</span>}</div>
        {msg && <p className="rounded-lg bg-primary/15 p-3 text-sm">{msg}</p>}
        {(!user || user.role === 'ESTUDANTE') && (<>
          <button className="btn-primary w-full" onClick={() => !needLogin() && setModal('visita')}>📅 Agendar Visita</button>
          <button className="btn-ghost w-full" onClick={chat}>Conversar com Proprietário</button>
          <button className="btn-ghost w-full" onClick={fav}>♡ Salvar nos Favoritos</button>
          <button className="w-full text-xs text-danger underline" onClick={() => !needLogin() && setModal('denuncia')}>⚑ Reportar Anúncio</button>
        </>)}
      </aside>
    </div>

    {modal === 'visita' && <Modal title="Agendar Visita ao Imóvel" onClose={() => setModal(null)}>
      <div className="space-y-4">
        <div className="flex gap-2">{[['PRESENCIAL', 'Visita Presencial'], ['VIDEO', 'Videochamada']].map(([k, l]) => <span key={k} onClick={() => setV({ ...v, tipo: k })} className={`chip ${v.tipo === k ? 'chip-on' : ''}`}>{l}</span>)}</div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Data</label><input type="date" className="input" value={v.data} onChange={(e) => setV({ ...v, data: e.target.value })} /></div>
          <div><label className="label">Horário</label><div className="flex gap-2">{['09:00', '14:00', '16:30'].map((h) => <span key={h} onClick={() => setV({ ...v, horario: h })} className={`chip ${v.horario === h ? 'chip-on' : ''}`}>{h}</span>)}</div></div>
        </div>
        <textarea className="input" rows={3} placeholder="Observação para o proprietário..." value={v.observacao} onChange={(e) => setV({ ...v, observacao: e.target.value })} />
        <p className="text-xs text-slate-500">O proprietário precisa aceitar. Você receberá lembretes automáticos.</p>
        <div className="flex justify-end gap-2"><button className="btn-ghost" onClick={() => setModal(null)}>Cancelar</button><button className="btn-ok" disabled={!v.data} onClick={visita}>Enviar Solicitação de Visita</button></div>
      </div></Modal>}

    {modal === 'denuncia' && <Modal title="Reportar Anúncio" onClose={() => setModal(null)}>
      <div className="space-y-3">
        {MOTIVOS.map((m) => <label key={m} className="flex items-center gap-2 text-sm"><input type="radio" checked={d.motivo === m} onChange={() => setD({ ...d, motivo: m })} /> {m}</label>)}
        <textarea className="input" rows={3} placeholder="Descreva os detalhes para nossa equipe de moderação..." value={d.detalhes} onChange={(e) => setD({ ...d, detalhes: e.target.value })} />
        <p className="text-xs text-slate-500">O anúncio será ocultado preventivamente até a análise.</p>
        <div className="flex justify-end gap-2"><button className="btn-ghost" onClick={() => setModal(null)}>Cancelar</button><button className="btn-danger" onClick={denunciar}>Enviar Denúncia</button></div>
      </div></Modal>}
  </>);
}
