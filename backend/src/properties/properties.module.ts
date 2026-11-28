import { BadGatewayException, BadRequestException, Body, Controller, ForbiddenException, Get, Injectable, Module,
  NotFoundException, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsIn, IsNumber, IsObject, IsOptional, IsString, MaxLength } from 'class-validator';
import { Property, Review, Room, User } from '../entities';
import { AuthGuard, CurrentUser, Roles } from '../common/auth';

type CampusFilter = 'UECE' | 'UFC';
type DistanceBand = 'ATE_1KM' | '1_A_3KM' | '3_A_5KM' | 'ACIMA_5KM';
const CAMPI: Record<CampusFilter, { lat: number; lng: number }> = {
  UECE: { lat: -4.9681078, lng: -39.0245669 },
  UFC: { lat: -4.980084, lng: -39.0564813 },
};
const AMBIENTES = ['quarto', 'banheiro', 'fachada', 'areasComuns'];
const QUIXADA_AREA = {
  south: -5.1681703,
  north: -4.6641065,
  west: -39.2341117,
  east: -38.6153479,
};
const GEOCODING_CACHE_TTL = 6 * 60 * 60 * 1000;
const geocodingCache = new Map<string, { expiresAt: number; results: LocationSearchResult[] }>();
let geocodingQueue: Promise<void> = Promise.resolve();
let lastGeocodingRequest = 0;

type LocationSearchResult = {
  label: string;
  searchText: string;
  latitude: number;
  longitude: number;
};

type NominatimResult = {
  display_name: string;
  lat: string;
  lon: string;
  address?: Record<string, string>;
};

function normalizeLocationName(value: string) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('pt-BR').trim();
}

function getLocationSearchText(term: string, address: Record<string, string>) {
  const candidates = [address.road, address.neighbourhood, address.suburb, address.quarter, address.city_district]
    .filter((name): name is string => Boolean(name));
  const normalizedTerm = normalizeLocationName(term.replace(/\d+/g, ' '));
  const matchingAddress = normalizedTerm
    ? candidates.find((name) => {
      const normalizedName = normalizeLocationName(name);
      return normalizedTerm.includes(normalizedName) || normalizedName.includes(normalizedTerm);
    })
    : undefined;

  return matchingAddress ?? address.suburb ?? address.neighbourhood ?? address.quarter ?? address.city_district ?? address.road ?? term;
}

function isQuixadaResult(result: NominatimResult) {
  const latitude = Number(result.lat);
  const longitude = Number(result.lon);
  const address = result.address ?? {};
  const municipalities = [address.city, address.town, address.village, address.municipality, address.county]
    .filter((name): name is string => Boolean(name))
    .map(normalizeLocationName);

  return Number.isFinite(latitude) && Number.isFinite(longitude)
    && latitude >= QUIXADA_AREA.south && latitude <= QUIXADA_AREA.north
    && longitude >= QUIXADA_AREA.west && longitude <= QUIXADA_AREA.east
    && municipalities.includes('quixada')
    && normalizeLocationName(address.state ?? '') === 'ceara'
    && address.country_code?.toLocaleLowerCase() === 'br';
}

function requestNominatim(url: URL) {
  const request = geocodingQueue.then(async () => {
    const delay = Math.max(0, 1000 - (Date.now() - lastGeocodingRequest));
    if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
    lastGeocodingRequest = Date.now();
    return fetch(url, {
      headers: {
        'User-Agent': 'NewHouseQuixada/1.0 (+https://github.com/ArturSgit/New_House_Quixada)',
        'Accept-Language': 'pt-BR',
      },
      signal: AbortSignal.timeout(10000),
    });
  });
  geocodingQueue = request.then(() => undefined, () => undefined);
  return request;
}

type ContaInclusaFilter = 'ENERGIA' | 'INTERNET' | 'AGUA' | 'GAS' | 'TODOS';
const CONTA_INCLUSA_PATTERNS: Record<Exclude<ContaInclusaFilter, 'TODOS'>, string> = {
  ENERGIA: '%Energia%',
  INTERNET: '%Internet%',
  AGUA: '%Água%',
  GAS: '%Gás%',
};

