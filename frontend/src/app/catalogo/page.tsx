'use client';
import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import PropertyCard from '@/components/PropertyCard';
import LocationPicker from '@/components/LocationPicker';
import { api } from '@/lib/api';
import { LocationResult } from '@/lib/locations';
import { useUser } from '@/lib/useUser';

const TAGS = ['Casa Silenciosa', 'Aceita Pets', 'Ambiente de Estudo', 'República Festiva'];
const DISTANCE_BANDS = [
  { value: 'ATE_1KM', label: 'Até 1 km' },
  { value: '1_A_3KM', label: 'Mais de 1 até 3 km' },
  { value: '3_A_5KM', label: 'Mais de 3 até 5 km' },
  { value: 'ACIMA_5KM', label: 'Acima de 5 km' },
];
const CONTA_OPTIONS = [
  { value: 'ENERGIA', label: 'Energia', icon: '⚡' },
  { value: 'INTERNET', label: 'Internet', icon: '🌐' },
  { value: 'AGUA', label: 'Água', icon: '💧' },
  { value: 'GAS', label: 'Gás', icon: '🔥' },
  { value: 'TODOS', label: 'Todos inclusos', icon: '🏠' },
];

export default function Catalogo() {
  const { user } = useUser();
  const [f, setF] = useState<any>({ maxPreco: 3000, limitarPreco: false, campus: '', faixaDistancia: '', contaInclusa: '', tags: [], bairro: '', latitude: null, longitude: null });
  const [rooms, setRooms] = useState<any[]>([]);
  const [favs, setFavs] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchError, setSearchError] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<LocationResult | null>(null);

  async function search(filters = f) {
    setLoading(true);
    setSearchError('');
    const p = new URLSearchParams();
    if (filters.limitarPreco) p.set('maxPreco', String(filters.maxPreco));
    if (filters.campus) p.set('campus', filters.campus);
    if (filters.faixaDistancia) p.set('faixaDistancia', filters.faixaDistancia);
    if (filters.bairro.trim()) p.set('bairro', filters.bairro.trim());
    if (filters.latitude != null && filters.longitude != null) {
      p.set('latitude', String(filters.latitude));
      p.set('longitude', String(filters.longitude));
    }
    if (filters.contaInclusa) p.set('contaInclusa', filters.contaInclusa);
    if (filters.tags.length) p.set('tags', filters.tags.join(','));
    if (user?.estiloVida?.length) p.set('estilo', user.estiloVida.join(','));
    try {
      const query = p.toString();
      setRooms(await api(`/rooms${query ? `?${query}` : ''}`));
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
  const campusName = f.campus === 'UECE'
    ? 'FECLESC / UECE'
    : f.campus === 'UFC'
      ? 'UFC - Campus Quixadá'
      : f.campus === 'RODOVIARIA'
        ? 'Rodoviária de Quixadá'
        : '';
  const distanceOrigin = selectedLocation
    ? 'do local selecionado'
    : f.campus === 'RODOVIARIA'
      ? 'da Rodoviária'
      : campusName
        ? `do campus ${campusName}`
        : undefined;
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
  }

  return (<>
    <Navbar user={user} />
    <div className="mx-auto grid max-w-[1200px] grid-cols-[300px_1fr] gap-8 px-6 py-8">
      <aside className="card h-fit space-y-5">
        <div className="space-y-3">
          <div>
            <label className="label" htmlFor="campus">Ponto de referência da distância</label>
            <select
              id="campus"
              className="input"
              value={f.campus}
              onChange={(e) => setF({ ...f, campus: e.target.value, faixaDistancia: e.target.value ? f.faixaDistancia : '' })}
            >
              <option value="">Sem filtro por distância</option>
              <option value="UECE">FECLESC / UECE</option>
              <option value="UFC">UFC - Campus Quixadá</option>
              <option value="RODOVIARIA">Rodoviária de Quixadá</option>
            </select>
          </div>
          <fieldset className="space-y-2">
            <legend className="label">Distância em linha reta</legend>
            <div className="grid grid-cols-2 gap-2">
              {DISTANCE_BANDS.map(({ value, label }) => {
                const selected = f.faixaDistancia === value;
                return <button
                  key={value}
                  type="button"
                  disabled={!f.campus}
                  aria-pressed={selected}
                  onClick={() => setF({ ...f, faixaDistancia: selected ? '' : value })}
                  className={`min-h-9 rounded-lg border px-2 py-1.5 text-xs transition disabled:cursor-not-allowed disabled:opacity-40 ${selected ? 'border-primary bg-primary/15 text-white ring-1 ring-primary/40' : 'border-line bg-bg/70 text-slate-300 hover:border-slate-500 hover:bg-line/40'}`}
                >
                  {label}
                </button>;
              })}
            </div>
            <p className="text-xs text-slate-500">
              {f.campus ? 'O filtro pode ser combinado com a busca por bairro ou rua.' : 'Selecione uma universidade ou a Rodoviária para filtrar por distância.'}
            </p>
          </fieldset>
        </div>
        <LocationPicker
          query={f.bairro}
          selected={selectedLocation}
          onQueryChange={updateLocationQuery}
          onSelect={selectLocation}
        />
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input type="checkbox" checked={f.limitarPreco} onChange={(e) => setF({ ...f, limitarPreco: e.target.checked })} />
            Filtrar por valor máximo
          </label>
          <label className="label" htmlFor="max-preco">Valor máximo: {f.limitarPreco ? `R$ ${f.maxPreco}` : 'Sem limite'}</label>
          <input id="max-preco" type="range" min={0} max={3000} step={50} value={f.maxPreco} disabled={!f.limitarPreco} onChange={(e) => setF({ ...f, maxPreco: +e.target.value })} className="w-full disabled:opacity-40" />
        </div>
        <fieldset className="space-y-2.5">
          <legend className="label">Contas inclusas</legend>
          <div className="grid grid-cols-2 gap-2">
            {CONTA_OPTIONS.map(({ value, label, icon }) => {
              const selected = f.contaInclusa === value;
              return <button
                key={value}
                type="button"
                aria-pressed={selected}
                onClick={() => setF({ ...f, contaInclusa: selected ? '' : value })}
                className={`flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition ${value === 'TODOS' ? 'col-span-2' : ''} ${selected ? 'border-primary bg-primary/15 text-white ring-1 ring-primary/40' : 'border-line bg-bg/70 text-slate-300 hover:border-slate-500 hover:bg-line/40'}`}
              >
                <span aria-hidden="true" className="text-sm">{icon}</span>
                <span className="text-left">{label}</span>
                {selected && <span aria-hidden="true" className="ml-auto text-primary">✓</span>}
              </button>;
            })}
          </div>
          <p className="text-xs text-slate-500">Escolha uma conta ou filtre por todas inclusas.</p>
        </fieldset>
        <div><p className="label">Estilo de vida</p>
          <div className="flex flex-wrap gap-2">{TAGS.map((t) => <span key={t} onClick={() => setF({ ...f, tags: f.tags.includes(t) ? f.tags.filter((x: string) => x !== t) : [...f.tags, t] })} className={`chip ${f.tags.includes(t) ? 'chip-on' : ''}`}>{t}</span>)}</div></div>
        <button className="btn-primary w-full" onClick={() => search()}>Filtrar anúncios</button>
      </aside>
      <section>
        <div className="mb-4 flex items-center justify-between"><h1 className="text-xl font-semibold">{loading ? 'Buscando...' : `${rooms.length} imóveis encontrados`}</h1><span className="text-sm text-slate-400">{selectedLocation ? 'Ordenado: mais próximos do local' : campusName ? `Ordenado: mais próximos do campus ${campusName}` : 'Ordenado: anúncios recentes'}</span></div>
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
