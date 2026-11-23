'use client';
import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import PropertyCard from '@/components/PropertyCard';
import { api } from '@/lib/api';
import { useUser } from '@/lib/useUser';

const TAGS = ['Casa Silenciosa', 'Aceita Pets', 'Ambiente de Estudo', 'República Festiva'];

export default function Catalogo() {
  const { user } = useUser();
  const [f, setF] = useState<any>({ campus: 'UFC', raioKm: 3, maxPreco: 600, contasInclusas: false, tags: [] });
  const [rooms, setRooms] = useState<any[]>([]);
  const [favs, setFavs] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  async function search(filters = f) {
    setLoading(true);
    const p = new URLSearchParams({ campus: filters.campus, raioKm: String(filters.raioKm), maxPreco: String(filters.maxPreco) });
    if (filters.contasInclusas) p.set('contasInclusas', 'true');
    if (filters.tags.length) p.set('tags', filters.tags.join(','));
    if (user?.estiloVida?.length) p.set('estilo', user.estiloVida.join(','));
    setRooms(await api(`/rooms?${p}`).catch(() => []));
    setLoading(false);
  }
  useEffect(() => { search(); }, [user?.id]); // eslint-disable-line
  useEffect(() => { if (user?.role === 'ESTUDANTE') api('/favorites/ids').then(setFavs).catch(() => {}); }, [user?.id]);

  async function toggleFav(id: string) {
    if (!user) return (window.location.href = '/login');
    const on = favs.includes(id);
    await api(`/favorites/${id}`, { method: on ? 'DELETE' : 'POST' });
    setFavs(on ? favs.filter((x) => x !== id) : [...favs, id]);
  }
  const widen = (km: number) => { const n = { ...f, raioKm: km }; setF(n); search(n); };

  return (<>
    <Navbar user={user} />
    <div className="mx-auto grid max-w-[1200px] grid-cols-[300px_1fr] gap-8 px-6 py-8">
      <aside className="card h-fit space-y-5">
        <div><label className="label">Campus</label>
          <select className="input" value={f.campus} onChange={(e) => setF({ ...f, campus: e.target.value })}><option value="UFC">UFC Quixadá</option><option value="UECE">UECE / FECLESC</option></select></div>
        <div><p className="label">Distância do campus</p>
          <div className="flex gap-2">{[1, 3, 5].map((k) => <span key={k} onClick={() => setF({ ...f, raioKm: k })} className={`chip ${f.raioKm === k ? 'chip-on' : ''}`}>até {k} km</span>)}</div></div>
        <div><label className="label">Valor máximo: R$ {f.maxPreco}</label>
          <input type="range" min={200} max={1500} step={50} value={f.maxPreco} onChange={(e) => setF({ ...f, maxPreco: +e.target.value })} className="w-full" /></div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.contasInclusas} onChange={(e) => setF({ ...f, contasInclusas: e.target.checked })} /> Contas inclusas (água/luz/internet)</label>
        <div><p className="label">Estilo de vida</p>
          <div className="flex flex-wrap gap-2">{TAGS.map((t) => <span key={t} onClick={() => setF({ ...f, tags: f.tags.includes(t) ? f.tags.filter((x: string) => x !== t) : [...f.tags, t] })} className={`chip ${f.tags.includes(t) ? 'chip-on' : ''}`}>{t}</span>)}</div></div>
        <button className="btn-primary w-full" onClick={() => search()}>Aplicar Filtros</button>
      </aside>
      <section>
        <div className="mb-4 flex items-center justify-between"><h1 className="text-xl font-semibold">{loading ? 'Buscando...' : `${rooms.length} imóveis encontrados`}</h1><span className="text-sm text-slate-400">Ordenado: mais próximos primeiro</span></div>
        {!loading && rooms.length === 0 && (
          <div className="card text-center space-y-3"><p>Nenhum imóvel encontrado no raio de {f.raioKm} km</p>
            <div className="flex justify-center gap-2">{[3, 5].filter((k) => k > f.raioKm).map((k) => <button key={k} className="btn-ghost" onClick={() => widen(k)}>Expandir para {k} km</button>)}</div></div>)}
        <div className="grid grid-cols-3 gap-5">
          {rooms.map((r) => <PropertyCard key={r.id} r={r} fav={favs.includes(r.id)} onFav={user?.role === 'ESTUDANTE' || !user ? () => toggleFav(r.id) : undefined} />)}
        </div>
      </section>
    </div>
  </>);
}
