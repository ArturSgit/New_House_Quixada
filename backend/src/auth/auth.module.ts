import { Body, Controller, Get, Patch, Post, UseGuards, Injectable, Module,
  ConflictException, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import { IsArray, IsBoolean, IsEmail, IsIn, IsOptional, IsString, Matches } from 'class-validator';
import * as argon2 from 'argon2';
import { User } from '../entities';
import { AuthGuard, CurrentUser } from '../common/auth';

class RegisterDto {
  @IsString() nome: string;
  @IsEmail() email: string;
  // RF003: mínimo 8 caracteres, com letras e números
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).{8,}$/, { message: 'A senha deve ter no mínimo 8 caracteres, com letras e números' })
  senha: string;
  @IsIn(['ESTUDANTE', 'PROPRIETARIO']) role: 'ESTUDANTE' | 'PROPRIETARIO';
  @IsOptional() @IsString() cpf?: string;
  @IsOptional() @IsString() telefone?: string;
  @IsOptional() @IsString() universidade?: string;
  @IsOptional() @IsString() matricula?: string;
  @IsOptional() @IsString() semestreIngresso?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) estiloVida?: string[];
  @IsOptional() @IsBoolean() buscaCompartilhado?: boolean;
}
class LoginDto { @IsEmail() email: string; @IsString() senha: string; }
class ProfileDto {
  @IsOptional() @IsArray() @IsString({ each: true }) estiloVida?: string[];
  @IsOptional() @IsBoolean() buscaCompartilhado?: boolean;
}

const safe = (u: User) => { const { senhaHash, documentoArquivo, ...rest } = u; return rest; };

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

  async me(id: string) { return safe(await this.users.findOneByOrFail({ id })); }

  async updateProfile(id: string, dto: ProfileDto) {
    await this.users.update(id, dto); // RF005
    return this.me(id);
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