class SearchDto {
  @IsOptional() @IsIn(['UECE', 'UFC']) campus?: CampusFilter;
  @IsOptional() @Type(() => Number) @IsNumber() raioKm?: number; // 1 | 3 | 5 (RF011)
  @IsOptional() @IsIn(['ATE_1KM', '1_A_3KM', '3_A_5KM', 'ACIMA_5KM']) faixaDistancia?: DistanceBand;
  @IsOptional() @Type(() => Number) @IsNumber() maxPreco?: number; // RF010
  @IsOptional() @IsString() @MaxLength(100) bairro?: string;
  @IsOptional() @Type(() => Number) @IsNumber() latitude?: number;
  @IsOptional() @Type(() => Number) @IsNumber() longitude?: number;
  @IsOptional() @IsString() contasInclusas?: string; // 'true'
  @IsOptional() @IsIn(['ENERGIA', 'INTERNET', 'AGUA', 'GAS', 'TODOS']) contaInclusa?: ContaInclusaFilter;
  @IsOptional() @IsString() tags?: string; // RF012 (csv)
  @IsOptional() @IsString() estilo?: string; // perfil do estudante (csv) p/ % de compatibilidade
}
class RoomInput {
  @IsString() nome: string;
  @IsIn(['INDIVIDUAL', 'COMPARTILHADO', 'IMOVEL_COMPLETO']) tipoVaga: string;
  @IsNumber() valorMensal: number;
}
class CreatePropertyDto {
  @IsString() titulo: string;
  @IsString() tipoImovel: string;
  @IsString() endereco: string;
  @IsString() bairro: string;
  @IsNumber() latitude: number;
  @IsNumber() longitude: number;
  @IsArray() @IsString({ each: true }) contasInclusas: string[];
  @IsArray() @IsString({ each: true }) regras: string[];
  @IsArray() @IsString({ each: true }) tags: string[];
  @IsOptional() @IsString() publicoAlvo?: string;
  @IsObject() fotos: Record<string, string[]>;
  @IsArray() quartos: RoomInput[];
}
class PriceDto { @IsNumber() valorMensal: number; }
class StatusDto { @IsIn(['ATIVO', 'ALUGADO']) status: 'ATIVO' | 'ALUGADO'; }

@Injectable()
export class PropertiesService {
  constructor(
    @InjectRepository(Room) private rooms: Repository<Room>,
    @InjectRepository(Property) private props: Repository<Property>,
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(Review) private reviews: Repository<Review>,
  ) {}

  private card(r: Room, dist?: number, estilo?: string[]) {
    const p = r.property;
    const traits = [...(p.tags ?? []), ...(p.regras ?? [])];
    return {
      id: r.id, titulo: p.titulo, nome: r.nome, tipoVaga: r.tipoVaga, valorMensal: r.valorMensal,
      status: r.status, bairro: p.bairro, contasInclusas: p.contasInclusas ?? [], tags: p.tags ?? [],
      foto: p.fotos?.quarto?.[0] ?? p.fotos?.fachada?.[0] ?? null,
      distanciaM: dist != null ? Math.round(dist) : null,
      verificado: p.owner?.statusVerificacao === 'VERIFICADO',
      compat: estilo?.length ? Math.round((estilo.filter((e) => traits.includes(e)).length / estilo.length) * 100) : null,
    };
  }

  /** RF010 + RF011 + RF012: filtra por preço, contas, raio (PostGIS) e tags; ordena por proximidade. */
  async searchLocations(query: string) {
    const term = query?.trim() ?? '';
    if (term.length < 3 || term.length > 100)
      throw new BadRequestException('Informe um bairro ou rua com 3 a 100 caracteres');

    const cacheKey = normalizeLocationName(term);
    const cached = geocodingCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) return cached.results;

    const url = new URL(process.env.GEOCODER_URL ?? 'https://nominatim.openstreetmap.org/search');
    url.search = new URLSearchParams({
      q: `${term}, Quixadá, Ceará, Brasil`,
      format: 'jsonv2',
      addressdetails: '1',
      limit: '6',
      bounded: '1',
      viewbox: `${QUIXADA_AREA.west},${QUIXADA_AREA.north},${QUIXADA_AREA.east},${QUIXADA_AREA.south}`,
    }).toString();

    const response = await requestNominatim(url);
    if (!response.ok) throw new BadGatewayException('Serviço de busca de endereços indisponível');
    const places = await response.json() as NominatimResult[];
    const results = places.filter(isQuixadaResult).map((place) => ({
      label: place.display_name,
      searchText: getLocationSearchText(term, place.address ?? {}),
      latitude: Number(place.lat),
      longitude: Number(place.lon),
    }));

