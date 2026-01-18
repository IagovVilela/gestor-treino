import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../../users/users.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private usersService: UsersService,
  ) {
    const secret = configService.get<string>('JWT_SECRET');
    if (!secret) {
      throw new Error(
        'JWT_SECRET não configurado. Verifique o arquivo .env no backend.',
      );
    }
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  async validate(payload: any) {
    const user = await this.usersService.findById(payload.sub);
    if (!user) {
      throw new UnauthorizedException();
    }
    
    // Sincronizar role baseado nos perfis existentes (corrigir inconsistências)
    // Se tem PersonalTrainer mas role não é PERSONAL, atualizar role
    if (user.personalTrainer && user.role !== 'PERSONAL') {
      console.log(`[JwtStrategy] Corrigindo role: usuário ${user.id} tem PersonalTrainer mas role é ${user.role}. Atualizando para PERSONAL.`);
      await this.usersService.update(user.id, { role: 'PERSONAL' });
      user.role = 'PERSONAL';
    }
    // Se tem Student mas role não é ALUNO (e não é PERSONAL), atualizar role
    else if (user.student && user.role !== 'ALUNO' && user.role !== 'PERSONAL') {
      console.log(`[JwtStrategy] Corrigindo role: usuário ${user.id} tem Student mas role é ${user.role}. Atualizando para ALUNO.`);
      await this.usersService.update(user.id, { role: 'ALUNO' });
      user.role = 'ALUNO';
    }
    
    // Debug: verificar se o user tem role
    if (process.env.NODE_ENV === 'development') {
      console.log('[JwtStrategy] User validated:', {
        id: user.id,
        email: user.email,
        role: user.role,
        hasRole: !!user.role,
        hasPersonalTrainer: !!user.personalTrainer,
        hasStudent: !!user.student,
      });
    }
    
    return user;
  }
}

