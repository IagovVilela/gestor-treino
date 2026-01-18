import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async register(registerDto: RegisterDto) {
    // Normalizar email para lowercase para evitar duplicatas
    const normalizedEmail = registerDto.email.toLowerCase().trim();
    
    console.log(`[AUTH] Tentando registrar: ${normalizedEmail}`);
    
    const existingUser = await this.usersService.findByEmail(normalizedEmail);
    if (existingUser) {
      console.log(`[AUTH] Email já existe no banco: ${existingUser.email} (ID: ${existingUser.id})`);
      throw new ConflictException({
        message: 'Este email já está cadastrado',
        error: 'Email already registered',
        statusCode: 409,
      });
    }
    
    console.log(`[AUTH] Email não encontrado, criando novo usuário...`);

    const hashedPassword = await bcrypt.hash(registerDto.password, 10);
    
    try {
      const user = await this.usersService.create({
        ...registerDto,
        email: normalizedEmail,
        password: hashedPassword,
      });

      const tokens = await this.generateTokens(user.id, user.email, user.role);

      return {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        },
        ...tokens,
      };
    } catch (error: any) {
      // Se for erro de constraint única do Prisma (P2002)
      if (error.code === 'P2002' && error.meta?.target?.includes('email')) {
        throw new ConflictException({
          message: 'Este email já está cadastrado',
          error: 'Email already registered',
          statusCode: 409,
        });
      }
      // Re-lançar outros erros
      throw error;
    }
  }

  async login(loginDto: LoginDto) {
    // Normalizar email para lowercase
    const normalizedEmail = loginDto.email.toLowerCase().trim();
    const user = await this.usersService.findByEmail(normalizedEmail);
    if (!user) {
      throw new UnauthorizedException({
        message: 'Email ou senha incorretos',
        error: 'Invalid credentials',
        statusCode: 401,
      });
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.password,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException({
        message: 'Email ou senha incorretos',
        error: 'Invalid credentials',
        statusCode: 401,
      });
    }

    const tokens = await this.generateTokens(user.id, user.email, user.role);

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      ...tokens,
    };
  }

  async refreshToken(refreshToken: string) {
    try {
      const payload = await this.jwtService.verifyAsync(refreshToken, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      });

      const user = await this.usersService.findById(payload.sub);
      if (!user) {
        throw new UnauthorizedException();
      }

      const tokens = await this.generateTokens(user.id, user.email, user.role);

      return tokens;
    } catch (error) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async getUserCount() {
    return this.usersService.findAll().then(users => users.length);
  }

  private async generateTokens(userId: string, email: string, role: string) {
    const payload = { sub: userId, email, role };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>('JWT_SECRET'),
        expiresIn: this.configService.get<string>('JWT_EXPIRES_IN') || '15m',
      }),
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
        expiresIn:
          this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') || '7d',
      }),
    ]);

    return {
      accessToken,
      refreshToken,
    };
  }
}