    if (geocodingCache.size >= 200) geocodingCache.delete(geocodingCache.keys().next().value!);
    geocodingCache.set(cacheKey, { expiresAt: Date.now() + GEOCODING_CACHE_TTL, results });
    return results;
  }

  async search(q: SearchDto) {
    const campus = q.campus ? CAMPI[q.campus] : undefined;
    const mapLocation = q.latitude != null && q.longitude != null
      ? { lat: q.latitude, lng: q.longitude }
      : undefined;
    const location = mapLocation ?? campus;
    const dist = 'ST_DistanceSphere(ST_MakePoint(p.longitude, p.latitude), ST_MakePoint(:lng, :lat))';
    const campusDist = 'ST_DistanceSphere(ST_MakePoint(p.longitude, p.latitude), ST_MakePoint(:campusLng, :campusLat))';
    const qb = this.rooms.createQueryBuilder('r')
      .innerJoinAndSelect('r.property', 'p')
      .leftJoinAndSelect('p.owner', 'o')
      .where("r.status = 'ATIVO'")
      .andWhere('p.latitude BETWEEN :south AND :north', { south: QUIXADA_AREA.south, north: QUIXADA_AREA.north })
      .andWhere('p.longitude BETWEEN :west AND :east', { west: QUIXADA_AREA.west, east: QUIXADA_AREA.east });
    if (location) {
      qb.addSelect(dist, 'dist').setParameters({ lng: location.lng, lat: location.lat });
    }
    if (q.raioKm && location) qb.andWhere(`${dist} <= :raio`, { raio: q.raioKm * 1000 });
    if (q.faixaDistancia && !campus) throw new BadRequestException('Selecione uma universidade para filtrar por distância.');
    if (q.faixaDistancia && campus) {
      const campusParams = { campusLng: campus.lng, campusLat: campus.lat };
      switch (q.faixaDistancia) {
        case 'ATE_1KM':
          qb.andWhere(`${campusDist} <= 1000`, campusParams);
          break;
        case '1_A_3KM':
          qb.andWhere(`${campusDist} > 1000 AND ${campusDist} <= 3000`, campusParams);
          break;
        case '3_A_5KM':
          qb.andWhere(`${campusDist} > 3000 AND ${campusDist} <= 5000`, campusParams);
          break;
        case 'ACIMA_5KM':
          qb.andWhere(`${campusDist} > 5000`, campusParams);
          break;
      }
    }
    if (q.maxPreco) qb.andWhere('r.valorMensal <= :max', { max: q.maxPreco });
    if (q.bairro?.trim()) qb.andWhere('(p.bairro ILIKE :locality OR p.endereco ILIKE :locality)', { locality: `%${q.bairro.trim()}%` });
    if (q.contasInclusas === 'true') qb.andWhere("p.contasInclusas IS NOT NULL AND p.contasInclusas <> ''");
    if (q.contaInclusa === 'TODOS') {
      Object.entries(CONTA_INCLUSA_PATTERNS).forEach(([key, pattern]) => {
        qb.andWhere(`p.contasInclusas ILIKE :conta_${key}`, { [`conta_${key}`]: pattern });
      });
    } else if (q.contaInclusa) {
      qb.andWhere('p.contasInclusas ILIKE :contaInclusa', { contaInclusa: CONTA_INCLUSA_PATTERNS[q.contaInclusa] });
    }
    (q.tags?.split(',').filter(Boolean) ?? []).forEach((t, i) => qb.andWhere(`p.tags LIKE :t${i}`, { [`t${i}`]: `%${t}%` }));
    qb.orderBy(location ? 'dist' : 'r.createdAt', location ? 'ASC' : 'DESC').limit(50);
    const { entities, raw } = await qb.getRawAndEntities();
    const estilo = q.estilo?.split(',').filter(Boolean);
    return entities.map((r) => this.card(r, location ? Number(raw.find((x) => x.r_id === r.id)?.dist) : undefined, estilo));
  }

  async detail(id: string) {
    const r = await this.rooms.findOne({ where: { id }, relations: ['property', 'property.owner'] });
    if (!r || r.status === 'OCULTO' || r.status === 'REJEITADO') throw new NotFoundException();
    const revs = await this.reviews.find({ where: { roomId: id, alvo: 'IMOVEL' }, order: { createdAt: 'DESC' } });
    const p = r.property;
    return {
      ...this.card(r),
      tipoImovel: p.tipoImovel, endereco: p.endereco, regras: p.regras ?? [], publicoAlvo: p.publicoAlvo, fotos: p.fotos,
      owner: { id: p.owner.id, nome: p.owner.nome, verificado: p.owner.statusVerificacao === 'VERIFICADO' },
      avaliacaoMedia: revs.length ? revs.reduce((s, x) => s + x.nota, 0) / revs.length : null,
      avaliacoes: revs.map((x) => ({ nota: x.nota, comentario: x.comentario, em: x.createdAt })),
    };
  }

  async create(ownerId: string, dto: CreatePropertyDto) {
    const owner = await this.users.findOneByOrFail({ id: ownerId });
    if (owner.statusVerificacao !== 'VERIFICADO')
      throw new ForbiddenException('Seu cadastro precisa estar verificado para criar anúncios');
    // RF007: fotos obrigatórias dos 4 ambientes
    if (AMBIENTES.some((a) => !dto.fotos?.[a]?.length))
      throw new BadRequestException('É obrigatório enviar fotos do quarto, banheiro, fachada e áreas comuns');
    if (!dto.quartos?.length) throw new BadRequestException('Informe ao menos um quarto');
    const { quartos, ...data } = dto;
    const prop = await this.props.save(this.props.create({ ...data, ownerId }));
    // RF006: todo anúncio nasce EM_ANALISE
    await this.rooms.save(quartos.map((q) => this.rooms.create({
      ...q, propertyId: prop.id, status: 'EM_ANALISE', historicoPreco: [{ valor: q.valorMensal, em: new Date().toISOString() }],
    })));
    return { id: prop.id };
  }

  async mine(ownerId: string) {
    const rooms = await this.rooms.createQueryBuilder('r').innerJoinAndSelect('r.property', 'p')
      .where('p.ownerId = :ownerId', { ownerId }).orderBy('r.createdAt', 'DESC').getMany();
    return rooms.map((r) => ({ id: r.id, titulo: `${r.property.titulo} - ${r.nome}`, tipoVaga: r.tipoVaga, valorMensal: r.valorMensal, status: r.status, motivoRejeicao: r.motivoRejeicao }));
  }

  private async owned(roomId: string, ownerId: string) {
    const r = await this.rooms.findOne({ where: { id: roomId }, relations: ['property'] });
    if (!r) throw new NotFoundException();
    if (r.property.ownerId !== ownerId) throw new ForbiddenException();
    return r;
  }

  // RF008: edição de valor (histórico registrado)
  async setPrice(roomId: string, ownerId: string, valor: number) {
    const r = await this.owned(roomId, ownerId);
    r.historicoPreco = [...(r.historicoPreco ?? []), { valor, em: new Date().toISOString() }];
    r.valorMensal = valor;
    return this.rooms.save(r);
  }

  // RF009: Disponível <-> Alugado
  async setStatus(roomId: string, ownerId: string, status: 'ATIVO' | 'ALUGADO') {
    const r = await this.owned(roomId, ownerId);
    if (!['ATIVO', 'ALUGADO'].includes(r.status))
      throw new BadRequestException('Anúncio ainda não aprovado ou indisponível');
    r.status = status;
    return this.rooms.save(r);
  }
}

