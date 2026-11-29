'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { api } from '@/lib/api';
import { useUser } from '@/lib/useUser';

function visitDate(visit: any) {
  const date = new Date(`${visit.data}T${visit.horario}:00`);
  if (Number.isNaN(date.getTime())) return `${visit.data} às ${visit.horario}`;
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(date);
}

export default function Visitas() {
  const { user, loading: userLoading } = useUser(['ESTUDANTE', 'PROPRIETARIO']);
  const [visits, setVisits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadVisits() {
    try {
      setVisits(await api('/visits/mine'));
      setError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível carregar as visitas.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (user) void loadVisits();
  }, [user?.id]); // eslint-disable-line

  async function answer(id: string, status: 'ACEITA' | 'RECUSADA') {
    try {
      await api(`/visits/${id}`, { method: 'PATCH', json: { status } });
      await loadVisits();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível responder à solicitação.');
    }
  }

  const isOwner = user?.role === 'PROPRIETARIO';
  const groups = [
    { title: 'Solicitações pendentes', visits: visits.filter((visit) => visit.status === 'PENDENTE') },
    { title: 'Visitas agendadas', visits: visits.filter((visit) => visit.status === 'ACEITA') },
    { title: 'Solicitações recusadas', visits: visits.filter((visit) => visit.status === 'RECUSADA') },
  ];

  return (<>
    <Navbar user={user} />
    <main className="mx-auto max-w-[1000px] space-y-6 px-6 py-8">
      <header>
        <h1 className="text-2xl font-bold">Minhas visitas</h1>
        <p className="mt-1 text-sm text-slate-400">
          {isOwner ? 'Revise solicitações e acompanhe suas visitas agendadas.' : 'Acompanhe suas solicitações e visitas agendadas.'}
        </p>
      </header>
      {error && <p role="alert" className="rounded-lg bg-danger/15 p-3 text-sm text-danger">{error}</p>}
      {userLoading || loading ? <p className="card text-sm text-slate-400">Carregando visitas...</p> : groups.map((group) => (
        <section key={group.title} className="card space-y-3">
          <h2 className="font-semibold">{group.title} <span className="text-sm text-slate-500">({group.visits.length})</span></h2>
          {group.visits.length === 0 && <p className="text-sm text-slate-500">Nenhuma visita nesta categoria.</p>}
          {group.visits.map((visit) => (
            <article key={visit.id} className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
              <div className="space-y-1">
                <Link href={`/imoveis/${visit.roomId}`} className="font-medium text-primary hover:underline">{visit.titulo}</Link>
                <p className="text-sm text-slate-300">{isOwner ? `Solicitante: ${visit.estudante}` : `Proprietário: ${visit.proprietario}`}</p>
                <p className="text-sm text-slate-400">
                  {visit.tipo === 'VIDEO' ? 'Videochamada' : 'Presencial'} · <time dateTime={`${visit.data}T${visit.horario}`}>{visitDate(visit)}</time>
                </p>
                {visit.observacao && <p className="text-sm text-slate-400">{visit.observacao}</p>}
              </div>
              {isOwner && visit.status === 'PENDENTE' && (
                <div className="flex gap-2">
                  <button className="btn-ok" onClick={() => answer(visit.id, 'ACEITA')}>Aceitar</button>
                  <button className="btn-danger" onClick={() => answer(visit.id, 'RECUSADA')}>Recusar</button>
                </div>
              )}
            </article>
          ))}
        </section>
      ))}
    </main>
  </>);
}
