import {
  Controller,
  Get,
  Put,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import { StudentsService } from './students.service';
import { UpdateStudentProfileDto } from './dto/update-student-profile.dto';
import { CreateStudentInjuryDto } from './dto/create-student-injury.dto';
import { UpdateStudentInjuryDto } from './dto/update-student-injury.dto';
import { CreateStudentByPersonalDto } from '../users/dto/create-student-by-personal.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UsersService } from '../users/users.service';
import { PrismaService } from '../prisma/prisma.service';
import { StudentsRepository } from './students.repository';

@ApiTags('students')
@ApiBearerAuth('JWT-auth')
@Controller('students')
@UseGuards(JwtAuthGuard)
export class StudentsController {
  constructor(
    private readonly studentsService: StudentsService,
    private readonly usersService: UsersService,
    private readonly prisma: PrismaService,
    private readonly studentsRepository: StudentsRepository,
  ) {}

  @Get()
  @UseGuards(RolesGuard)
  @Roles('PERSONAL', 'ADMIN')
  @ApiOperation({ summary: 'Listar alunos (PERSONAL/ADMIN)' })
  @ApiResponse({ status: 200, description: 'Lista de alunos' })
  async findAll(@CurrentUser() user: any) {
    if (user.role === 'ADMIN') {
      // Admin vê todos os alunos
      return this.studentsService.findAll();
    } else {
      // Personal vê apenas seus alunos
      return this.studentsService.findByPersonalTrainer(user.id);
    }
  }

  @Get('profile')
  @ApiOperation({ summary: 'Obter perfil do aluno logado' })
  @ApiResponse({ status: 200, description: 'Perfil do aluno' })
  async getMyProfile(@CurrentUser() user: any) {
    const profile = await this.studentsService.getProfileByUserId(user.id);
    // Se não existe perfil, criar automaticamente
    if (!profile) {
      // O service já cria automaticamente se não existir
      return this.studentsService.getProfileByUserId(user.id);
    }
    return profile;
  }

  @Get(':id/profile')
  @ApiOperation({ summary: 'Obter perfil de um aluno por ID ou userId' })
  @ApiResponse({ status: 200, description: 'Perfil do aluno' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  @ApiResponse({ status: 404, description: 'Aluno não encontrado' })
  async getProfile(
    @Param('id') id: string,
    @CurrentUser() user: any,
  ) {
    console.log(`[StudentsController] Buscando perfil com id: ${id}`);
    
    // O id pode ser o ID do Student ou o userId
    // Primeiro tentar buscar pelo ID do Student
    let student = await this.studentsRepository.findById(id);
    console.log(`[StudentsController] Busca por ID do Student: ${student ? 'encontrado' : 'não encontrado'}`);
    
    // Se não encontrar, tentar buscar pelo userId
    if (!student) {
      student = await this.studentsRepository.findByUserId(id);
      console.log(`[StudentsController] Busca por userId: ${student ? 'encontrado' : 'não encontrado'}`);
    }
    
    // Se ainda não encontrar, retornar erro
    if (!student) {
      console.log(`[StudentsController] Aluno não encontrado com id: ${id}`);
      throw new NotFoundException('Aluno não encontrado');
    }
    
    console.log(`[StudentsController] Aluno encontrado, ID do Student: ${student.id}`);
    
    // Usar o ID do Student para buscar o perfil completo
    return this.studentsService.getProfile(student.id, user.id, user.role);
  }

  @Put(':id/profile')
  @ApiOperation({ summary: 'Atualizar perfil de um aluno' })
  @ApiResponse({ status: 200, description: 'Perfil atualizado' })
  async updateProfile(
    @Param('id') id: string,
    @Body() updateDto: UpdateStudentProfileDto,
    @CurrentUser() user: any,
  ) {
    return this.studentsService.updateProfile(id, updateDto, user.id, user.role);
  }

  @Put(':id/objective')
  @ApiOperation({ summary: 'Atualizar objetivo do aluno' })
  @ApiResponse({ status: 200, description: 'Objetivo atualizado' })
  async updateObjective(
    @Param('id') id: string,
    @Body('objective') objective: string,
    @CurrentUser() user: any,
  ) {
    return this.studentsService.updateObjective(id, objective, user.id, user.role);
  }

  @Put(':id/dietary-restrictions')
  @ApiOperation({ summary: 'Atualizar restrições alimentares do aluno' })
  @ApiResponse({ status: 200, description: 'Restrições atualizadas' })
  async updateDietaryRestrictions(
    @Param('id') id: string,
    @Body('restrictions') restrictions: string[],
    @CurrentUser() user: any,
  ) {
    return this.studentsService.updateDietaryRestrictions(
      id,
      restrictions,
      user.id,
      user.role,
    );
  }

  @Put(':id/preferences')
  @ApiOperation({ summary: 'Atualizar preferências alimentares do aluno' })
  @ApiResponse({ status: 200, description: 'Preferências atualizadas' })
  async updatePreferences(
    @Param('id') id: string,
    @Body('preferences') preferences: string[],
    @CurrentUser() user: any,
  ) {
    return this.studentsService.updatePreferences(
      id,
      preferences,
      user.id,
      user.role,
    );
  }

  // Student Injuries
  @Get(':id/injuries')
  @ApiOperation({ summary: 'Listar lesões do aluno' })
  @ApiResponse({ status: 200, description: 'Lista de lesões' })
  async getInjuries(
    @Param('id') id: string,
    @CurrentUser() user: any,
  ) {
    return this.studentsService.getInjuries(id, user.id, user.role);
  }

  @Post(':id/injuries')
  @ApiOperation({ summary: 'Criar nova lesão para o aluno' })
  @ApiResponse({ status: 201, description: 'Lesão criada' })
  async createInjury(
    @Param('id') id: string,
    @Body() createDto: CreateStudentInjuryDto,
    @CurrentUser() user: any,
  ) {
    return this.studentsService.createInjury(id, createDto, user.id, user.role);
  }

  @Put('injuries/:injuryId')
  @ApiOperation({ summary: 'Atualizar lesão do aluno' })
  @ApiResponse({ status: 200, description: 'Lesão atualizada' })
  async updateInjury(
    @Param('injuryId') injuryId: string,
    @Body() updateDto: UpdateStudentInjuryDto,
    @CurrentUser() user: any,
  ) {
    return this.studentsService.updateInjury(
      injuryId,
      updateDto,
      user.id,
      user.role,
    );
  }

  @Delete('injuries/:injuryId')
  @ApiOperation({ summary: 'Deletar lesão do aluno' })
  @ApiResponse({ status: 200, description: 'Lesão deletada' })
  async deleteInjury(
    @Param('injuryId') injuryId: string,
    @CurrentUser() user: any,
  ) {
    return this.studentsService.deleteInjury(injuryId, user.id, user.role);
  }

  // PERSONAL: Criar novo aluno
  @Post()
  @Roles('PERSONAL', 'ADMIN')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Criar novo aluno (PERSONAL ou ADMIN)' })
  @ApiResponse({ status: 201, description: 'Aluno criado com sucesso' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  @ApiResponse({ status: 409, description: 'Email já cadastrado' })
  async createStudent(
    @Body() createStudentDto: CreateStudentByPersonalDto,
    @CurrentUser() currentUser: any,
  ) {
    // Se for ADMIN, não precisa vincular a personal trainer
    if (currentUser.role === 'ADMIN') {
      return this.usersService.createByAdmin({
        ...createStudentDto,
        role: 'ALUNO',
      });
    }

    // Se for PERSONAL, buscar o ID do personal trainer
    const personalTrainer = await this.prisma.personalTrainer.findUnique({
      where: { userId: currentUser.id },
    });

    if (!personalTrainer) {
      throw new Error('Personal trainer não encontrado');
    }

    return this.usersService.createStudentByPersonal(
      createStudentDto,
      personalTrainer.id,
    );
  }
}

