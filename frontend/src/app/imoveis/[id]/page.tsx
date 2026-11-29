'use client';
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Modal from '@/components/Modal';
import { api, brl } from '@/lib/api';
import { formatPropertySpecifications } from '@/lib/property-specifications';
import { useUser } from '@/lib/useUser';

const MOTIVOS = ['Fotos falsas / suspeita de golpe', 'Valor abusivo ou divergente', 'Discriminação / regras ilegais', 'Informações inconsistentes', 'Outro motivo'];
const PHOTO_LABELS: Record<string, string> = {
  capa: 'Foto de capa',
  quarto: 'Fotos dos quartos',
  banheiro: 'Fotos dos banheiros',
  cozinha: 'Fotos da cozinha',
  sala: 'Fotos da sala',
  garagem: 'Fotos da garagem',
  despensa: 'Fotos da despensa',
  quintal: 'Fotos do quintal',
  fachada: 'Fotos da fachada',
  areasComuns: 'Fotos das áreas comuns',
};
const PropertyLocationMap = dynamic(() => import('@/components/LocationMap'), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-sm text-slate-400">Carregando mapa...</div>,
});

function formatDistance(meters?: number | null) {
  if (meters == null) return '—';
  return meters < 1000 ? `${meters} m` : `${(meters / 1000).toFixed(1)} km`;
}

