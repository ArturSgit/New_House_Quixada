import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import * as E from './entities';
import { AuthModule } from './auth/auth.module';
import { UploadsModule } from './uploads/uploads.module';
import { PropertiesModule } from './properties/properties.module';
import { FavoritesModule } from './favorites/favorites.module';
import { VisitsModule } from './visits/visits.module';
import { MessagesModule } from './messages/messages.module';
import { StaysModule } from './stays/stays.module';
import { AdminModule } from './admin/admin.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT ?? 5432),
      username: process.env.DB_USER,
      password: process.env.DB_PASS,
      database: process.env.DB_NAME,
      entities: Object.values(E).filter((v) => typeof v === 'function'),
      // Em produção trocar por migrations.
      synchronize: process.env.NODE_ENV !== 'production',
    }),
    AuthModule, UploadsModule, PropertiesModule, FavoritesModule,
    VisitsModule, MessagesModule, StaysModule, AdminModule,
  ],
})
export class AppModule {}
