import { BadRequestException, Body, Controller, ForbiddenException, Get, Injectable, Module,
  NotFoundException, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsIn, IsNumber, IsObject, IsOptional, IsString } from 'class-validator';
import { Property, Review, Room, User } from '../entities';
import { AuthGuard, CurrentUser, Roles } from '../common/auth';

// Coordenadas aproximadas — AJUSTE com as coordenadas reais dos campi.
const CAMPI: Record<string, { lat: number; lng: number }> = {
  UFC: { lat: -4.9707, lng: -39.0150 },
  UECE: { lat: -4.9690, lng: -39.0180 },
};
const AMBIENTES = ['quarto', 'banheiro', 'fachada', 'areasComuns'];

class SearchDto {
  @IsOptional() @IsString() campus?: string;
  @IsOptional() @Type(() => Number) @IsNumber() raioKm?: number; // 1 | 3 | 5 (RF011)
  @IsOptional() @Type(() => Number) @IsNumber() maxPreco?: number; // RF010
  @IsOptional() @IsString() contasInclusas?: string; // 'true'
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
  async search(q: SearchDto) {
    const campus = CAMPI[q.campus ?? 'UFC'] ?? CAMPI.UFC;
    const dist = 'ST_DistanceSphere(ST_MakePoint(p.longitude, p.latitude), ST_MakePoint(:lng, :lat))';
    const qb = this.rooms.createQueryBuilder('r')
      .innerJoinAndSelect('r.property', 'p')
      .leftJoinAndSelect('p.owner', 'o')
      .addSelect(dist, 'dist')
      .where("r.status = 'ATIVO'")
      .setParameters({ lng: campus.lng, lat: campus.lat });
    if (q.raioKm) qb.andWhere(`${dist} <= :raio`, { raio: q.raioKm * 1000 });
    if (q.maxPreco) qb.andWhere('r.valorMensal <= :max', { max: q.maxPreco });
    if (q.contasInclusas === 'true') qb.andWhere("p.contasInclusas IS NOT NULL AND p.contasInclusas <> ''");
    (q.tags?.split(',').filter(Boolean) ?? []).forEach((t, i) => qb.andWhere(`p.tags LIKE :t${i}`, { [`t${i}`]: `%${t}%` }));
    qb.orderBy('dist', 'ASC').limit(50);
    const { entities, raw } = await qb.getRawAndEntities();
    const estilo = q.estilo?.split(',').filter(Boolean);
    return entities.map((r) => this.card(r, Number(raw.find((x) => x.r_id === r.id)?.dist), estilo));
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
