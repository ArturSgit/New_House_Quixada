import { BadRequestException, Body, Controller, ForbiddenException, Get, Injectable, Module,
  NotFoundException, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { FindOptionsWhere, In, Repository } from 'typeorm';
import { IsBoolean, IsEmail, IsNumber, IsObject, IsOptional, IsString, Max, Min } from 'class-validator';
import { Review, Room, Stay, User } from '../entities';
import { AuthGuard, CurrentUser, Roles } from '../common/auth';

class CreateStayDto { @IsString() roomId: string; @IsEmail() emailEstudante: string; }
class ReviewImovelDto { @IsString() stayId: string; @IsNumber() @Min(1) @Max(5) nota: number; @IsOptional() @IsString() comentario?: string; }
class ReviewTenantDto {
  @IsString() stayId: string;
  @IsObject() notas: { pontualidade: number; conservacao: number; convivencia: number };
  @IsOptional() @IsString() comentario?: string;
  @IsOptional() @IsBoolean() recomenda?: boolean;
}

@Injectable()
export class StaysService {
  constructor(
    @InjectRepository(Stay) private stays: Repository<Stay>,
    @InjectRepository(Review) private reviews: Repository<Review>,
    @InjectRepository(Room) private rooms: Repository<Room>,
    @InjectRepository(User) private users: Repository<User>,
  ) {}

  // O proprietário confirma que o estudante mora no quarto (sem contrato)
  async create(ownerId: string, dto: CreateStayDto) {
    const room = await this.rooms.findOne({ where: { id: dto.roomId }, relations: ['property'] });
    if (!room || room.property.ownerId !== ownerId) throw new ForbiddenException();
    const student = await this.users.findOneBy({ email: dto.emailEstudante.toLowerCase(), role: 'ESTUDANTE' });
    if (!student) throw new NotFoundException('Estudante não encontrado');
    return this.stays.save(this.stays.create({ roomId: room.id, studentId: student.id, ownerId }));
  }

  async close(ownerId: string, id: string) {
    const s = await this.stays.findOneBy({ id });
    if (!s) throw new NotFoundException();
    if (s.ownerId !== ownerId) throw new ForbiddenException();
    s.status = 'ENCERRADA'; s.fim = new Date();
    return this.stays.save(s);
  }

  async mine(userId: string) {
    const rows = await this.stays.find({ where: [{ studentId: userId }, { ownerId: userId }], relations: ['room', 'room.property', 'student'], order: { inicio: 'DESC' } });
    const done = await this.reviews.find({ where: rows.map((s) => ({ stayId: s.id })) });
    return rows.map((s) => ({
      id: s.id, imovel: `${s.room.property.titulo} - ${s.room.nome}`, estudante: s.student.nome, status: s.status,
      inicio: s.inicio, fim: s.fim,
      avaliouImovel: done.some((r) => r.stayId === s.id && r.alvo === 'IMOVEL'),
      avaliouInquilino: done.some((r) => r.stayId === s.id && r.alvo === 'INQUILINO'),
    }));
  }

  async reviewsMine(userId: string) {
    const user = await this.users.findOneByOrFail({ id: userId });
    const ownerRooms = user.role === 'PROPRIETARIO'
      ? await this.rooms.createQueryBuilder('r')
        .innerJoin('r.property', 'p')
        .where('p.ownerId = :userId', { userId })
        .select(['r.id'])
        .getMany()
      : [];
    const conditions: FindOptionsWhere<Review>[] = [{ autorId: userId }];
    if (user.role === 'ESTUDANTE') conditions.push({ alvoUserId: userId, alvo: 'INQUILINO' });
    if (ownerRooms.length) conditions.push({ roomId: In(ownerRooms.map((room) => room.id)), alvo: 'IMOVEL' });

    const reviews = await this.reviews.find({ where: conditions, order: { createdAt: 'DESC' } });
    const roomIds = [...new Set(reviews.map((review) => review.roomId))];
    const rooms = roomIds.length
      ? await this.rooms.find({ where: { id: In(roomIds) }, relations: ['property'] })
      : [];
    const roomsById = new Map(rooms.map((room) => [room.id, room]));

    return reviews.map((review) => {
      const direcao = review.autorId === userId ? 'ENVIADA' : 'RECEBIDA';
      const hideOrigin = direcao === 'RECEBIDA' && review.alvo === 'INQUILINO';
      const room = roomsById.get(review.roomId);
      const referencia = hideOrigin
        ? null
        : room?.property
          ? `${room.property.titulo} - ${room.nome}`
          : 'Anúncio removido';

      return {
        id: review.id,
        roomId: hideOrigin ? null : review.roomId,
        categoria: review.alvo,
        direcao,
        referencia,
        nota: review.nota,
        comentario: review.comentario,
        notas: review.notas,
        recomenda: review.recomenda,
        em: review.createdAt,
      };
    });
  }

  private async closedStay(id: string) {
    const s = await this.stays.findOneBy({ id });
    if (!s) throw new NotFoundException();
    if (s.status !== 'ENCERRADA') throw new BadRequestException('A moradia precisa estar encerrada para avaliar');
    return s;
  }

  // RF019 — estudante avalia imóvel/proprietário
  async reviewProperty(studentId: string, dto: ReviewImovelDto) {
    const s = await this.closedStay(dto.stayId);
    if (s.studentId !== studentId) throw new ForbiddenException();
    return this.reviews.save(this.reviews.create({ stayId: s.id, roomId: s.roomId, autorId: studentId, alvo: 'IMOVEL', nota: dto.nota, notas: { geral: dto.nota }, comentario: dto.comentario }));
  }

  // RF020 — proprietário avalia inquilino
  async reviewTenant(ownerId: string, dto: ReviewTenantDto) {
    const s = await this.closedStay(dto.stayId);
    if (s.ownerId !== ownerId) throw new ForbiddenException();
    const v = Object.values(dto.notas);
    return this.reviews.save(this.reviews.create({
      stayId: s.id, roomId: s.roomId, autorId: ownerId, alvoUserId: s.studentId, alvo: 'INQUILINO',
      notas: dto.notas, nota: v.reduce((a, b) => a + b, 0) / v.length, comentario: dto.comentario, recomenda: !!dto.recomenda,
    }));
  }

  // Reputação do inquilino: visível apenas para proprietários verificados
  async reputation(ownerId: string, studentId: string) {
    const owner = await this.users.findOneByOrFail({ id: ownerId });
    if (owner.statusVerificacao !== 'VERIFICADO') throw new ForbiddenException();
    const rs = await this.reviews.find({ where: { alvo: 'INQUILINO', alvoUserId: studentId } });
    return { total: rs.length, media: rs.length ? rs.reduce((a, b) => a + b.nota, 0) / rs.length : null, comentarios: rs.map((r) => r.comentario) };
  }
}

@UseGuards(AuthGuard) @Controller()
export class StaysController {
  constructor(private svc: StaysService) {}
  @Roles('PROPRIETARIO') @Post('stays') create(@CurrentUser() u, @Body() b: CreateStayDto) { return this.svc.create(u.sub, b); }
  @Roles('PROPRIETARIO') @Patch('stays/:id/encerrar') close(@CurrentUser() u, @Param('id') id: string) { return this.svc.close(u.sub, id); }
  @Get('stays/mine') mine(@CurrentUser() u) { return this.svc.mine(u.sub); }
  @Roles('ESTUDANTE', 'PROPRIETARIO') @Get('reviews/mine') reviewsMine(@CurrentUser() u) { return this.svc.reviewsMine(u.sub); }
  @Roles('ESTUDANTE') @Post('reviews/imovel') rp(@CurrentUser() u, @Body() b: ReviewImovelDto) { return this.svc.reviewProperty(u.sub, b); }
  @Roles('PROPRIETARIO') @Post('reviews/inquilino') rt(@CurrentUser() u, @Body() b: ReviewTenantDto) { return this.svc.reviewTenant(u.sub, b); }
  @Roles('PROPRIETARIO') @Get('students/:id/reputacao') rep(@CurrentUser() u, @Param('id') id: string) { return this.svc.reputation(u.sub, id); }
}

@Module({ imports: [TypeOrmModule.forFeature([Stay, Review, Room, User])], controllers: [StaysController], providers: [StaysService] })
export class StaysModule {}
