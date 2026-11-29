'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import LocationPicker from '@/components/LocationPicker';
import { api, upload } from '@/lib/api';
import { LocationResult } from '@/lib/locations';
import { useUser } from '@/lib/useUser';

const CONTAS = ['Água', 'Energia Elétrica', 'Internet Wi-Fi', 'Gás', 'IPTU'];
const REGRAS = ['Permite Visitas', 'Aceita Pets', 'Proibido Fumar', 'Silêncio após 22h'];
const TAGS = ['Casa Silenciosa', 'Ambiente de Estudo', 'República Festiva'];

type PropertyType = 'Casa' | 'Kitnet' | 'Apartamento' | 'Quarto';
type PhotoGroup = 'capa' | 'quarto' | 'banheiro' | 'cozinha' | 'sala' | 'garagem' | 'despensa' | 'quintal';
type PhotoGroups = Record<PhotoGroup, string[]>;
const PHOTO_LABELS: Record<PhotoGroup, string> = {
  capa: 'Foto de capa',
  quarto: 'Fotos dos quartos',
  banheiro: 'Fotos dos banheiros',
  cozinha: 'Fotos da cozinha',
  sala: 'Fotos da sala',
  garagem: 'Fotos da garagem',
  despensa: 'Fotos da despensa',
  quintal: 'Fotos do quintal',
};
type Specifications = {
  quantidadeQuartos: string;
  suites: string;
  banheiros: string;
  garagem: boolean;
  sala: boolean;
  cozinha: boolean;
  despensa: boolean;
  quintal: boolean;
  possuiMaisDeUmAndar: boolean;
  quantidadeAndares: string;
  estaEmAndar: boolean;
  andar: string;
  suite: boolean;
  tipoImovelOrigem: 'Casa' | 'Apartamento';
  tipoQuarto: 'INDIVIDUAL' | 'COMPARTILHADO';
};
type PropertyForm = {
  titulo: string;
  descricao: string;
  tipoImovel: PropertyType;
  endereco: string;
  numero: string;
  bairro: string;
  cep: string;
  latitude: number | null;
  longitude: number | null;
  valorMensal: string;
  contasInclusas: string[];
  regras: string[];
  tags: string[];
  especificacoes: Specifications;
  fotos: PhotoGroups;
};

function specificationsFor(type: PropertyType): Specifications {
  const isKitnet = type === 'Kitnet';
  return {
    quantidadeQuartos: isKitnet ? '1' : '',
    suites: isKitnet ? '0' : '',
    banheiros: isKitnet ? '1' : '',
    garagem: false,
    sala: false,
    cozinha: isKitnet,
    despensa: false,
    quintal: false,
    possuiMaisDeUmAndar: false,
    quantidadeAndares: '',
    estaEmAndar: false,
    andar: '',
    suite: false,
    tipoImovelOrigem: 'Casa',
    tipoQuarto: 'INDIVIDUAL',
  };
}

function emptyPhotos(): PhotoGroups {
  return { capa: [], quarto: [], banheiro: [], cozinha: [], sala: [], garagem: [], despensa: [], quintal: [] };
}

function requiredPhotoGroups(type: PropertyType, specs: Specifications): PhotoGroup[] {
  if (type === 'Quarto') return specs.suite ? ['capa', 'quarto', 'banheiro'] : ['capa', 'quarto'];

  const groups: PhotoGroup[] = ['capa'];
  if (Number(specs.quantidadeQuartos) > 0) groups.push('quarto');
  if (Number(specs.banheiros) > 0) groups.push('banheiro');
  if (specs.cozinha) groups.push('cozinha');
  if (specs.sala) groups.push('sala');
  if (specs.garagem) groups.push('garagem');
  if (specs.despensa) groups.push('despensa');
  if (specs.quintal) groups.push('quintal');
  return groups;
}

const INITIAL_FORM: PropertyForm = {
  titulo: '',
  descricao: '',
  tipoImovel: 'Casa',
  endereco: '',
  numero: '',
  bairro: '',
  cep: '',
  latitude: null,
  longitude: null,
  valorMensal: '',
  contasInclusas: [],
  regras: [],
  tags: [],
  especificacoes: specificationsFor('Casa'),
  fotos: emptyPhotos(),
};

