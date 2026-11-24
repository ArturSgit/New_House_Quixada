import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ValidationPipe } from '@nestjs/common';
import { join } from 'path';
import { AppModule } from './app.module';
import { getFrontendOriginPolicy } from './common/frontend-origins';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.enableCors({ origin: getFrontendOriginPolicy() });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.setGlobalPrefix('api');
  // Somente fotos de imóveis são públicas. Documentos ficam em uploads/private (sem rota estática).
  app.useStaticAssets(join(process.cwd(), 'uploads', 'public'), { prefix: '/files' });
  await app.listen(process.env.PORT ?? 3001);
}
bootstrap();
