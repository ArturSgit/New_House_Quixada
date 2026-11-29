'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Modal from '@/components/Modal';
import { api, brl } from '@/lib/api';
import { useUser } from '@/lib/useUser';

const BADGE: Record<string, string> = { ATIVO: 'bg-ok/20 text-ok', ALUGADO: 'bg-slate-500/30 text-slate-300', EM_ANALISE: 'bg-warn/20 text-warn', OCULTO: 'bg-danger/20 text-danger', REJEITADO: 'bg-danger/20 text-danger' };
const LABEL: Record<string, string> = { ATIVO: 'Disponível', ALUGADO: 'Alugado (Pausado)', EM_ANALISE: 'Aguardando aprovação', OCULTO: 'Oculto (denúncia)', REJEITADO: 'Rejeitado' };

export default function Dashboard() {
  const { user } = useUser(['PROPRIETARIO']);
  const [rooms, setRooms] = useState<any[]>([]);
  const [visits, setVisits] = useState<any[]>([]);
  const [stays, setStays] = useState<any[]>([]);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [stayForm, setStayForm] = useState({ roomId: '', emailEstudante: '' });
  const [review, setReview] = useState<any>(null);
  const [err, setErr] = useState('');

  const load = () => {
    api('/properties/mine').then(setRooms); api('/visits/mine').then(setVisits); api('/stays/mine').then(setStays);
  };
  useEffect(() => {
    if (!user) return;
    load();
    const refreshUnread = () => {
      api<{ count: number }>('/conversations/unread-count')
        .then(({ count }) => setUnreadMessages(count))
        .catch((error) => console.error('Não foi possível atualizar a contagem de mensagens não lidas.', error));
    };
    const interval = window.setInterval(refreshUnread, 30000);
    window.addEventListener('focus', refreshUnread);
    window.addEventListener('messages:read', refreshUnread);
    refreshUnread();
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshUnread);
      window.removeEventListener('messages:read', refreshUnread);
    };
  }, [user?.id]); // eslint-disable-line

  const run = async (fn: () => Promise<any>) => { setErr(''); try { await fn(); load(); } catch (e: any) { setErr(e.message); } };
  const toggle = (r: any) => run(() => api(`/rooms/${r.id}/status`, { method: 'PATCH', json: { status: r.status === 'ATIVO' ? 'ALUGADO' : 'ATIVO' } }));
  const remove = (r: any) => {
    if (window.confirm(`Tem certeza que deseja excluir o anúncio "${r.titulo}"? Essa ação não pode ser desfeita.`))
      run(() => api(`/rooms/${r.id}`, { method: 'DELETE' }));
  };
  const answer = (id: string, status: string) => run(() => api(`/visits/${id}`, { method: 'PATCH', json: { status } }));
  const addStay = () => run(() => api('/stays', { json: stayForm }));
  const closeStay = (id: string) => run(() => api(`/stays/${id}/encerrar`, { method: 'PATCH' }));

  const activeRoomsCount = rooms.filter((room) => room.status === 'ATIVO').length;
  const pendingVisitsCount = visits.filter((visit) => visit.status === 'PENDENTE').length;

  return (<>
    <Navbar user={user} />
    <div className="mx-auto max-w-[1200px] space-y-8 px-6 py-8">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold">Seu espaço, bem administrado</h1>
        <p className="text-sm text-slate-400">Acompanhe anúncios, visitas e novas conversas.</p>
        <div className="grid gap-3 pt-2 sm:grid-cols-3">
          <div className="card">
            <p className="text-sm text-slate-400">Anúncios ativos</p>
            <p className="text-2xl font-bold">{activeRoomsCount}</p>
          </div>
          <Link href="/visitas" className="card transition hover:border-primary/60">
            <p className="text-sm text-slate-400">Visitas pendentes</p>
            <p className={`text-2xl font-bold ${pendingVisitsCount > 0 ? 'text-warn' : ''}`}>{pendingVisitsCount}</p>
          </Link>
          <Link href="/mensagens" className="card transition hover:border-primary/60">
            <p className="text-sm text-slate-400">Novas mensagens</p>
            <div className="flex items-center gap-2">
              <p className={`text-2xl font-bold ${unreadMessages > 0 ? 'text-primary' : ''}`}>{unreadMessages}</p>
              {unreadMessages > 0 && <span className="badge bg-primary/20 text-primary">Não lidas</span>}
            </div>
          </Link>
        </div>
      </header>
      {user && user.statusVerificacao !== 'VERIFICADO' && <p className="rounded-lg bg-warn/15 p-4 text-sm text-warn">Seu cadastro ainda não foi verificado. Você poderá criar anúncios após a aprovação do administrador.{user.motivoRecusa && ` Motivo: ${user.motivoRecusa}`}</p>}
      {err && <p role="alert" className="rounded-lg bg-danger/15 p-3 text-sm text-danger">{err}</p>}
      {rooms.some((room) => room.status === 'EM_ANALISE') && (
        <p role="status" className="rounded-lg bg-warn/15 p-4 text-sm text-warn">
          Seu anúncio foi enviado e está aguardando aprovação da equipe. Ele só aparecerá no catálogo após a aprovação.
        </p>
      )}

      <section className="card">
        <div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">Meus Anúncios</h2><Link href="/proprietario/novo" className="btn-primary">+ Criar Anúncio</Link></div>
        <table className="w-full text-sm"><thead className="text-left text-slate-400"><tr><th className="py-2">Imóvel</th><th>Tipo de Vaga</th><th>Preço</th><th>Status</th><th>Controle Rápido</th></tr></thead><tbody>
          {rooms.map((r) => (<tr key={r.id} className="border-t border-line"><td className="py-3">{r.titulo}</td><td>{r.tipoVaga.replace('_', ' ')}</td><td>{brl(r.valorMensal)}</td>
            <td><span className={`badge ${BADGE[r.status]}`}>{LABEL[r.status]}</span>{r.motivoRejeicao && <div className="text-xs text-slate-400">{r.motivoRejeicao}</div>}</td>
            <td className="flex flex-wrap gap-2 py-3">{!['OCULTO', 'REJEITADO'].includes(r.status) && <Link href={`/imoveis/${r.id}`} className="btn-ghost">Ver anúncio</Link>}{['ATIVO', 'ALUGADO'].includes(r.status) && <button className="btn-ghost" onClick={() => toggle(r)}>{r.status === 'ATIVO' ? 'Marcar como Alugado' : 'Reativar Anúncio'}</button>}<button className="btn-danger" onClick={() => remove(r)}>Excluir</button></td></tr>))}
          {rooms.length === 0 && <tr><td colSpan={5} className="py-6 text-center text-slate-500">Nenhum anúncio ainda.</td></tr>}
        </tbody></table>
      </section>

      <section className="card"><h2 className="mb-4 font-semibold">Visitas Agendadas</h2>
        {visits.length === 0 && <p className="text-sm text-slate-500">Nenhuma solicitação.</p>}
        {visits.map((v) => (<div key={v.id} className="flex items-center justify-between border-t border-line py-3 text-sm">
          <div><b>{v.titulo}</b> · {v.estudante}<div className="text-xs text-slate-400">{v.tipo === 'VIDEO' ? 'Videochamada' : 'Presencial'} · {v.data} às {v.horario} {v.observacao && `· ${v.observacao}`}</div></div>
          {v.status === 'PENDENTE' ? <div className="flex gap-2"><button className="btn-ok" onClick={() => answer(v.id, 'ACEITA')}>Aceitar</button><button className="btn-ghost" onClick={() => answer(v.id, 'RECUSADA')}>Recusar</button></div> : <span className="badge bg-line">{v.status}</span>}
        </div>))}
      </section>

      <section className="card"><h2 className="mb-4 font-semibold">Moradias e Avaliações</h2>
        <div className="mb-4 flex gap-2">
          <select className="input max-w-xs" value={stayForm.roomId} onChange={(e) => setStayForm({ ...stayForm, roomId: e.target.value })}><option value="">Quarto...</option>{rooms.map((r) => <option key={r.id} value={r.id}>{r.titulo}</option>)}</select>
          <input className="input max-w-xs" placeholder="E-mail do estudante" value={stayForm.emailEstudante} onChange={(e) => setStayForm({ ...stayForm, emailEstudante: e.target.value })} />
          <button className="btn-primary" onClick={addStay}>Registrar moradia</button>
        </div>
        {stays.map((s) => (<div key={s.id} className="flex items-center justify-between border-t border-line py-3 text-sm">
          <span>{s.estudante} — {s.imovel} <span className="badge bg-line ml-2">{s.status}</span></span>
          {s.status === 'ATIVA' ? <button className="btn-ghost" onClick={() => closeStay(s.id)}>Confirmar saída / Encerrar</button>
            : s.avaliouInquilino ? <span className="text-xs text-slate-500">Avaliado</span>
            : <button className="btn-primary" onClick={() => setReview({ stayId: s.id, notas: { pontualidade: 5, conservacao: 5, convivencia: 5 }, comentario: '', recomenda: true, _nome: s.estudante })}>Avaliar Inquilino</button>}
        </div>))}
      </section>
    </div>

    {review && <Modal title="Avaliar Inquilino" onClose={() => setReview(null)} width="max-w-[640px]">
      <div className="space-y-4"><p className="text-sm text-slate-300">{review._nome} · Moradia encerrada</p>
        {[['pontualidade', 'Pontualidade nos Pagamentos'], ['conservacao', 'Cuidado e Conservação do Imóvel'], ['convivencia', 'Respeito às Regras de Convivência']].map(([k, l]) => (
          <div key={k} className="flex items-center justify-between text-sm"><span>{l}</span><div>{[1, 2, 3, 4, 5].map((n) => <button key={n} onClick={() => setReview({ ...review, notas: { ...review.notas, [k]: n } })} className={`text-xl ${n <= review.notas[k] ? 'text-warn' : 'text-slate-600'}`}>★</button>)}</div></div>))}
        <textarea className="input" rows={3} placeholder="Comentário sobre a experiência com este estudante..." value={review.comentario} onChange={(e) => setReview({ ...review, comentario: e.target.value })} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={review.recomenda} onChange={(e) => setReview({ ...review, recomenda: e.target.checked })} /> Recomendo este estudante</label>
        <p className="text-xs text-slate-500">Visível apenas para proprietários verificados.</p>
        <div className="flex justify-end gap-2"><button className="btn-ghost" onClick={() => setReview(null)}>Cancelar</button>
          <button className="btn-primary" onClick={() => { const { _nome, ...body } = review; run(async () => { await api('/reviews/inquilino', { json: body }); setReview(null); }); }}>Publicar Avaliação</button></div></div></Modal>}
  </>);
}
