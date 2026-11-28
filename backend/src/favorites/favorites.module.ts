import { Controller, Delete, Get, Injectable, Module, Param, Post, UseGuards } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Favorite, Room } from '../entities';
import { AuthGuard, CurrentUser, Roles } from '../common/auth';

@Injectable()
export class FavoritesService {
  constructor(@InjectRepository(Favorite) private favs: Repository<Favorite>) {}
  async list(userId: string) {
    const rows = await this.favs.find({ where: { userId }, relations: ['room', 'room.property', 'room.property.owner'] });
    return rows.filter((f) => f.room).map((f) => {
      const r = f.room, p = r.property;
      return { id: r.id, titulo: p.titulo, nome: r.nome, tipoVaga: r.tipoVaga, valorMensal: r.valorMensal, status: r.status,
        bairro: p.bairro, contasInclusas: p.contasInclusas ?? [], tags: p.tags ?? [], foto: p.fotos?.capa?.[0] ?? p.fotos?.quarto?.[0] ?? null,
        verificado: p.owner?.statusVerificacao === 'VERIFICADO' };
    });
  }
  async add(userId: string, roomId: string) {
    if (!(await this.favs.findOneBy({ userId, roomId }))) await this.favs.save(this.favs.create({ userId, roomId }));
    return { ok: true };
  }
  async remove(userId: string, roomId: string) { await this.favs.delete({ userId, roomId }); return { ok: true }; }
}

@UseGuards(AuthGuard) @Roles('ESTUDANTE') @Controller('favorites')
export class FavoritesController {
  constructor(private svc: FavoritesService) {}
  @Get() list(@CurrentUser() u) { return this.svc.list(u.sub); }
  @Get('ids') async ids(@CurrentUser() u) { return (await this.svc.list(u.sub)).map((r) => r.id); }
  @Post(':roomId') add(@CurrentUser() u, @Param('roomId') id: string) { return this.svc.add(u.sub, id); }
  @Delete(':roomId') remove(@CurrentUser() u, @Param('roomId') id: string) { return this.svc.remove(u.sub, id); }
}

@Module({ imports: [TypeOrmModule.forFeature([Favorite, Room])], controllers: [FavoritesController], providers: [FavoritesService] })
export class FavoritesModule {}
