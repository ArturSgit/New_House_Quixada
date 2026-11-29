import { Controller, Delete, Get, Injectable, Module, Param, Post, UseGuards } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Favorite, Review, Room } from '../entities';
import { AuthGuard, CurrentUser, Roles } from '../common/auth';

@Injectable()
export class FavoritesService {
  constructor(
    @InjectRepository(Favorite) private favs: Repository<Favorite>,
    @InjectRepository(Review) private reviews: Repository<Review>,
  ) {}
  async list(userId: string) {
    const rows = await this.favs.find({ where: { userId }, relations: ['room', 'room.property', 'room.property.owner'] });
    const rooms = rows.filter((f) => f.room).map((f) => f.room);
    const ratings = new Map<string, { media: number | null; total: number }>();
    if (rooms.length) {
      const rawStats = await this.reviews.createQueryBuilder('rev')
        .select('rev.roomId', 'roomId')
        .addSelect('AVG(rev.nota)', 'media')
        .addSelect('COUNT(rev.id)', 'total')
        .where('rev.roomId IN (:...roomIds) AND rev.alvo = :alvo', { roomIds: rooms.map((r) => r.id), alvo: 'IMOVEL' })
        .groupBy('rev.roomId')
        .getRawMany();
      for (const row of rawStats) {
        ratings.set(row.roomId, { media: row.media != null ? Number(row.media) : null, total: Number(row.total ?? 0) });
      }
    }
    return rooms.map((r) => {
      const p = r.property;
      const rating = ratings.get(r.id);
      return { id: r.id, titulo: p.titulo, nome: r.nome, tipoImovel: p.tipoImovel, tipoVaga: r.tipoVaga, valorMensal: r.valorMensal, status: r.status,
        bairro: p.bairro, contasInclusas: p.contasInclusas ?? [], tags: p.tags ?? [], foto: p.fotos?.capa?.[0] ?? p.fotos?.quarto?.[0] ?? null,
        verificado: p.owner?.statusVerificacao === 'VERIFICADO',
        avaliacaoMedia: rating?.media ?? null,
        totalAvaliacoes: rating?.total ?? 0 };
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

@Module({ imports: [TypeOrmModule.forFeature([Favorite, Room, Review])], controllers: [FavoritesController], providers: [FavoritesService] })
export class FavoritesModule {}
