'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import PropertyCard from '@/components/PropertyCard';
import { api, brl } from '@/lib/api';
import { useUser } from '@/lib/useUser';

export default function Favoritos() {
  const { user } = useUser(['ESTUDANTE']);
  const router = useRouter();
  const [list, setList] = useState<any[]>([]);
  const [sel, setSel] = useState<string[]>([]);
  const load = () => api('/favorites').then(setList).catch(() => {});
  useEffect(() => { if (user) load(); }, [user?.id]); // eslint-disable-line

  const remove = async (id: string) => { await api(`/favorites/${id}`, { method: 'DELETE' }); setSel(sel.filter((s) => s !== id)); load(); };
  const clear = async () => { await Promise.all(list.map((r) => api(`/favorites/${r.id}`, { method: 'DELETE' }))); setSel([]); load(); };
  const toggle = (id: string) => setSel(sel.includes(id) ? sel.filter((s) => s !== id) : sel.length < 3 ? [...sel, id] : sel);
  const chosen = list.filter((r) => sel.includes(r.id));
  const chat = async (roomId: string) => { const c = await api('/conversations', { json: { roomId } }); router.push(`/mensagens?c=${c.id}`); };

  const rows: [string, (r: any) => React.ReactNode][] = [
    ['Imóvel', (r) => r.titulo], ['Valor Mensal', (r) => brl(r.valorMensal)], ['Contas Inclusas', (r) => r.contasInclusas.join(', ') || '—'],
    ['Tipo de Vaga', (r) => r.tipoVaga.replace('_', ' ')], ['Bairro', (r) => r.bairro], ['Perfil da casa', (r) => r.tags.join(', ') || '—'],
  ];

  return (<>
    <Navbar user={user} />
    <div className="mx-auto max-w-[1200px] space-y-8 px-6 py-8">
      <div className="flex items-center justify-between"><h1 className="text-xl font-semibold">Meus Imóveis Favoritos <span className="badge bg-line ml-2">{list.length} salvos</span></h1>{list.length > 0 && <button className="btn-ghost" onClick={clear}>Limpar tudo</button>}</div>
      {list.length === 0 && <p className="card text-center text-slate-400">Nenhum favorito ainda. <Link href="/catalogo" className="text-primary underline">Explorar catálogo</Link></p>}
      <div className="grid grid-cols-3 gap-5">{list.map((r) => (
        <div key={r.id} className="space-y-2"><PropertyCard r={r} fav onFav={() => remove(r.id)} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={sel.includes(r.id)} onChange={() => toggle(r.id)} /> Incluir na comparação (máx. 3)</label></div>))}</div>
      {chosen.length >= 2 && (
        <div className="card overflow-x-auto"><h2 className="mb-4 font-semibold">Comparação lado a lado</h2>
          <table className="w-full text-sm"><tbody>
            {rows.map(([label, fn]) => <tr key={label} className="border-t border-line"><th className="w-44 py-3 text-left font-medium text-slate-400">{label}</th>{chosen.map((r) => <td key={r.id} className="py-3">{fn(r)}</td>)}</tr>)}
            <tr className="border-t border-line"><th /> {chosen.map((r) => <td key={r.id} className="py-3"><button className="btn-primary" onClick={() => chat(r.id)}>Conversar com Proprietário</button></td>)}</tr>
          </tbody></table></div>)}
    </div>
  </>);
}
