import { Body, Controller, ForbiddenException, Get, Injectable, Module, NotFoundException,
  Param, Post, UseGuards } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { ConnectedSocket, MessageBody, OnGatewayConnection, SubscribeMessage,
  WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';
import { In, Repository } from 'typeorm';
import { IsString } from 'class-validator';
import { Conversation, Message, Room, Visit } from '../entities';
import { AuthGuard, CurrentUser, Roles } from '../common/auth';
import { getFrontendOriginPolicy } from '../common/frontend-origins';

class StartDto { @IsString() roomId: string; }

@Injectable()
export class MessagesService {
  constructor(
    @InjectRepository(Conversation) private convs: Repository<Conversation>,
    @InjectRepository(Message) private msgs: Repository<Message>,
    @InjectRepository(Room) private rooms: Repository<Room>,
    @InjectRepository(Visit) private visits: Repository<Visit>,
  ) {}

  // RF014: "Conversar com Proprietário"
  async start(studentId: string, roomId: string) {
    const room = await this.rooms.findOne({ where: { id: roomId }, relations: ['property'] });
    if (!room) throw new NotFoundException();
    const found = await this.convs.findOneBy({ studentId, roomId });
    return found ?? this.convs.save(this.convs.create({ studentId, roomId, ownerId: room.property.ownerId }));
  }

  async list(userId: string) {
    const rows = await this.convs.find({
      where: [{ studentId: userId }, { ownerId: userId }],
      relations: ['student', 'owner', 'room', 'room.property'],
    });
    const out = [];
    for (const c of rows) {
      const last = await this.msgs.findOne({ where: { conversationId: c.id }, order: { createdAt: 'DESC' } });
      const naoLidas = await this.msgs.createQueryBuilder('m')
        .where('m.conversationId = :id AND m.senderId <> :u AND m.lido = false', { id: c.id, u: userId }).getCount();
      const agendamento = await this.visits.findOne({
        where: { roomId: c.roomId, studentId: c.studentId, status: In(['PENDENTE', 'ACEITA']) },
        order: { createdAt: 'DESC' },
      });
      out.push({
        id: c.id, roomId: c.roomId, imovel: `${c.room.property.titulo} - ${c.room.nome}`, valor: c.room.valorMensal,
        // Contato pessoal não é exposto: só o nome do outro participante
        outro: userId === c.studentId ? c.owner.nome : c.student.nome,
        outroFotoPerfil: userId === c.studentId ? c.owner.fotoPerfil : c.student.fotoPerfil,
        agendamento: agendamento ? { data: agendamento.data, horario: agendamento.horario, status: agendamento.status } : null,
        ultima: last?.texto ?? '', em: last?.createdAt ?? c.createdAt, naoLidas,
      });
    }
    return out.sort((a, b) => +new Date(b.em) - +new Date(a.em));
  }

  unreadCount(userId: string) {
    return this.msgs.createQueryBuilder('m')
      .innerJoin(Conversation, 'c', 'c.id = m.conversationId')
      .where('m.lido = false AND m.senderId <> :userId', { userId })
      .andWhere('(c.studentId = :userId OR c.ownerId = :userId)', { userId })
      .getCount();
  }

  private async assertMember(userId: string, id: string) {
    const c = await this.convs.findOneBy({ id });
    if (!c) throw new NotFoundException();
    if (![c.studentId, c.ownerId].includes(userId)) throw new ForbiddenException();
    return c;
  }

  async history(userId: string, id: string) {
    await this.assertMember(userId, id);
    await this.msgs.createQueryBuilder().update(Message).set({ lido: true })
      .where('conversationId = :id AND senderId <> :u', { id, u: userId }).execute();
    return this.msgs.find({ where: { conversationId: id }, order: { createdAt: 'ASC' } });
  }

  async send(userId: string, conversationId: string, texto: string) {
    const conv = await this.assertMember(userId, conversationId);
    const msg = await this.msgs.save(this.msgs.create({ conversationId, senderId: userId, texto: texto.slice(0, 2000) }));
    return { msg, conv };
  }
}

@WebSocketGateway({ cors: { origin: getFrontendOriginPolicy() } })
export class ChatGateway implements OnGatewayConnection {
  @WebSocketServer() server: Server;
  constructor(private jwt: JwtService, private svc: MessagesService) {}

  async handleConnection(client: Socket) {
    try {
      const p = await this.jwt.verifyAsync(client.handshake.auth?.token);
      client.data.userId = p.sub;
      client.join(`user:${p.sub}`);
    } catch { client.disconnect(); }
  }

  @SubscribeMessage('message:send')
  async onSend(@ConnectedSocket() c: Socket, @MessageBody() b: { conversationId: string; texto: string }) {
    if (!b?.texto?.trim()) return;
    const { msg, conv } = await this.svc.send(c.data.userId, b.conversationId, b.texto.trim());
    this.server.to(`user:${conv.studentId}`).to(`user:${conv.ownerId}`).emit('message:new', msg);
  }
}

@UseGuards(AuthGuard) @Controller('conversations')
export class MessagesController {
  constructor(private svc: MessagesService) {}
  @Roles('ESTUDANTE') @Post() start(@CurrentUser() u, @Body() b: StartDto) { return this.svc.start(u.sub, b.roomId); }
  @Get() list(@CurrentUser() u) { return this.svc.list(u.sub); }
  @Get('unread-count') async unreadCount(@CurrentUser() u) { return { count: await this.svc.unreadCount(u.sub) }; }
  @Get(':id/messages') history(@CurrentUser() u, @Param('id') id: string) { return this.svc.history(u.sub, id); }
}

@Module({
  imports: [TypeOrmModule.forFeature([Conversation, Message, Room, Visit])],
  controllers: [MessagesController],
  providers: [MessagesService, ChatGateway],
})
export class MessagesModule {}
