import { BadRequestException, Body, Controller, ForbiddenException, Get, Injectable, Module, NotFoundException,
  Param, Patch, Post, UseGuards } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IsIn, IsOptional, IsString, Matches } from 'class-validator';
import { Room, Visit } from '../entities';
import { AuthGuard, CurrentUser, Roles } from '../common/auth';

class CreateVisitDto {
  @IsString() roomId: string;
  @IsIn(['PRESENCIAL', 'VIDEO']) tipo: string;
  @Matches(/^\d{4}-\d{2}-\d{2}$/) data: string;
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/) horario: string;
  @IsOptional() @IsString() observacao?: string;
}
class AnswerDto { @IsIn(['ACEITA', 'RECUSADA']) status: string; }

@Injectable()
export class VisitsService {
  constructor(@InjectRepository(Visit) private visits: Repository<Visit>, @InjectRepository(Room) private rooms: Repository<Room>) {}

  async create(studentId: string, dto: CreateVisitDto) {
    const room = await this.rooms.findOne({ where: { id: dto.roomId }, relations: ['property'] });
    if (!room) throw new NotFoundException();
    return this.visits.save(this.visits.create({ ...dto, studentId, ownerId: room.property.ownerId }));
    // TODO: notificar o proprietário (WebSocket / e-mail)
  }

  async mine(userId: string) {
    const rows = await this.visits.find({
      where: [{ studentId: userId }, { ownerId: userId }],
      relations: ['room', 'room.property', 'room.property.owner', 'student'], order: { createdAt: 'DESC' },
    });
    return rows.map((v) => ({ id: v.id, titulo: `${v.room?.property?.titulo} - ${v.room?.nome}`, estudante: v.student?.nome,
      roomId: v.roomId, proprietario: v.room?.property?.owner?.nome,
      tipo: v.tipo, data: v.data, horario: v.horario, observacao: v.observacao, status: v.status, ownerId: v.ownerId }));
  }

  async answer(id: string, ownerId: string, status: string) {
    const v = await this.visits.findOneBy({ id });
    if (!v) throw new NotFoundException();
    if (v.ownerId !== ownerId) throw new ForbiddenException();
    if (v.status !== 'PENDENTE') throw new BadRequestException('Esta solicitação já foi respondida');
    v.status = status; // RF015: ao aceitar, fica na agenda (TODO: lembretes automáticos via job)
    return this.visits.save(v);
  }
}

@UseGuards(AuthGuard) @Controller('visits')
export class VisitsController {
  constructor(private svc: VisitsService) {}
  @Roles('ESTUDANTE') @Post() create(@CurrentUser() u, @Body() dto: CreateVisitDto) { return this.svc.create(u.sub, dto); }
  @Get('mine') mine(@CurrentUser() u) { return this.svc.mine(u.sub); }
  @Roles('PROPRIETARIO') @Patch(':id') answer(@CurrentUser() u, @Param('id') id: string, @Body() b: AnswerDto) { return this.svc.answer(id, u.sub, b.status); }
}

@Module({ imports: [TypeOrmModule.forFeature([Visit, Room])], controllers: [VisitsController], providers: [VisitsService] })
export class VisitsModule {}
