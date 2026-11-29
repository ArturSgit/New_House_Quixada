import { BadRequestException, Body, Controller, Get, Injectable, Module, NotFoundException, Param, Patch, Post,
  Query, UseGuards } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { Report, Room, User } from '../entities';
import { AuthGuard, CurrentUser, Roles } from '../common/auth';

class ReasonDto { @IsOptional() @IsString() motivo?: string; }
class ReportDto { @IsString() roomId: string; @IsString() motivo: string; @IsOptional() @IsString() detalhes?: string; }
class ResolveDto { @IsIn(['MANTER', 'AJUSTE', 'EXCLUIR', 'BANIR']) acao: string; }

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(Room) private rooms: Repository<Room>,
    @InjectRepository(Report) private reports: Repository<Report>,
  ) {}

  async kpis() {
    return {
      cadastrosPendentes: await this.users.count({ where: { statusVerificacao: 'EM_ANALISE' } }),
      anunciosRevisao: await this.rooms.count({ where: { status: 'EM_ANALISE' } }),
      denunciasAbertas: await this.reports.count({ where: { status: 'ABERTA' } }),
    };
  }

  // RF022
  async pendingUsers() {
    const users = await this.users.find({ where: { statusVerificacao: 'EM_ANALISE', banido: false },
      select: ['id', 'nome', 'email', 'role', 'universidade', 'matricula', 'documentoArquivo', 'createdAt'] });
    return users.map(({ documentoArquivo, ...user }) => ({ ...user, documentoEnviado: Boolean(documentoArquivo) }));
  }
  async verify(id: string) {
    const user = await this.users.findOneBy({ id });
    if (!user) throw new NotFoundException();
    if (!user.documentoArquivo) throw new BadRequestException('O usuário ainda não enviou o documento de validação');
    await this.users.update(id, { statusVerificacao: 'VERIFICADO', motivoRecusa: null });
    return { ok: true };
  }
  async reject(id: string, motivo?: string) {
    // TODO: enviar e-mail com motivo e link de reenvio
    await this.users.update(id, { statusVerificacao: 'PENDENTE_CORRECAO', motivoRecusa: motivo ?? 'Documento inválido' });
    return { ok: true };
  }

  // RF023
  async pendingRooms() {
    const rows = await this.rooms.find({ where: { status: 'EM_ANALISE' }, relations: ['property', 'property.owner'] });
    return rows.map((r) => ({ id: r.id, titulo: `${r.property.titulo} - ${r.nome}`, proprietario: r.property.owner.nome,
      tipoImovel: r.property.tipoImovel, descricao: r.property.descricao, endereco: r.property.endereco, numero: r.property.numero, cep: r.property.cep,
      especificacoes: r.property.especificacoes, bairro: r.property.bairro, contas: r.property.contasInclusas,
      regras: r.property.regras, valorMensal: r.valorMensal, fotos: r.property.fotos }));
  }
  async approveRoom(id: string) { await this.rooms.update(id, { status: 'ATIVO', motivoRejeicao: null }); return { ok: true }; }
  async rejectRoom(id: string, motivo?: string) { await this.rooms.update(id, { status: 'REJEITADO', motivoRejeicao: motivo ?? 'Ajustes necessários' }); return { ok: true }; }

  // RF021: a denúncia oculta o anúncio preventivamente
  async report(autorId: string, dto: ReportDto) {
    const room = await this.rooms.findOneBy({ id: dto.roomId });
    if (!room) throw new NotFoundException();
    await this.rooms.update(room.id, { status: 'OCULTO' });
    return this.reports.save(this.reports.create({ ...dto, autorId }));
  }

  // RF024
  async openReports() {
    const rows = await this.reports.find({ where: { status: 'ABERTA' }, relations: ['room', 'room.property'], order: { createdAt: 'DESC' } });
    return rows.map((r) => ({ id: r.id, anuncio: `${r.room?.property?.titulo} - ${r.room?.nome}`, motivo: r.motivo, detalhes: r.detalhes, em: r.createdAt }));
  }
  async resolve(id: string, acao: string) {
    const rep = await this.reports.findOne({ where: { id }, relations: ['room', 'room.property'] });
    if (!rep) throw new NotFoundException();
    if (acao === 'MANTER') await this.rooms.update(rep.roomId, { status: 'ATIVO' });
    if (acao === 'AJUSTE') await this.rooms.update(rep.roomId, { status: 'REJEITADO', motivoRejeicao: 'Ajuste solicitado após denúncia' });
    if (acao === 'EXCLUIR') await this.rooms.delete(rep.roomId); // cascade remove a denúncia
    if (acao === 'BANIR') {
      await this.users.update(rep.room.property.ownerId, { banido: true });
      await this.rooms.delete(rep.roomId);
    }
    if (acao === 'MANTER' || acao === 'AJUSTE') await this.reports.update(id, { status: 'RESOLVIDA', acao });
    // TODO: notificar o proprietário da penalidade
    return { ok: true };
  }
}

@UseGuards(AuthGuard) @Controller()
export class AdminController {
  constructor(private svc: AdminService) {}
  @Post('reports') report(@CurrentUser() u, @Body() b: ReportDto) { return this.svc.report(u.sub, b); }

  @Roles('ADMIN') @Get('admin/kpis') kpis() { return this.svc.kpis(); }
  @Roles('ADMIN') @Get('admin/users') users() { return this.svc.pendingUsers(); }
  @Roles('ADMIN') @Patch('admin/users/:id/verificar') verify(@Param('id') id: string) { return this.svc.verify(id); }
  @Roles('ADMIN') @Patch('admin/users/:id/recusar') reject(@Param('id') id: string, @Body() b: ReasonDto) { return this.svc.reject(id, b.motivo); }
  @Roles('ADMIN') @Get('admin/rooms') rooms() { return this.svc.pendingRooms(); }
  @Roles('ADMIN') @Patch('admin/rooms/:id/aprovar') approve(@Param('id') id: string) { return this.svc.approveRoom(id); }
  @Roles('ADMIN') @Patch('admin/rooms/:id/rejeitar') rejectRoom(@Param('id') id: string, @Body() b: ReasonDto) { return this.svc.rejectRoom(id, b.motivo); }
  @Roles('ADMIN') @Get('admin/reports') reports() { return this.svc.openReports(); }
  @Roles('ADMIN') @Patch('admin/reports/:id') resolve(@Param('id') id: string, @Body() b: ResolveDto) { return this.svc.resolve(id, b.acao); }
}

@Module({ imports: [TypeOrmModule.forFeature([User, Room, Report])], controllers: [AdminController], providers: [AdminService] })
export class AdminModule {}
