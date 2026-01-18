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
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import { WorkoutsService } from './workouts.service';
import { CreateWorkoutDto } from './dto/create-workout.dto';
import { UpdateWorkoutDto } from './dto/update-workout.dto';
import { WorkoutExecutionDto } from './dto/workout-execution.dto';
import { WorkoutFeedbackDto } from './dto/workout-feedback.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('workouts')
@Controller('workouts')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class WorkoutsController {
  constructor(
    private readonly workoutsService: WorkoutsService,
    private readonly prisma: PrismaService,
  ) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles('PERSONAL', 'ADMIN')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Criar treino (PERSONAL/ADMIN)' })
  @ApiResponse({ status: 201, description: 'Treino criado com sucesso' })
  async create(
    @Body() createWorkoutDto: CreateWorkoutDto,
    @CurrentUser() user: any,
  ) {
    return this.workoutsService.create(createWorkoutDto, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Listar treinos' })
  @ApiResponse({ status: 200, description: 'Lista de treinos' })
  async findAll(
    @Query('studentId') studentId?: string,
    @Query('isActive') isActive?: string,
    @CurrentUser() user?: any,
  ) {
    const filters: any = {};

    // Aluno só vê seus próprios treinos
    if (user?.role === 'ALUNO') {
      // Buscar o Student pelo userId
      const student = await this.prisma.student.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });
      
      if (student) {
        filters.studentId = student.id;
      } else {
        // Se não encontrar o Student, retornar array vazio
        return [];
      }
    }

    // Personal vê treinos de seus alunos
    if (user?.role === 'PERSONAL') {
      // Buscar o PersonalTrainer pelo userId
      const personalTrainer = await this.prisma.personalTrainer.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });
      
      if (personalTrainer) {
        filters.personalTrainerId = personalTrainer.id;
      } else {
        // Se não encontrar o PersonalTrainer, retornar array vazio
        return [];
      }
    }

    if (studentId) {
      filters.studentId = studentId;
    }

    if (isActive !== undefined) {
      filters.isActive = isActive === 'true';
    }

    return this.workoutsService.findAll(filters);
  }

  @Get('weekly')
  @ApiOperation({ summary: 'Obter treinos semanais do aluno' })
  @ApiResponse({ status: 200, description: 'Treinos organizados por dia da semana' })
  async getWeeklyWorkouts(@CurrentUser() user: any) {
    return this.workoutsService.getWeeklyWorkouts(user.id);
  }

  @Get(':id/day/:dayOfWeek/last-executions')
  @UseGuards(RolesGuard)
  @Roles('ALUNO')
  @ApiOperation({ summary: 'Obter últimas execuções de cada exercício do dia (ALUNO)' })
  @ApiResponse({ status: 200, description: 'Últimas execuções por exercício' })
  async getLastExecutionsForDay(
    @Param('id') id: string,
    @Param('dayOfWeek') dayOfWeek: string,
    @CurrentUser() user: any,
  ) {
    return this.workoutsService.getLastExecutionsForDay(id, dayOfWeek, user.id);
  }

  @Get(':id/day/:dayOfWeek')
  @ApiOperation({ summary: 'Obter treino de um dia específico' })
  @ApiResponse({ status: 200, description: 'Treino do dia' })
  async findWorkoutDay(
    @Param('id') id: string,
    @Param('dayOfWeek') dayOfWeek: string,
    @CurrentUser() user: any,
  ) {
    return this.workoutsService.findWorkoutDay(id, dayOfWeek, user.id, user.role);
  }

  @Get(':id/history/changes')
  @UseGuards(RolesGuard)
  @Roles('PERSONAL', 'ADMIN', 'ALUNO')
  @ApiOperation({ summary: 'Obter histórico de alterações do treino' })
  @ApiResponse({ status: 200, description: 'Histórico de alterações' })
  async getChangeHistory(
    @Param('id') id: string,
    @CurrentUser() user: any,
  ) {
    return this.workoutsService.getChangeHistory(id, user.id, user.role);
  }

  @Get(':id/history')
  @UseGuards(RolesGuard)
  @Roles('ALUNO')
  @ApiOperation({ summary: 'Obter histórico de execuções (ALUNO)' })
  @ApiResponse({ status: 200, description: 'Histórico de execuções' })
  async getExecutionHistory(
    @Param('id') id: string,
    @CurrentUser() user: any,
  ) {
    return this.workoutsService.getExecutionHistory(id, user.id);
  }

  @Post(':id/executions')
  @UseGuards(RolesGuard)
  @Roles('ALUNO')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Registrar execução de exercício (ALUNO)' })
  @ApiResponse({ status: 201, description: 'Execução registrada' })
  async recordExecution(
    @Body() executionDto: WorkoutExecutionDto,
    @CurrentUser() user: any,
  ) {
    return this.workoutsService.recordExecution(
      executionDto.workoutExerciseId,
      executionDto,
      user.id,
    );
  }

  @Post(':id/feedback')
  @UseGuards(RolesGuard)
  @Roles('ALUNO')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Enviar feedback pós-treino (ALUNO)' })
  @ApiResponse({ status: 201, description: 'Feedback enviado com sucesso' })
  async submitFeedback(
    @Param('id') id: string,
    @Body() feedbackDto: WorkoutFeedbackDto,
    @CurrentUser() user: any,
  ) {
    return this.workoutsService.submitFeedback(id, feedbackDto, user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter treino por ID' })
  @ApiResponse({ status: 200, description: 'Detalhes do treino' })
  @ApiResponse({ status: 404, description: 'Treino não encontrado' })
  async findOne(
    @Param('id') id: string,
    @CurrentUser() user: any,
  ) {
    return this.workoutsService.findOne(id, user.id, user.role);
  }

  @Put(':id')
  @UseGuards(RolesGuard)
  @Roles('PERSONAL', 'ADMIN')
  @ApiOperation({ summary: 'Atualizar treino (PERSONAL/ADMIN)' })
  @ApiResponse({ status: 200, description: 'Treino atualizado' })
  async update(
    @Param('id') id: string,
    @Body() updateWorkoutDto: UpdateWorkoutDto,
    @CurrentUser() user: any,
  ) {
    return this.workoutsService.update(id, updateWorkoutDto, user.id, user.role);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles('PERSONAL', 'ADMIN')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Deletar treino (PERSONAL/ADMIN)' })
  @ApiResponse({ status: 204, description: 'Treino deletado' })
  async remove(
    @Param('id') id: string,
    @CurrentUser() user: any,
  ) {
    return this.workoutsService.remove(id, user.id, user.role);
  }
}




