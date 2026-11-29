'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Modal from '@/components/Modal';
import { api } from '@/lib/api';
import { useUser } from '@/lib/useUser';

function reviewTitle(review: any, role: string) {
  if (review.direcao === 'ENVIADA')
    return review.categoria === 'IMOVEL' ? 'Sua avaliação do imóvel' : 'Sua avaliação do estudante';
  return role === 'ESTUDANTE' ? 'Avaliação anônima sobre você' : 'Avaliação anônima do seu imóvel';
}

export default function Avaliacoes() {
  const { user, loading: userLoading } = useUser(['ESTUDANTE', 'PROPRIETARIO']);
  const [reviews, setReviews] = useState<any[]>([]);
  const [stays, setStays] = useState<any[]>([]);
  const [selectedStay, setSelectedStay] = useState<any>(null);
  const [nota, setNota] = useState(5);
  const [comentario, setComentario] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    try {
      const [reviewRows, stayRows] = await Promise.all([api('/reviews/mine'), api('/stays/mine')]);
      setReviews(reviewRows);
      setStays(stayRows);
      setError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível carregar as avaliações.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (user) void load();
  }, [user?.id]); // eslint-disable-line

  async function submitReview() {
    if (!selectedStay) return;
    setSaving(true);
    setError('');
    try {
      await api('/reviews/imovel', { json: { stayId: selectedStay.id, nota, comentario } });
      setSelectedStay(null);
      setComentario('');
      setNota(5);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível enviar a avaliação.');
    } finally {
      setSaving(false);
    }
  }

  const pendingReviews = user?.role === 'ESTUDANTE'
    ? stays.filter((stay) => stay.status === 'ENCERRADA' && !stay.avaliouImovel)
    : [];
  const receivedReviews = reviews.filter((review) => review.direcao === 'RECEBIDA');
  const sentReviews = reviews.filter((review) => review.direcao === 'ENVIADA');

  const renderReviewCard = (review: any) => (
    <article key={review.id} className="space-y-2 border-t border-line pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-medium">{reviewTitle(review, user?.role)}</h3>
        <span className="badge bg-warn/15 text-warn">★ {Number(review.nota).toFixed(1).replace(/\.0$/, '')}/5</span>
      </div>
      {review.roomId ? (
        <Link href={`/imoveis/${review.roomId}`} className="inline-block text-sm text-primary hover:underline">{review.referencia}</Link>
      ) : (
        <p className="text-xs text-slate-400">Avaliação anônima de proprietário</p>
      )}
      {review.comentario && <p className="whitespace-pre-wrap text-sm text-slate-300">{review.comentario}</p>}
      {review.categoria === 'INQUILINO' && review.notas && (
        <p className="text-xs text-slate-400">
          Pontualidade: {review.notas.pontualidade}/5 · Conservação: {review.notas.conservacao}/5 · Convivência: {review.notas.convivencia}/5
        </p>
      )}
      {review.categoria === 'INQUILINO' && review.direcao === 'RECEBIDA' && (
        <p className="text-xs text-slate-400">{review.recomenda ? 'Recomendado pelo proprietário' : 'Não recomendado pelo proprietário'}</p>
      )}
      <time className="block text-xs text-slate-500" dateTime={review.em}>{new Date(review.em).toLocaleDateString('pt-BR')}</time>
    </article>
  );

  return (<>
    <Navbar user={user} />
    <main className="mx-auto max-w-[1000px] space-y-6 px-6 py-8">
      <header>
        <h1 className="text-2xl font-bold">Avaliações</h1>
        <p className="mt-1 text-sm text-slate-400">Consulte suas avaliações enviadas e recebidas. A identidade de quem avalia não é exibida.</p>
      </header>
      {error && <p role="alert" className="rounded-lg bg-danger/15 p-3 text-sm text-danger">{error}</p>}
      {userLoading || loading ? <p className="card text-sm text-slate-400">Carregando avaliações...</p> : (<>
        {pendingReviews.length > 0 && (
          <section className="card space-y-3">
            <h2 className="font-semibold">Avalie uma moradia encerrada</h2>
            {pendingReviews.map((stay) => (
              <div key={stay.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                <span className="text-sm">{stay.imovel}</span>
                <button className="btn-primary" onClick={() => setSelectedStay(stay)}>Avaliar imóvel</button>
              </div>
            ))}
          </section>
        )}
        <section className="card space-y-4">
          <h2 className="font-semibold">Avaliações recebidas (anônimas) <span className="text-sm text-slate-500">({receivedReviews.length})</span></h2>
          {receivedReviews.length === 0 && (
            <p className="text-sm text-slate-500">
              {user?.role === 'PROPRIETARIO'
                ? 'Seus anúncios ainda não receberam avaliações.'
                : 'Você ainda não recebeu avaliações de proprietários.'}
            </p>
          )}
          {receivedReviews.map(renderReviewCard)}
        </section>
        <section className="card space-y-4">
          <h2 className="font-semibold">Avaliações que você enviou <span className="text-sm text-slate-500">({sentReviews.length})</span></h2>
          {sentReviews.length === 0 && <p className="text-sm text-slate-500">Você ainda não enviou nenhuma avaliação.</p>}
          {sentReviews.map(renderReviewCard)}
        </section>
      </>)}
    </main>
    {selectedStay && (
      <Modal title="Avaliar imóvel" onClose={() => setSelectedStay(null)}>
        <div className="space-y-4">
          <p className="text-sm text-slate-300">{selectedStay.imovel}</p>
          <div className="flex items-center justify-between">
            <span className="text-sm">Nota geral</span>
            <div>{[1, 2, 3, 4, 5].map((value) => (
              <button key={value} type="button" aria-label={`${value} estrelas`} aria-pressed={nota === value} onClick={() => setNota(value)} className={`text-2xl ${value <= nota ? 'text-warn' : 'text-slate-600'}`}>★</button>
            ))}</div>
          </div>
          <textarea className="input" rows={4} maxLength={2000} placeholder="Conte como foi sua experiência com o imóvel..." value={comentario} onChange={(event) => setComentario(event.target.value)} />
          <div className="flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setSelectedStay(null)}>Cancelar</button>
            <button className="btn-primary" disabled={saving} onClick={submitReview}>{saving ? 'Enviando...' : 'Enviar avaliação'}</button>
          </div>
        </div>
      </Modal>
    )}
  </>);
}