export default function NovoImovel() {
  const { user } = useUser(['PROPRIETARIO']);
  const router = useRouter();
  const [f, setF] = useState<PropertyForm>(INITIAL_FORM);
  const [mapQuery, setMapQuery] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<LocationResult | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  function set<K extends keyof PropertyForm>(key: K, value: PropertyForm[K]) {
    setF((previous) => ({ ...previous, [key]: value }));
  }

  function setSpecification<K extends keyof Specifications>(key: K, value: Specifications[K]) {
    setF((previous) => ({
      ...previous,
      especificacoes: { ...previous.especificacoes, [key]: value },
    }));
  }

  function setPropertyType(type: PropertyType) {
    setF((previous) => ({ ...previous, tipoImovel: type, especificacoes: specificationsFor(type) }));
  }

  function toggleList(key: 'contasInclusas' | 'regras' | 'tags', value: string) {
    const list = f[key];
    set(key, list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  }

  function updateMapQuery(query: string) {
    setMapQuery(query);
    setSelectedLocation(null);
    setF((previous) => ({ ...previous, latitude: null, longitude: null }));
  }

  function selectLocation(location: LocationResult | null) {
    setSelectedLocation(location);
    if (location) {
      setF((previous) => ({
        ...previous,
        bairro: location.searchText,
        latitude: location.latitude,
        longitude: location.longitude,
      }));
    } else {
      setF((previous) => ({ ...previous, latitude: null, longitude: null }));
    }
  }

  async function addPhoto(group: keyof PhotoGroups, files: FileList | null) {
    if (!files) return;
    try {
      const urls = await Promise.all([...files].map((file) => upload('/uploads/foto', file).then((result) => result.url as string)));
      setF((previous) => ({
        ...previous,
        fotos: { ...previous.fotos, [group]: [...previous.fotos[group], ...urls] },
      }));
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Não foi possível enviar as fotos.');
    }
  }

  function removePhoto(group: keyof PhotoGroups, url: string) {
    setF((previous) => ({
      ...previous,
      fotos: { ...previous.fotos, [group]: previous.fotos[group].filter((photo) => photo !== url) },
    }));
  }

  async function submit() {
    setErr('');
    const price = Number(f.valorMensal);
    if (!f.titulo.trim() || !f.endereco.trim() || !f.numero.trim() || !f.bairro.trim() || !f.cep.trim()) {
      setErr('Preencha o título e todos os campos do endereço.');
      return;
    }
    if (!selectedLocation || f.latitude == null || f.longitude == null) {
      setErr('Pesquise o imóvel no mapa e selecione um local em Quixadá.');
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setErr('Informe um valor mensal maior que zero.');
      return;
    }
    const specs = f.especificacoes;
    let specifications: Record<string, string | number | boolean>;
    let offer: { nome: string; tipoVaga: 'INDIVIDUAL' | 'COMPARTILHADO' | 'IMOVEL_COMPLETO'; valorMensal: number };
    if (f.tipoImovel === 'Quarto') {
      specifications = {
        suite: specs.suite,
        tipoImovelOrigem: specs.tipoImovelOrigem,
        tipoQuarto: specs.tipoQuarto,
      };
      offer = {
        nome: specs.suite ? 'Quarto Suíte' : 'Quarto',
        tipoVaga: specs.tipoQuarto,
        valorMensal: price,
      };
    } else {
      const bedrooms = Number(specs.quantidadeQuartos);
      const suites = Number(specs.suites);
      const bathrooms = Number(specs.banheiros);
      if (!Number.isInteger(bedrooms) || bedrooms < 1 || !Number.isInteger(suites) || suites < 0 ||
          suites > bedrooms || !Number.isInteger(bathrooms) || bathrooms < 1) {
        setErr('Informe quantos quartos e banheiros há e confira a quantidade de suítes.');
        return;
      }

      specifications = {
        quantidadeQuartos: bedrooms,
        suites,
        banheiros: bathrooms,
        garagem: specs.garagem,
        sala: specs.sala,
        cozinha: specs.cozinha,
        despensa: specs.despensa,
        quintal: specs.quintal,
      };

      if (f.tipoImovel === 'Casa') {
        const floors = specs.possuiMaisDeUmAndar ? Number(specs.quantidadeAndares) : 1;
        if (!Number.isInteger(floors) || floors < 1 || (specs.possuiMaisDeUmAndar && floors < 2)) {
          setErr('Informe a quantidade de andares da casa.');
          return;
        }
        specifications.possuiMaisDeUmAndar = specs.possuiMaisDeUmAndar;
        specifications.quantidadeAndares = floors;
      } else if (f.tipoImovel === 'Kitnet') {
        if (specs.estaEmAndar && !specs.andar.trim()) {
          setErr('Informe o andar da kitnet.');
          return;
        }
        const floor = specs.estaEmAndar ? Number(specs.andar) : 0;
        if (!Number.isInteger(floor) || floor < 0) {
          setErr('Informe o andar da kitnet ou indique que ela fica no térreo.');
          return;
        }
        specifications.estaEmAndar = specs.estaEmAndar;
        specifications.andar = floor;
      } else {
        if (!specs.andar.trim()) {
          setErr('Informe o andar do apartamento (use 0 para térreo).');
          return;
        }
        const floor = Number(specs.andar);
        if (!Number.isInteger(floor) || floor < 0) {
          setErr('Informe o andar do apartamento (use 0 para térreo).');
          return;
        }
        specifications.andar = floor;
      }

      offer = { nome: 'Imóvel completo', tipoVaga: 'IMOVEL_COMPLETO', valorMensal: price };
    }

    const requiredPhotos = requiredPhotoGroups(f.tipoImovel, specs);
    const missingPhotos = requiredPhotos.filter((group) => !f.fotos[group].length);
    if (missingPhotos.length) {
      setErr(`Envie ao menos uma foto para: ${missingPhotos.map((group) => PHOTO_LABELS[group]).join(', ')}.`);
      return;
    }

    setBusy(true);
    try {
      await api('/properties', {
        json: {
          titulo: f.titulo.trim(),
          descricao: f.descricao.trim(),
          tipoImovel: f.tipoImovel,
          endereco: f.endereco.trim(),
          numero: f.numero.trim(),
          bairro: f.bairro.trim(),
          cep: f.cep,
          latitude: f.latitude,
          longitude: f.longitude,
          valorMensal: price,
          especificacoes: specifications,
          contasInclusas: f.contasInclusas,
          regras: f.regras,
          tags: f.tags,
          fotos: Object.fromEntries(requiredPhotos.map((group) => [group, f.fotos[group]])),
          quartos: [offer],
        },
      });
      router.push('/proprietario');
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Não foi possível criar o anúncio.');
    } finally {
      setBusy(false);
    }
  }

  const chips = (key: 'contasInclusas' | 'regras' | 'tags', options: string[]) => (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={f[key].includes(option)}
          onClick={() => toggleList(key, option)}
          className={`chip ${f[key].includes(option) ? 'chip-on' : ''}`}
        >
          {option}
        </button>
      ))}
    </div>
  );

  const featureToggle = (key: 'garagem' | 'sala' | 'cozinha' | 'despensa' | 'quintal', label: string) => (
    <label key={key} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm">
      <input
        type="checkbox"
        checked={f.especificacoes[key]}
        onChange={(event) => setSpecification(key, event.target.checked)}
        className="accent-primary"
      />
      {label}
    </label>
  );

  const numberField = (
    key: 'quantidadeQuartos' | 'suites' | 'banheiros' | 'quantidadeAndares' | 'andar',
    label: string,
    min = 0,
  ) => (
    <div>
      <label className="label" htmlFor={key}>{label}</label>
      <input
        id={key}
        className="input"
        type="number"
        min={min}
        step="1"
        value={f.especificacoes[key]}
        onChange={(event) => setSpecification(key, event.target.value)}
      />
    </div>
  );

  const isQuarto = f.tipoImovel === 'Quarto';

  return (
    <>
      <Navbar user={user} />
      <div className="mx-auto max-w-[1200px] px-6 py-8">
        <div className="card space-y-8">
          <h1 className="text-xl font-semibold">Criar anúncio</h1>
          {err && <p role="alert" className="rounded-lg bg-danger/15 p-3 text-sm text-danger">{err}</p>}

          <div className="grid gap-8 lg:grid-cols-2">
            <section className="space-y-4">
              <h2 className="font-medium">1. Imóvel e localização</h2>
              <div>
                <label className="label" htmlFor="titulo">Título do anúncio</label>
                <input id="titulo" className="input" maxLength={120} value={f.titulo} onChange={(event) => set('titulo', event.target.value)} />
              </div>
              <div>
                <label className="label" htmlFor="descricao">Descrição do anúncio</label>
                <textarea
                  id="descricao"
                  className="input"
                  rows={6}
                  placeholder="Conte mais sobre o imóvel e o que ele oferece."
                  value={f.descricao}
                  onChange={(event) => set('descricao', event.target.value)}
                />
                <p className="mt-1 text-xs text-slate-400">Sem limite de caracteres.</p>
              </div>
              <div>
                <label className="label" htmlFor="tipoImovel">Tipo de imóvel</label>
                <select id="tipoImovel" className="input" value={f.tipoImovel} onChange={(event) => setPropertyType(event.target.value as PropertyType)}>
                  <option value="Casa">Casa</option>
                  <option value="Kitnet">Kitnet</option>
                  <option value="Apartamento">Apartamento</option>
                  <option value="Quarto">Apenas quarto</option>
                </select>
              </div>
              <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
                <div>
                  <label className="label" htmlFor="endereco">Rua / Avenida</label>
                  <input id="endereco" className="input" value={f.endereco} onChange={(event) => set('endereco', event.target.value)} />
                </div>
                <div>
                  <label className="label" htmlFor="numero">Número</label>
                  <input id="numero" className="input" value={f.numero} onChange={(event) => set('numero', event.target.value)} />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="bairro">Bairro</label>
                  <input id="bairro" className="input" value={f.bairro} onChange={(event) => set('bairro', event.target.value)} />
                </div>
                <div>
                  <label className="label" htmlFor="cep">CEP</label>
                  <input
                    id="cep"
                    className="input"
                    inputMode="numeric"
                    maxLength={9}
                    placeholder="63900-000"
                    value={f.cep}
                    onChange={(event) => {
                      const digits = event.target.value.replace(/\D/g, '').slice(0, 8);
                      set('cep', digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits);
                    }}
                  />
                </div>
              </div>
              <LocationPicker
                query={mapQuery}
                selected={selectedLocation}
                onQueryChange={updateMapQuery}
                onSelect={selectLocation}
                label="Localizar o imóvel no mapa"
                inputId="property-map-query"
              />
            </section>

            <section className="space-y-4">
              <h2 className="font-medium">2. Características do imóvel</h2>
              {isQuarto ? (
                <>
                  <div>
                    <label className="label" htmlFor="tipoImovelOrigem">O quarto fica em</label>
                    <select
                      id="tipoImovelOrigem"
                      className="input"
                      value={f.especificacoes.tipoImovelOrigem}
                      onChange={(event) => setSpecification('tipoImovelOrigem', event.target.value as 'Casa' | 'Apartamento')}
                    >
                      <option value="Casa">Casa</option>
                      <option value="Apartamento">Apartamento</option>
                    </select>
                  </div>
                  <div>
                    <label className="label" htmlFor="tipoQuarto">Disponibilidade</label>
                    <select
                      id="tipoQuarto"
                      className="input"
                      value={f.especificacoes.tipoQuarto}
                      onChange={(event) => setSpecification('tipoQuarto', event.target.value as 'INDIVIDUAL' | 'COMPARTILHADO')}
                    >
                      <option value="INDIVIDUAL">Quarto individual</option>
                      <option value="COMPARTILHADO">Quarto compartilhado</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-2 rounded-lg border border-line px-3 py-3 text-sm">
                    <input
                      type="checkbox"
                      checked={f.especificacoes.suite}
                      onChange={(event) => setSpecification('suite', event.target.checked)}
                      className="accent-primary"
                    />
                    O quarto é suíte (tem banheiro privativo)
                  </label>
                </>
              ) : (
                <>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {numberField('quantidadeQuartos', 'Quartos', 1)}
                    {numberField('suites', 'Suítes', 0)}
                    {numberField('banheiros', 'Banheiros', 1)}
                  </div>
                  <div>
                    <p className="label">Comodidades</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {featureToggle('garagem', 'Garagem')}
                      {featureToggle('sala', 'Sala')}
                      {featureToggle('cozinha', 'Cozinha')}
                      {featureToggle('despensa', 'Despensa')}
                      {featureToggle('quintal', 'Quintal')}
                    </div>
                  </div>
                  {f.tipoImovel === 'Casa' && (
                    <>
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={f.especificacoes.possuiMaisDeUmAndar}
                          onChange={(event) => setSpecification('possuiMaisDeUmAndar', event.target.checked)}
                          className="accent-primary"
                        />
                        A casa possui mais de um andar
                      </label>
                      {f.especificacoes.possuiMaisDeUmAndar && numberField('quantidadeAndares', 'Quantidade de andares', 2)}
                    </>
                  )}
                  {f.tipoImovel === 'Apartamento' && numberField('andar', 'Andar do apartamento (0 para térreo)', 0)}
                  {f.tipoImovel === 'Kitnet' && (
                    <>
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={f.especificacoes.estaEmAndar}
                          onChange={(event) => setSpecification('estaEmAndar', event.target.checked)}
                          className="accent-primary"
                        />
                        A kitnet fica em um andar acima do térreo
                      </label>
                      {f.especificacoes.estaEmAndar && numberField('andar', 'Andar da kitnet', 1)}
                    </>
                  )}
                </>
              )}
              <div>
                <label className="label" htmlFor="valorMensal">
                  {isQuarto ? 'Valor mensal do quarto (R$)' : 'Valor mensal do imóvel completo (R$)'}
                </label>
                <input
                  id="valorMensal"
                  className="input"
                  type="number"
                  min="1"
                  step="0.01"
                  value={f.valorMensal}
                  onChange={(event) => set('valorMensal', event.target.value)}
                />
              </div>
              <p className="text-xs text-slate-400">
                {isQuarto
                  ? 'Informe se água, energia ou internet já estão incluídas no valor do quarto.'
                  : 'O valor é referente ao imóvel inteiro. Marque abaixo as contas incluídas.'}
              </p>
            </section>
          </div>

          <section className="space-y-4">
            <h2 className="font-medium">3. Especificações (Contas/Regras)</h2>
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-2">
                <p className="label">Contas inclusas no valor</p>
                {chips('contasInclusas', CONTAS)}
              </div>
              <div className="space-y-2">
                <p className="label">Regras do local</p>
                {chips('regras', REGRAS)}
              </div>
            </div>
            <div className="space-y-2">
              <p className="label">Perfil da moradia</p>
              {chips('tags', TAGS)}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="font-medium">4. Fotos do imóvel</h2>
            <p className="text-sm text-slate-400">A foto de capa é obrigatória. Envie ao menos uma foto para cada ambiente exibido.</p>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {requiredPhotoGroups(f.tipoImovel, f.especificacoes).map((key) => (
                <div key={key} className="space-y-2">
                  <label
                    htmlFor={`fotos-${key}`}
                    className={`grid h-32 cursor-pointer place-items-center rounded-xl border-2 border-dashed text-center text-sm ${
                      f.fotos[key].length ? 'border-ok text-ok' : 'border-line text-slate-400'
                    }`}
                  >
                    <input
                      id={`fotos-${key}`}
                      type="file"
                      multiple
                      accept="image/*"
                      className="hidden"
                      onChange={(event) => {
                        void addPhoto(key, event.currentTarget.files);
                        event.currentTarget.value = '';
                      }}
                    />
                    {PHOTO_LABELS[key]}<br />
                    {f.fotos[key].length ? `${f.fotos[key].length} foto(s) — adicionar mais` : 'Enviar fotos'}
                  </label>
                  {f.fotos[key].map((url, index) => (
                    <div key={`${url}-${index}`} className="flex items-center gap-2 rounded-lg border border-line p-2">
                      <img src={url} alt={`${PHOTO_LABELS[key]} ${index + 1}`} className="h-14 w-14 rounded object-cover" />
                      <span className="min-w-0 flex-1 truncate text-xs">{PHOTO_LABELS[key]} {index + 1}</span>
                      <button
                        type="button"
                        aria-label={`Remover foto ${index + 1} de ${PHOTO_LABELS[key]}`}
                        className="btn-danger px-2 py-1 text-xs"
                        onClick={() => removePhoto(key, url)}
                      >
                        Remover
                      </button>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </section>

          <div className="flex justify-end">
            <button type="button" className="btn-primary" disabled={busy} onClick={submit}>
              {busy ? 'Enviando...' : 'Publicar (enviar para análise)'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
