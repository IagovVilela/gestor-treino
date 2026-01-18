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
  ApiQuery,
} from '@nestjs/swagger';
import { NutritionPlansService } from './nutrition-plans.service';
import { CreateNutritionPlanDto } from './dto/create-nutrition-plan.dto';
import { UpdateNutritionPlanDto } from './dto/update-nutrition-plan.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('nutrition-plans')
@Controller('nutrition-plans')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class NutritionPlansController {
  constructor(private readonly nutritionPlansService: NutritionPlansService) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles('PERSONAL', 'ADMIN')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Criar plano nutricional (PERSONAL/ADMIN)' })
  @ApiResponse({ status: 201, description: 'Plano criado com sucesso' })
  async create(
    @Body() createPlanDto: CreateNutritionPlanDto,
    @CurrentUser() user: any,
  ) {
    return this.nutritionPlansService.create(createPlanDto, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Listar planos nutricionais' })
  @ApiQuery({ name: 'studentId', required: false })
  @ApiQuery({ name: 'isActive', required: false })
  @ApiResponse({ status: 200, description: 'Lista de planos' })
  async findAll(
    @Query('studentId') studentId?: string,
    @Query('isActive') isActive?: string,
    @CurrentUser() user?: any,
  ) {
    const filters: any = {};

    // Aluno só vê seus próprios planos
    if (user?.role === 'ALUNO') {
      filters.studentId = user.id;
    }

    // Personal vê planos de seus alunos
    if (user?.role === 'PERSONAL') {
      filters.personalTrainerId = user.id;
    }

    if (studentId) {
      filters.studentId = studentId;
    }

    if (isActive !== undefined) {
      filters.isActive = isActive === 'true';
    }

    return this.nutritionPlansService.findAll(filters);
  }

  @Get('active/:studentId')
  @ApiOperation({ summary: 'Obter plano ativo de um aluno' })
  @ApiResponse({ status: 200, description: 'Plano ativo' })
  async findActive(
    @Param('studentId') studentId: string,
    @CurrentUser() user: any,
  ) {
    return this.nutritionPlansService.findActiveByStudent(studentId, user.id, user.role);
  }

  @Get('day')
  @ApiOperation({ summary: 'Obter plano do dia atual' })
  @ApiQuery({ name: 'date', required: false, description: 'Data (ISO string)' })
  @ApiResponse({ status: 200, description: 'Plano do dia' })
  async getPlanForDay(
    @Query('date') date?: string,
    @CurrentUser() user?: any,
  ) {
    const targetDate = date ? new Date(date) : new Date();
    return this.nutritionPlansService.getPlanForDay(user.id, targetDate);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter plano por ID' })
  @ApiResponse({ status: 200, description: 'Detalhes do plano' })
  async findOne(
    @Param('id') id: string,
    @CurrentUser() user: any,
  ) {
    return this.nutritionPlansService.findOne(id, user.id, user.role);
  }

  @Put(':id')
  @UseGuards(RolesGuard)
  @Roles('PERSONAL', 'ADMIN')
  @ApiOperation({ summary: 'Atualizar plano (PERSONAL/ADMIN)' })
  @ApiResponse({ status: 200, description: 'Plano atualizado' })
  async update(
    @Param('id') id: string,
    @Body() updatePlanDto: UpdateNutritionPlanDto,
    @CurrentUser() user: any,
  ) {
    return this.nutritionPlansService.update(id, updatePlanDto, user.id, user.role);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles('PERSONAL', 'ADMIN')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Deletar plano (PERSONAL/ADMIN)' })
  @ApiResponse({ status: 204, description: 'Plano deletado' })
  async remove(
    @Param('id') id: string,
    @CurrentUser() user: any,
  ) {
    return this.nutritionPlansService.remove(id, user.id, user.role);
  }
}







