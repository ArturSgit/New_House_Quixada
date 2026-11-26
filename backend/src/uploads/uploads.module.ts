import {
  BadRequestException, Controller, Get, Injectable, Module, NotFoundException,
  Param, Post, Res, StreamableFile, UploadedFile, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { createReadStream } from 'fs';
import { access, mkdir } from 'fs/promises';
import { extname, join } from 'path';
import { diskStorage } from 'multer';
import { Repository } from 'typeorm';
import type { Response } from 'express';
import { User } from '../entities';
import { AuthGuard, CurrentUser, Roles } from '../common/auth';

const ROOT = join(process.cwd(), 'uploads');
const EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};
const CONTENT_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
};

const uploadOptions = (folder: 'public' | 'private') => ({
  storage: diskStorage({
    destination: (_req, _file, callback) => {
      const directory = join(ROOT, folder);
      mkdir(directory, { recursive: true })
        .then(() => callback(null, directory))
        .catch((error: Error) => callback(error, directory));
    },
    filename: (_req, file, callback) => callback(null, `${randomUUID()}${EXTENSIONS[file.mimetype]}`),
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (!EXTENSIONS[file.mimetype]) {
      callback(new BadRequestException('Envie uma imagem JPG, PNG ou WEBP, ou um documento PDF'), false);
      return;
    }
    callback(null, true);
  },
});

const imageUploadOptions = () => ({
  ...uploadOptions('public'),
  fileFilter: (_req, file, callback) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      callback(new BadRequestException('Envie uma imagem JPG, PNG ou WEBP'), false);
      return;
    }
    callback(null, true);
  },
});

const publicFileUrl = (filename: string) => {
  const apiUrl = (process.env.API_URL ?? 'http://localhost:3001').replace(/\/+$/, '');
  return `${apiUrl}/files/${filename}`;
};

@Injectable()
export class UploadsService {
  constructor(@InjectRepository(User) private users: Repository<User>) {}

  async saveAvatar(userId: string, file: Express.Multer.File) {
    const url = publicFileUrl(file.filename);
    const result = await this.users.update(userId, { fotoPerfil: url });
    if (!result.affected) throw new NotFoundException('Conta não encontrada');
    return { url };
  }

  async saveDocument(userId: string, file: Express.Multer.File) {
    await this.users.update(userId, { documentoArquivo: file.filename });
    return { ok: true };
  }

  async document(userId: string) {
    const user = await this.users.findOne({ where: { id: userId }, select: ['id', 'documentoArquivo'] });
    if (!user?.documentoArquivo) throw new NotFoundException('Documento não encontrado');
    const path = join(ROOT, 'private', user.documentoArquivo);
    try {
      await access(path);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new NotFoundException('Documento não encontrado');
      }
      throw error;
    }
    return { path, extension: extname(path) };
  }
}

@Controller('uploads')
export class UploadsController {
  constructor(private uploads: UploadsService) {}

  @UseGuards(AuthGuard)
  @Post('documento')
  @UseInterceptors(FileInterceptor('file', uploadOptions('private')))
  async saveDocument(@CurrentUser() user: { sub: string }, @UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Selecione um arquivo válido');
    return this.uploads.saveDocument(user.sub, file);
  }

  @UseGuards(AuthGuard)
  @Roles('PROPRIETARIO')
  @Post('foto')
  @UseInterceptors(FileInterceptor('file', imageUploadOptions()))
  savePhoto(@UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Selecione uma imagem válida');
    return { url: publicFileUrl(file.filename) };
  }

  @UseGuards(AuthGuard)
  @Post('avatar')
  @UseInterceptors(FileInterceptor('file', imageUploadOptions()))
  async saveAvatar(@CurrentUser() user: { sub: string }, @UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Selecione uma imagem válida');
    return this.uploads.saveAvatar(user.sub, file);
  }

  @UseGuards(AuthGuard)
  @Roles('ADMIN')
  @Get('documento/:id')
  async getDocument(@Param('id') id: string, @Res({ passthrough: true }) response: Response): Promise<StreamableFile> {
    const document = await this.uploads.document(id);
    response.set({
      'Content-Type': CONTENT_TYPES[document.extension],
      'Content-Disposition': 'inline',
      'Cache-Control': 'private, no-store',
    });
    return new StreamableFile(createReadStream(document.path));
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  controllers: [UploadsController],
  providers: [UploadsService],
})
export class UploadsModule {}
