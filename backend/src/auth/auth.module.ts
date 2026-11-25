import { Body, Controller, Get, Patch, Post, UseGuards, Injectable, Module,
  ConflictException, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import { IsArray, IsBoolean, IsEmail, IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import * as argon2 from 'argon2';
import { User } from '../entities';
import { AuthGuard, CurrentUser } from '../common/auth';

class RegisterDto {
  @IsString() @MinLength(2) @MaxLength(100)
  @Matches(/^[\p{L}]+(?:[ '-][\p{L}]+)*$/u, { message: 'O nome pode conter apenas letras, espaços, hífens e apóstrofos' })
  nome: string;
  @IsEmail() email: string;
  // RF003: mínimo 8 caracteres, com letras e números
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).{8,}$/, { message: 'A senha deve ter no mínimo 8 caracteres, com letras e números' })
  senha: string;
  @IsIn(['ESTUDANTE', 'PROPRIETARIO']) role: 'ESTUDANTE' | 'PROPRIETARIO';
  @IsOptional() @Matches(/^\d{11}$/, { message: 'O CPF deve conter 11 dígitos' }) cpf?: string;
  @IsOptional() @Matches(/^\d{10,11}$/, { message: 'O telefone deve conter 10 ou 11 dígitos' }) telefone?: string;
  @IsOptional() @IsString() universidade?: string;
  @IsOptional() @Matches(/^\d{1,6}$/, { message: 'A matrícula deve conter até 6 dígitos' }) matricula?: string;
  @IsOptional() @IsString() semestreIngresso?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) estiloVida?: string[];
  @IsOptional() @IsBoolean() buscaCompartilhado?: boolean;
}
class LoginDto { @IsEmail() email: string; @IsString() senha: string; }
class ProfileDto {
  @IsOptional() @IsArray() @IsString({ each: true }) estiloVida?: string[];
  @IsOptional() @IsBoolean() buscaCompartilhado?: boolean;
}

const safe = (u: User) => {
  const { senhaHash, documentoArquivo, ...rest } = u;
  return { ...rest, documentoEnviado: Boolean(documentoArquivo) };
};

@Injectable()
export class AuthService {
  constructor(@InjectRepository(User) private users: Repository<User>, private jwt: JwtService) {}

  private token(u: User) { return this.jwt.signAsync({ sub: u.id, role: u.role }); }

  async register(dto: RegisterDto) {
    if (await this.users.findOne({ where: { email: dto.email.toLowerCase() } }))
      throw new ConflictException('E-mail já cadastrado');
    const { senha, ...rest } = dto;
    const user = await this.users.save(this.users.create({
      ...rest,
      nome: dto.nome.trim(),
      email: dto.email.toLowerCase(),
      estiloVida: dto.estiloVida ?? [],
      senhaHash: await argon2.hash(senha, { type: argon2.argon2id }), // RNF001
      statusVerificacao: 'EM_ANALISE',
    }));
    // TODO RF001: enviar e-mail de confirmação de recebimento (SMTP/SendGrid).
    return { token: await this.token(user), user: safe(user) };
  }

  async login(dto: LoginDto) {
    const user = await this.users.findOne({ where: { email: dto.email.toLowerCase() } });
    // Mensagem genérica, sem revelar qual campo está incorreto (RF003)
    const fail = new UnauthorizedException('E-mail ou senha inválidos');
    if (!user || !(await argon2.verify(user.senhaHash, dto.senha))) throw fail;
    if (user.banido) throw new ForbiddenException('Conta suspensa');
    return { token: await this.token(user), user: safe(user) };
  }

  async me(id: string) {
    const user = await this.users.findOneByOrFail({ id });
    return { ...safe(user), token: await this.token(user) };
  }

  async updateProfile(id: string, dto: ProfileDto) {
    await this.users.update(id, dto); // RF005
    return safe(await this.users.findOneByOrFail({ id }));
  }
}

@Controller('auth')
export class AuthController {
  constructor(private svc: AuthService) {}
  @Post('register') register(@Body() dto: RegisterDto) { return this.svc.register(dto); }
  @Post('login') login(@Body() dto: LoginDto) { return this.svc.login(dto); }
  // TODO RF004: POST /auth/google (OAuth2) — validar id_token do Google e emitir o JWT do sistema.
  @UseGuards(AuthGuard) @Get('me') me(@CurrentUser() u) { return this.svc.me(u.sub); }
  @UseGuards(AuthGuard) @Patch('me') update(@CurrentUser() u, @Body() dto: ProfileDto) { return this.svc.updateProfile(u.sub, dto); }
}

@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    JwtModule.register({ global: true, secret: process.env.JWT_SECRET, signOptions: { expiresIn: '7d' } }),
  ],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
