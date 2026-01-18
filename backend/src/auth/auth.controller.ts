import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  ForbiddenException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { Public } from '../common/decorators/public.decorator';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // Registro público removido - apenas ADMIN pode criar usuários
  // e PERSONAL pode criar alunos através dos endpoints específicos
  // Este endpoint pode ser usado apenas para criar o primeiro ADMIN via script
  @Public()
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ 
    summary: 'Registrar novo usuário (apenas para setup inicial)',
    description: 'Este endpoint está disponível apenas para criar o primeiro ADMIN. Após isso, use os endpoints específicos: /users (ADMIN) ou /students (PERSONAL)'
  })
  @ApiResponse({ status: 201, description: 'Usuário criado com sucesso' })
  @ApiResponse({ status: 409, description: 'Email já cadastrado' })
  async register(@Body() registerDto: RegisterDto) {
    // Verificar se já existe algum usuário no sistema
    const userCount = await this.authService.getUserCount();
    if (userCount > 0) {
      throw new ForbiddenException({
        message: 'Registro público desabilitado. Use os endpoints específicos para criar usuários.',
        error: 'Public registration disabled',
        statusCode: 403,
      });
    }

    try {
      return await this.authService.register(registerDto);
    } catch (error: any) {
      if (error.status === 409) {
        throw error; // Já está tratado no service
      }
      throw error;
    }
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login de usuário' })
  @ApiResponse({ status: 200, description: 'Login realizado com sucesso' })
  @ApiResponse({ status: 401, description: 'Credenciais inválidas' })
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Renovar access token' })
  @ApiResponse({ status: 200, description: 'Token renovado com sucesso' })
  @ApiResponse({ status: 401, description: 'Refresh token inválido' })
  async refresh(@Body() refreshTokenDto: RefreshTokenDto) {
    return this.authService.refreshToken(refreshTokenDto.refreshToken);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Logout de usuário' })
  @ApiResponse({ status: 200, description: 'Logout realizado com sucesso' })
  async logout() {
    // In a stateless JWT system, logout is handled client-side
    // by removing the token. If you need server-side logout,
    // implement a token blacklist.
    return { message: 'Logout successful' };
  }
}

