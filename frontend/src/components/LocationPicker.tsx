'use client';
import dynamic from 'next/dynamic';
import { FormEvent, useState } from 'react';
import { api } from '@/lib/api';
import { LocationResult } from '@/lib/locations';

const LocationMap = dynamic(() => import('@/components/LocationMap'), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-sm text-slate-400">Carregando mapa...</div>,
});

export default function LocationPicker({
  query,
  selected,
  onQueryChange,
  onSelect,
  label = 'Pesquisar bairro ou rua',
  inputId = 'catalog-location',
}: {
  query: string;
  selected: LocationResult | null;
  onQueryChange: (query: string) => void;
  onSelect: (location: LocationResult | null) => void;
  label?: string;
  inputId?: string;
}) {
  const [results, setResults] = useState<LocationResult[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function searchLocations(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = query.trim();
    if (term.length < 3) {
      setError('Digite pelo menos 3 caracteres para pesquisar.');
      setResults([]);
      return;
    }

    setError('');
    setBusy(true);
    try {
      const found = await api<LocationResult[]>(`/locations/search?q=${encodeURIComponent(term)}`);
      setResults(found);
      onSelect(null);
      if (found.length === 0) setError('Nenhum bairro ou rua encontrado em Quixadá.');
    } catch (searchError) {
      setError(searchError instanceof Error ? searchError.message : 'Não foi possível pesquisar esse local.');
      setResults([]);
    } finally {
      setBusy(false);
    }
  }

  function changeQuery(value: string) {
    onQueryChange(value);
    onSelect(null);
    setResults([]);
    setError('');
  }

  return (
    <section className="space-y-3">
      <form className="space-y-2" onSubmit={searchLocations}>
        <label className="label" htmlFor={inputId}>{label}</label>
        <input
          id={inputId}
          className="input"
          value={query}
          maxLength={100}
          placeholder="Ex.: Centro ou Rua Epitácio Pessoa"
          onChange={(event) => changeQuery(event.target.value)}
        />
        <button className="btn-ghost w-full" type="submit" disabled={busy}>
          {busy ? 'Pesquisando...' : 'Buscar no mapa'}
        </button>
      </form>

      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
      {results.length > 0 && (
        <div className="max-h-36 space-y-1 overflow-y-auto" aria-label="Locais encontrados">
          {results.map((location) => (
            <button
              key={`${location.latitude},${location.longitude}`}
              type="button"
              aria-pressed={selected === location}
              className={`w-full rounded-lg border p-2 text-left text-xs ${selected === location ? 'border-primary bg-primary/10' : 'border-line hover:bg-line/30'}`}
              onClick={() => onSelect(location)}
            >
              <span className="block font-medium text-slate-200">{location.searchText}</span>
              <span className="mt-1 block text-slate-400">{location.label}</span>
            </button>
          ))}
        </div>
      )}

      {selected && <p className="break-words text-xs text-slate-400">Local selecionado: {selected.label}</p>}
      <div className="relative z-0 h-56 overflow-hidden rounded-lg border border-line" aria-label="Mapa de Quixadá">
        <LocationMap locations={results} selected={selected} onSelect={onSelect} />
      </div>
    </section>
  );
}
