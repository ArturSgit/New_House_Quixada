'use client';
import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import { api, openPrivate } from '@/lib/api';
import { formatPropertySpecifications } from '@/lib/property-specifications';
import { useUser } from '@/lib/useUser';

type Tab = 'users' | 'rooms' | 'reports';

export default function Admin() {
  const { user } = useUser(['ADMIN']);
  const [tab, setTab] = useState<Tab>('rooms');
  const [kpis, setKpis] = useState<any>({});
  const [rows, setRows] = useState<any[]>([]);
  const [sel, setSel] = useState<any>(null);

  const load = async () => {
    api('/admin/kpis').then(setKpis);
    setRows(await api(tab === 'users' ? '/admin/users' : tab === 'rooms' ? '/admin/rooms' : '/admin/reports'));
  };
  useEffect(() => { if (user) load(); }, [user?.id, tab]); // eslint-disable-line
  const act = async (path: string, json?: any) => { await api(path, { method: 'PATCH', json }); setSel(null); load(); };
  const ask = (msg: string) => window.prompt(msg) ?? undefined;

  const cards: [string, number, Tab][] = [['Cadastros Pendentes', kpis.cadastrosPendentes, 'users'], ['Anúncios para Revisão', kpis.anunciosRevisao, 'rooms'], ['Denúncias Abertas', kpis.denunciasAbertas, 'reports']];
  return (<>
    <Navbar user={user} />
    <div className="mx-auto max-w-[1200px] space-y-6 px-6 py-8">
      <h1 className="text-xl font-semibold">Painel Administrativo</h1>
      <div className="grid grid-cols-3 gap-4">{cards.map(([l, n, t]) => <div key={l} onClick={() => setTab(t)} className="card cursor-pointer"><p className="text-sm text-slate-400">{l}</p><p className="text-3xl font-bold">{n ?? '–'}</p></div>)}</div>
      <div className="flex gap-6 border-b border-line text-sm">{([['users', 'Validação de Cadastros'], ['rooms', 'Aprovação de Anúncios'], ['reports', 'Denúncias']] as [Tab, string][]).map(([t, l]) => <button key={t} onClick={() => setTab(t)} className={`pb-3 ${tab === t ? 'border-b-2 border-primary font-medium' : 'text-slate-400'}`}>{l}</button>)}</div>

      <div className="grid grid-cols-[1fr_340px] gap-6">
        <div className="card overflow-x-auto"><table className="w-full text-sm"><tbody>
          {rows.length === 0 && <tr><td className="py-6 text-center text-slate-500">Nada pendente 🎉</td></tr>}
          {tab === 'users' && rows.map((u) => (<tr key={u.id} className="border-t border-line"><td className="py-3"><b>{u.nome}</b><div className="text-xs text-slate-400">{u.email} · {u.role}{u.universidade && ` · ${u.universidade} · mat. ${u.matricula}`}</div></td>
            <td className="space-x-2 text-right">{u.documentoEnviado ? <button className="btn-ghost" onClick={() => openPrivate(`/uploads/documento/${u.id}`)}>Ver documento</button> : <span className="text-xs text-slate-500">Aguardando documento</span>}<button className="btn-ok disabled:cursor-not-allowed disabled:opacity-50" disabled={!u.documentoEnviado} onClick={() => act(`/admin/users/${u.id}/verificar`)}>Aprovar</button><button className="btn-danger" onClick={() => { const m = ask('Motivo da recusa:'); if (m) act(`/admin/users/${u.id}/recusar`, { motivo: m }); }}>Recusar</button></td></tr>))}
          {tab === 'rooms' && rows.map((r) => (<tr key={r.id} className="border-t border-line"><td className="py-3"><b>{r.titulo}</b><div className="text-xs text-slate-400">{r.tipoImovel} · {r.proprietario} · {r.bairro} · {(r.contas ?? []).join('/')}</div></td>
            <td className="space-x-2 text-right"><button className="btn-ghost" onClick={() => setSel(r)}>Prévia</button><button className="btn-ok" onClick={() => act(`/admin/rooms/${r.id}/aprovar`)}>Aprovar Anúncio</button><button className="btn-danger" onClick={() => { const m = ask('Motivo / ajuste solicitado:'); if (m) act(`/admin/rooms/${r.id}/rejeitar`, { motivo: m }); }}>Rejeitar / Solicitar Ajuste</button></td></tr>))}
          {tab === 'reports' && rows.map((r) => (<tr key={r.id} className="border-t border-line"><td className="py-3"><b>{r.anuncio}</b><div className="text-xs text-slate-400">{r.motivo} — {r.detalhes}</div></td>
            <td className="space-x-2 text-right"><button className="btn-ghost" onClick={() => act(`/admin/reports/${r.id}`, { acao: 'MANTER' })}>Manter Anúncio</button><button className="btn-ghost" onClick={() => act(`/admin/reports/${r.id}`, { acao: 'AJUSTE' })}>Solicitar Ajuste</button><button className="btn-danger" onClick={() => act(`/admin/reports/${r.id}`, { acao: 'EXCLUIR' })}>Confirmar Infração e Excluir</button><button className="btn-danger" onClick={() => window.confirm('Banir proprietário e excluir anúncio?') && act(`/admin/reports/${r.id}`, { acao: 'BANIR' })}>Banir</button></td></tr>))}
        </tbody></table></div>
        <aside className="card h-fit space-y-3">{!sel ? <p className="text-sm text-slate-500">Selecione "Prévia" em um anúncio.</p> : (<>
          <h3 className="font-medium">{sel.titulo}</h3>
          <div className="grid grid-cols-2 gap-2">{Object.values(sel.fotos ?? {}).flat().map((p: any) => <img key={p} src={p} alt="" className="rounded-lg object-cover" />)}</div>
          <p className="text-xs text-slate-400">{sel.tipoImovel} · {sel.endereco}{sel.numero ? `, ${sel.numero}` : ''} — {sel.bairro}{sel.cep ? ` · CEP ${sel.cep}` : ''}</p>
          {sel.descricao?.trim() && <p className="whitespace-pre-wrap text-sm text-slate-300">{sel.descricao}</p>}
          {formatPropertySpecifications(sel.tipoImovel, sel.especificacoes ?? {}).length > 0 && (
            <p className="text-xs text-slate-300">
              {formatPropertySpecifications(sel.tipoImovel, sel.especificacoes ?? {}).map(([label, value]) => `${label}: ${value}`).join(' · ')}
            </p>
          )}
          <p className="text-xs text-slate-400">Regras: {(sel.regras ?? []).join(', ') || '—'}</p></>)}</aside>
      </div>
    </div>
  </>);
}