@Controller()
export class PropertiesController {
  constructor(private svc: PropertiesService) {}
  @Get('locations/search') searchLocations(@Query('q') query: string) { return this.svc.searchLocations(query); }
  @Get('rooms') search(@Query() q: SearchDto) { return this.svc.search(q); }
  @Get('rooms/:id') detail(@Param('id') id: string) { return this.svc.detail(id); }
  @UseGuards(AuthGuard) @Roles('PROPRIETARIO') @Post('properties')
  create(@CurrentUser() u, @Body() dto: CreatePropertyDto) { return this.svc.create(u.sub, dto); }
  @UseGuards(AuthGuard) @Roles('PROPRIETARIO') @Get('properties/mine')
  mine(@CurrentUser() u) { return this.svc.mine(u.sub); }
  @UseGuards(AuthGuard) @Roles('PROPRIETARIO') @Patch('rooms/:id')
  price(@CurrentUser() u, @Param('id') id: string, @Body() b: PriceDto) { return this.svc.setPrice(id, u.sub, b.valorMensal); }
  @UseGuards(AuthGuard) @Roles('PROPRIETARIO') @Patch('rooms/:id/status')
  status(@CurrentUser() u, @Param('id') id: string, @Body() b: StatusDto) { return this.svc.setStatus(id, u.sub, b.status); }
}

@Module({
  imports: [TypeOrmModule.forFeature([Room, Property, User, Review])],
  controllers: [PropertiesController],
  providers: [PropertiesService],
})
export class PropertiesModule {}
