'use client';
import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import PropertyCard from '@/components/PropertyCard';
import LocationPicker from '@/components/LocationPicker';
import { api } from '@/lib/api';
import { LocationResult } from '@/lib/locations';
import { useUser } from '@/lib/useUser';

const TAGS = ['Casa Silenciosa', 'Aceita Pets', 'Ambiente de Estudo', 'República Festiva'];

export default function Catalogo() {
  const { user } = useUser();
  const [f, setF] = useState<any>({ maxPreco: 600, contasInclusas: false, tags: [], bairro: '', latitude: null, longitude: null });
  const [rooms, setRooms] = useState<any[]>([]);
  const [favs, setFavs] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchError, setSearchError] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<LocationResult | null>(null);

  async function search(filters = f) {
    setLoading(true);
    setSearchError('');
    const p = new URLSearchParams({ maxPreco: String(filters.maxPreco) });
    if (filters.bairro.trim()) p.set('bairro', filters.bairro.trim());
    if (filters.latitude != null && filters.longitude != null) {
      p.set('latitude', String(filters.latitude));
      p.set('longitude', String(filters.longitude));
    }
    if (filters.contasInclusas) p.set('contasInclusas', 'true');
    if (filters.tags.length) p.set('tags', filters.tags.join(','));
    if (user?.estiloVida?.length) p.set('estilo', user.estiloVida.join(','));
    try {
      setRooms(await api(`/rooms?${p}`));
    } catch (error) {
      setSearchError(error instanceof Error ? error.message : 'Não foi possível carregar os imóveis.');
      setRooms([]);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { search(); }, [user?.id]); // eslint-disable-line
  useEffect(() => { if (user?.role === 'ESTUDANTE') api('/favorites/ids').then(setFavs).catch(() => {}); }, [user?.id]);

  async function toggleFav(id: string) {
    if (!user) return (window.location.href = '/login');
    const on = favs.includes(id);
    await api(`/favorites/${id}`, { method: on ? 'DELETE' : 'POST' });
    setFavs(on ? favs.filter((x) => x !== id) : [...favs, id]);
  }
  const distanceOrigin = selectedLocation ? 'do local selecionado' : undefined;
  function updateLocationQuery(bairro: string) {
    setSelectedLocation(null);
    setF((current: any) => ({ ...current, bairro, latitude: null, longitude: null }));
  }
  function selectLocation(location: LocationResult | null) {
    setSelectedLocation(location);
    if (location) {
      setF((current: any) => ({
        ...current,
        bairro: location.searchText,
        latitude: location.latitude,
        longitude: location.longitude,
      }));
    } else {
      setF((current: any) => ({ ...current, latitude: null, longitude: null }));
    }
  }
  function clearLocationFilter() {
    const next = { ...f, bairro: '', latitude: null, longitude: null };
    setF(next);
    setSelectedLocation(null);
    search(next);
  }

  return (<>
    <Navbar user={user} />
    <div className="mx-auto grid max-w-[1200px] grid-cols-[300px_1fr] gap-8 px-6 py-8">
      <aside className="card h-fit space-y-5">
        <LocationPicker
          query={f.bairro}
          selected={selectedLocation}
          onQueryChange={updateLocationQuery}
          onSelect={selectLocation}
        />
        <div><label className="label">Valor máximo: R$ {f.maxPreco}</label>
          <input type="range" min={200} max={1500} step={50} value={f.maxPreco} onChange={(e) => setF({ ...f, maxPreco: +e.target.value })} className="w-full" /></div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.contasInclusas} onChange={(e) => setF({ ...f, contasInclusas: e.target.checked })} /> Contas inclusas (água/luz/internet)</label>
        <div><p className="label">Estilo de vida</p>
          <div className="flex flex-wrap gap-2">{TAGS.map((t) => <span key={t} onClick={() => setF({ ...f, tags: f.tags.includes(t) ? f.tags.filter((x: string) => x !== t) : [...f.tags, t] })} className={`chip ${f.tags.includes(t) ? 'chip-on' : ''}`}>{t}</span>)}</div></div>
        <button className="btn-primary w-full" onClick={() => search()}>Aplicar Filtros</button>
      </aside>
      <section>
        <div className="mb-4 flex items-center justify-between"><h1 className="text-xl font-semibold">{loading ? 'Buscando...' : `${rooms.length} imóveis encontrados`}</h1><span className="text-sm text-slate-400">{selectedLocation ? 'Ordenado: mais próximos do local' : 'Ordenado: anúncios recentes'}</span></div>
        {searchError && <p role="alert" className="mb-4 rounded-lg bg-danger/15 p-3 text-sm text-danger">{searchError}</p>}
        {!loading && rooms.length === 0 && (
          <div className="card space-y-3 text-center">
            <p>Nenhum anúncio ativo corresponde aos filtros atuais.</p>
            <p className="text-sm text-slate-400">
              {f.bairro ? `Local pesquisado: ${f.bairro}. ` : ''}
              Tente aumentar o valor máximo ou remover o filtro de local.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {f.bairro && <button className="btn-ghost" onClick={clearLocationFilter}>Limpar bairro/rua</button>}
            </div>
          </div>)}
        <div className="grid grid-cols-3 gap-5">
          {rooms.map((r) => <PropertyCard key={r.id} r={r} fav={favs.includes(r.id)} distanceOrigin={distanceOrigin} onFav={user?.role === 'ESTUDANTE' || !user ? () => toggleFav(r.id) : undefined} />)}
        </div>
      </section>
    </div>
  </>);
}
