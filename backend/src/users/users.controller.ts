import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  ForbiddenException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { CreateUserByAdminDto } from './dto/create-user-by-admin.dto';
import { CreateStudentByPersonalDto } from './dto/create-student-by-personal.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('users')
@ApiBearerAuth('JWT-auth')
@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('profile')
  @ApiOperation({ summary: 'Obter perfil do usuário logado' })
  async getProfile(@CurrentUser() user: any) {
    return this.usersService.findById(user.id);
  }

  @Get('activities')
  @ApiOperation({ summary: 'Obter atividades recentes do usuário' })
  @ApiResponse({ status: 200, description: 'Lista de atividades recentes' })
  async getRecentActivities(
    @CurrentUser() user: any,
    @Query('limit') limit?: string,
  ) {
    console.log('[UsersController] getRecentActivities chamado para userId:', user?.id);
    if (!user || !user.id) {
      throw new ForbiddenException('User not authenticated');
    }
    const limitNum = limit ? parseInt(limit, 10) : 10;
    return this.usersService.getRecentActivities(user.id, limitNum);
  }

  @Get('dashboard/stats')
  @ApiOperation({ summary: 'Obter estatísticas do dashboard do aluno' })
  @ApiResponse({ status: 200, description: 'Estatísticas do dashboard' })
  async getDashboardStats(@CurrentUser() user: any) {
    return this.usersService.getDashboardStats(user.id);
  }

  @Get('dashboard/personal/stats')
  @Roles('PERSONAL', 'ADMIN')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiOperation({ summary: 'Obter estatísticas do dashboard do personal trainer' })
  @ApiResponse({ status: 200, description: 'Estatísticas do dashboard do personal' })
  async getPersonalDashboardStats(@CurrentUser() user: any) {
    return this.usersService.getPersonalDashboardStats(user.id);
  }

  @Put('profile')
  @ApiOperation({ summary: 'Atualizar perfil do usuário logado' })
  async updateProfile(
    @CurrentUser() user: any,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    return this.usersService.update(user.id, updateUserDto);
  }

  // ADMIN: Obter estatísticas do dashboard (deve vir ANTES de @Get(':id'))
  @Get('stats')
  @Roles('ADMIN')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiOperation({ summary: 'Obter estatísticas do dashboard (apenas ADMIN)' })
  @ApiResponse({ status: 200, description: 'Estatísticas do sistema' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  async getStats(@CurrentUser() currentUser: any) {
    return this.usersService.getStats();
  }

  // ADMIN: Listar todos os usuários
  @Get()
  @Roles('ADMIN')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiOperation({ summary: 'Listar todos os usuários (apenas ADMIN)' })
  @ApiResponse({ status: 200, description: 'Lista de usuários' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  async findAll(@CurrentUser() currentUser: any) {
    return this.usersService.findAll();
  }

  // ADMIN: Criar qualquer tipo de usuário
  @Post()
  @Roles('ADMIN')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Criar novo usuário (apenas ADMIN)' })
  @ApiResponse({ status: 201, description: 'Usuário criado com sucesso' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  @ApiResponse({ status: 409, description: 'Email já cadastrado' })
  async createUser(
    @Body() createUserDto: CreateUserByAdminDto,
    @CurrentUser() currentUser: any,
  ) {
    return this.usersService.createByAdmin(createUserDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter usuário por ID' })
  async findOne(@Param('id') id: string) {
    return this.usersService.findById(id);
  }

  // ADMIN: Atualizar usuário
  @Put(':id')
  @Roles('ADMIN')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiOperation({ summary: 'Atualizar usuário (apenas ADMIN)' })
  @ApiResponse({ status: 200, description: 'Usuário atualizado' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  @ApiResponse({ status: 404, description: 'Usuário não encontrado' })
  async updateUser(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
    @CurrentUser() currentUser: any,
  ) {
    return this.usersService.update(id, updateUserDto);
  }

  // ADMIN: Deletar usuário
  @Delete(':id')
  @Roles('ADMIN')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Deletar usuário (apenas ADMIN)' })
  @ApiResponse({ status: 204, description: 'Usuário deletado' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  @ApiResponse({ status: 404, description: 'Usuário não encontrado' })
  async remove(@Param('id') id: string, @CurrentUser() currentUser: any) {
    // Não permitir deletar a si mesmo
    if (id === currentUser.id) {
      throw new ForbiddenException('Você não pode deletar seu próprio usuário');
    }
    return this.usersService.remove(id);
  }
}

