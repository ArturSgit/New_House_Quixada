'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import Navbar from '@/components/Navbar';
import { api, brl, getToken, WS } from '@/lib/api';
import { useUser } from '@/lib/useUser';

function ProfileAvatar({ name, src }: { name: string; src?: string | null }) {
  return (
    <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full border border-line bg-bg text-sm font-semibold text-primary">
      {src
        ? <img src={src} alt={`Foto de perfil de ${name}`} className="h-full w-full object-cover" />
        : <span aria-label={`Sem foto de perfil para ${name}`}>{name.trim().charAt(0).toUpperCase() || '?'}</span>}
    </span>
  );
}

function formatMessageTime(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function formatVisitSummary(agendamento: { data: string; horario: string; status: string }) {
  const formattedDate = /^\d{4}-\d{2}-\d{2}$/.test(agendamento.data)
    ? agendamento.data.split('-').reverse().join('/')
    : agendamento.data;
  const label = agendamento.status === 'ACEITA' ? 'agendada' : 'solicitada';
  return `Visita ${label} · ${formattedDate} às ${agendamento.horario}`;
}

export default function Mensagens() {
  const { user } = useUser(['ESTUDANTE', 'PROPRIETARIO']);
  const [convs, setConvs] = useState<any[]>([]);
  const [active, setActive] = useState<any>(null);
  const [msgs, setMsgs] = useState<any[]>([]);
  const [text, setText] = useState('');
  const [tab, setTab] = useState<'TODAS' | 'NAO_LIDAS' | 'AGENDAMENTOS'>('TODAS');
  const [searchText, setSearchText] = useState('');
  const socket = useRef<Socket | null>(null);
  const activeId = useRef<string | null>(null);
  const bottom = useRef<HTMLDivElement>(null);

  const loadConvs = () => api('/conversations').then((c) => { setConvs(c); return c; });

  useEffect(() => {
    if (!user) return;
    loadConvs().then((c) => {
      const id = new URLSearchParams(window.location.search).get('c');
      const found = c.find((x: any) => x.id === id);
      if (found) open(found);
    });
    const s = io(WS, { auth: { token: getToken() } });
    socket.current = s;
    s.on('message:new', (m: any) => {
      if (m.conversationId === activeId.current) {
        setMsgs((p) => [...p, m]);
        if (m.senderId !== user.id) {
          api(`/conversations/${m.conversationId}/messages`)
            .then(() => window.dispatchEvent(new Event('messages:read')))
            .catch((error) => console.error('Não foi possível marcar a conversa como lida.', error));
        }
      }
      loadConvs();
    });
    return () => { s.disconnect(); };
  }, [user?.id]); // eslint-disable-line

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs]);

  async function open(c: any) {
    setActive(c); activeId.current = c.id;
    setMsgs(await api(`/conversations/${c.id}/messages`));
    await loadConvs();
    window.dispatchEvent(new Event('messages:read'));
  }
  function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || !active) return;
    socket.current?.emit('message:send', { conversationId: active.id, texto: text });
    setText('');
  }
  const list = convs.filter((c) => {
    if (tab === 'NAO_LIDAS' && c.naoLidas === 0) return false;
    if (tab === 'AGENDAMENTOS' && !c.agendamento) return false;
    const search = searchText.trim().toLocaleLowerCase('pt-BR');
    return !search || `${c.outro} ${c.imovel}`.toLocaleLowerCase('pt-BR').includes(search);
  });

  return (<>
    <Navbar user={user} />
    <div className="mx-auto mt-6 grid h-[760px] max-w-[1200px] grid-cols-[360px_1fr] overflow-hidden rounded-xl border border-line bg-surface">
      <aside className="flex flex-col border-r border-line">
        <div className="space-y-3 border-b border-line p-4">
          <h1 className="font-semibold">Mensagens</h1>
          <input
            type="search"
            className="input"
            aria-label="Buscar conversas por pessoa ou anúncio"
            placeholder="Buscar pessoa ou anúncio..."
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            {([
              ['TODAS', 'Todas'],
              ['NAO_LIDAS', 'Não lidas'],
              ['AGENDAMENTOS', 'Agendamentos'],
            ] as const).map(([value, label]) => (
              <button key={value} type="button" className={`chip ${tab === value ? 'chip-on' : ''}`} aria-pressed={tab === value} onClick={() => setTab(value)}>{label}</button>
            ))}
          </div>
        </div>
        <ul className="flex-1 overflow-y-auto">
          {list.length === 0 && <li className="p-4 text-sm text-slate-400">Nenhuma conversa.</li>}
          {list.map((c) => (
            <li key={c.id} onClick={() => open(c)} className={`cursor-pointer border-b border-line p-4 hover:bg-line/30 ${active?.id === c.id ? 'bg-line/40' : ''}`}>
              <div className="flex items-center gap-3">
                <ProfileAvatar name={c.outro} src={c.outroFotoPerfil} />
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-2"><b className="truncate text-sm">{c.outro}</b>{c.naoLidas > 0 && <span className="badge shrink-0 bg-primary">{c.naoLidas}</span>}</div>
                  <div className="truncate text-xs text-primary">{c.imovel}</div>
                  <div className="truncate text-xs text-slate-400">{c.ultima}</div>
                  {c.agendamento && <div className="text-xs text-warn">{formatVisitSummary(c.agendamento)}</div>}
                </div>
              </div>
            </li>))}
        </ul>
      </aside>
      <section className="flex flex-col">
        {!active ? <div className="grid flex-1 place-items-center text-slate-500">Selecione uma conversa</div> : (<>
          <div className="flex items-center justify-between gap-4 border-b border-line p-4">
            <div className="flex min-w-0 items-center gap-3">
              <ProfileAvatar name={active.outro} src={active.outroFotoPerfil} />
              <div className="min-w-0">
                <b>{active.outro}</b>
                <div className="truncate text-xs text-slate-400">{active.imovel} · {brl(active.valor)}/mês</div>
                {active.agendamento && <div className="text-xs text-warn">{formatVisitSummary(active.agendamento)}</div>}
              </div>
            </div>
            <Link href={`/imoveis/${active.roomId}`} className="btn-ghost shrink-0">Ver Anúncio</Link>
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto p-4">
            {msgs.map((m) => (
              <div key={m.id} className={`flex flex-col ${m.senderId === user.id ? 'items-end' : 'items-start'}`}>
                <p className={`max-w-[70%] rounded-2xl px-4 py-2 text-sm ${m.senderId === user.id ? 'bg-primary' : 'bg-line'}`}>{m.texto}</p>
                <time dateTime={m.createdAt} className="mt-1 text-[10px] text-slate-500">{formatMessageTime(m.createdAt)}</time>
              </div>
            ))}
            <div ref={bottom} />
          </div>
          <form onSubmit={send} className="flex gap-2 border-t border-line p-4"><input className="input" placeholder="Escreva sua mensagem..." value={text} onChange={(e) => setText(e.target.value)} /><button className="btn-primary">Enviar</button></form>
        </>)}
      </section>
    </div>
  </>);
}