export default function Detalhes() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useUser();
  const [r, setR] = useState<any>(null);
  const [modal, setModal] = useState<'visita' | 'denuncia' | null>(null);
  const [msg, setMsg] = useState('');
  const [visitErr, setVisitErr] = useState('');
  const [v, setV] = useState({ tipo: 'PRESENCIAL', data: '', horario: '', observacao: '' });
  const [d, setD] = useState({ motivo: MOTIVOS[0], detalhes: '' });

  useEffect(() => { api(`/rooms/${id}`).then(setR).catch(() => setR(false)); }, [id]);
  const photoGroups = useMemo(
    () => Object.entries(r?.fotos ?? {}).filter(([, images]) => Array.isArray(images) && images.length > 0),
    [r],
  );
  const propertyLocation = useMemo(() => {
    if (!r || r === false || r.latitude == null || r.longitude == null) return null;
    const address = [r.endereco, r.numero, r.bairro, 'Quixadá'].filter(Boolean).join(', ');
    return {
      label: address,
      searchText: r.bairro || address,
      latitude: Number(r.latitude),
      longitude: Number(r.longitude),
    };
  }, [r]);
  const mapLocations = useMemo(() => propertyLocation ? [propertyLocation] : [], [propertyLocation]);
  if (r === false) return <><Navbar user={user} /><p className="p-10 text-center">Anúncio indisponível.</p></>;
  if (!r) return <><Navbar user={user} /><p className="p-10 text-center">Carregando...</p></>;

  const needLogin = () => { if (!user) { router.push('/login'); return true; } return false; };
  const specifications = formatPropertySpecifications(r.tipoImovel, r.especificacoes ?? {});

  async function chat() {
    if (needLogin()) return;
    const c = await api('/conversations', { json: { roomId: id } });
    router.push(`/mensagens?c=${c.id}`);
  }
  async function visita() {
    setVisitErr('');
    try {
      await api('/visits', { json: { roomId: id, ...v } });
      setModal(null);
      setV({ tipo: 'PRESENCIAL', data: '', horario: '', observacao: '' });
      setMsg('Solicitação de visita enviada. Aguarde o aceite do proprietário.');
    } catch (e: any) {
      setVisitErr(e.message);
    }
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
        {photoGroups.length > 0 ? (
          <div className="space-y-5">
            {photoGroups.map(([group, images]) => {
              const label = PHOTO_LABELS[group] ?? `Fotos de ${group}`;
              return (
                <section key={group} className="card space-y-3">
                  <h2 className="font-semibold">{label}</h2>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {(images as string[]).map((photo, index) => (
                      <a
                        key={`${photo}-${index}`}
                        href={photo}
                        target="_blank"
                        rel="noreferrer"
                        className="space-y-1"
                        aria-label={`Abrir ${label.toLowerCase()} — foto ${index + 1}`}
                      >
                        <img
                          src={photo}
                          alt={`${label} — foto ${index + 1}`}
                          className="aspect-[4/3] w-full rounded-lg object-cover"
                        />
                        <span className="text-xs text-slate-400">Foto {index + 1}</span>
                      </a>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        ) : <p className="card text-sm text-slate-400">Fotos ainda não disponíveis.</p>}
        <h1 className="text-2xl font-bold">{r.titulo} · {r.nome}</h1>
        <p className="text-slate-400">{r.endereco}{r.numero ? `, ${r.numero}` : ''} — {r.bairro}{r.cep ? ` · CEP ${r.cep}` : ''}</p>
        {propertyLocation && (
          <section className="card space-y-3">
            <div>
              <h2 className="font-semibold">Localização no mapa</h2>
              <p className="text-sm text-slate-400">{propertyLocation.label}</p>
            </div>
            <div className="relative z-0 h-72 overflow-hidden rounded-lg border border-line">
              <PropertyLocationMap locations={mapLocations} selected={propertyLocation} onSelect={() => {}} />
            </div>
            <a
              href={`https://www.openstreetmap.org/?mlat=${propertyLocation.latitude}&mlon=${propertyLocation.longitude}#map=16/${propertyLocation.latitude}/${propertyLocation.longitude}`}
              target="_blank"
              rel="noreferrer"
              className="text-sm text-primary hover:underline"
            >
              Abrir localização no OpenStreetMap
            </a>
          </section>
        )}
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
        <section className="card">
          <h2 className="mb-3 font-semibold">
            Avaliações {r.avaliacaoMedia != null && `· ★ ${Number(r.avaliacaoMedia).toFixed(1)} (${r.avaliacoes.length})`}
          </h2>
          {r.avaliacoes.length === 0 ? (
            <p className="text-sm text-slate-400">Ainda sem avaliações.</p>
          ) : (
            <div className="divide-y divide-line">
              {r.avaliacoes.map((a: any, i: number) => (
                <article key={i} className="space-y-1 py-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-warn">★ {a.nota}/5 <span className="text-xs font-normal text-slate-400">· Avaliação anônima</span></span>
                    {a.em && <time className="text-xs text-slate-500" dateTime={a.em}>{new Date(a.em).toLocaleDateString('pt-BR')}</time>}
                  </div>
                  <p className="whitespace-pre-wrap text-slate-300">{a.comentario?.trim() || 'Sem comentário adicional.'}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
      <aside className="card sticky top-24 h-fit space-y-4">
        <div className="text-3xl font-bold">{brl(r.valorMensal)}<span className="text-sm font-normal text-slate-400">/mês</span></div>
        <section className="space-y-2 rounded-lg bg-bg p-3">
          <h2 className="text-sm font-semibold">Distâncias em linha reta</h2>
          <dl className="space-y-1 text-xs text-slate-300">
            <div className="flex justify-between gap-3"><dt>FECLESC / UECE</dt><dd>{formatDistance(r.distanciasM?.UECE)}</dd></div>
            <div className="flex justify-between gap-3"><dt>UFC - Campus Quixadá</dt><dd>{formatDistance(r.distanciasM?.UFC)}</dd></div>
            <div className="flex justify-between gap-3"><dt>Rodoviária</dt><dd>{formatDistance(r.distanciasM?.RODOVIARIA)}</dd></div>
          </dl>
        </section>
        <div className="rounded-lg bg-bg p-3 text-sm">{r.owner.nome} {r.owner.verificado && <span className="badge bg-ok/20 text-ok ml-1">✓ Proprietário Verificado</span>}</div>
        {msg && <p className="rounded-lg bg-primary/15 p-3 text-sm">{msg}</p>}
        {(!user || user.role === 'ESTUDANTE') && (<>
          <button className="btn-primary w-full" onClick={() => { if (!needLogin()) { setVisitErr(''); setModal('visita'); } }}>📅 Agendar Visita</button>
          <button className="btn-ghost w-full" onClick={chat}>Conversar com Proprietário</button>
          <button className="btn-ghost w-full" onClick={fav}>♡ Salvar nos Favoritos</button>
          <button className="w-full text-xs text-danger underline" onClick={() => !needLogin() && setModal('denuncia')}>⚑ Reportar Anúncio</button>
        </>)}
      </aside>
    </div>

    {modal === 'visita' && <Modal title="Agendar Visita ao Imóvel" onClose={() => setModal(null)}>
      <div className="space-y-4">
        {visitErr && <p role="alert" className="rounded-lg bg-danger/15 p-3 text-sm text-danger">{visitErr}</p>}
        <div className="flex gap-2">{[['PRESENCIAL', 'Visita Presencial'], ['VIDEO', 'Videochamada']].map(([k, l]) => <button type="button" key={k} onClick={() => setV({ ...v, tipo: k })} className={`chip ${v.tipo === k ? 'chip-on' : ''}`}>{l}</button>)}</div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label" htmlFor="visit-date">Data</label><input id="visit-date" type="date" required className="input" value={v.data} onChange={(e) => setV({ ...v, data: e.target.value })} /></div>
          <div><label className="label" htmlFor="visit-time">Horário desejado</label><input id="visit-time" type="time" required className="input" value={v.horario} onChange={(e) => setV({ ...v, horario: e.target.value })} /></div>
        </div>
        <textarea className="input" rows={3} placeholder="Observação para o proprietário..." value={v.observacao} onChange={(e) => setV({ ...v, observacao: e.target.value })} />
        <p className="text-xs text-slate-500">Escolha a data e o horário que prefere. A visita será confirmada após o aceite do proprietário.</p>
        <div className="flex justify-end gap-2"><button className="btn-ghost" onClick={() => setModal(null)}>Cancelar</button><button className="btn-ok" disabled={!v.data || !v.horario} onClick={visita}>Enviar Solicitação de Visita</button></div>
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
