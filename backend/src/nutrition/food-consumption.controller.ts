import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Query,
  Body,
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
  ApiParam,
} from '@nestjs/swagger';
import { FoodConsumptionService } from './food-consumption.service';
import { CreateFoodConsumptionDto } from './dto/food-consumption.dto';
import { UpdateFoodConsumptionDto } from './dto/update-food-consumption.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('food-consumption')
@Controller('food-consumption')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class FoodConsumptionController {
  constructor(private readonly foodConsumptionService: FoodConsumptionService) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles('ALUNO')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Registrar consumo de alimento (ALUNO)' })
  @ApiResponse({ status: 201, description: 'Consumo registrado' })
  async create(
    @Body() createConsumptionDto: CreateFoodConsumptionDto,
    @CurrentUser() user: any,
  ) {
    return this.foodConsumptionService.create(createConsumptionDto, user.id);
  }

  @Get('daily')
  @UseGuards(RolesGuard)
  @Roles('ALUNO', 'PERSONAL')
  @ApiOperation({ summary: 'Obter consumo diário (ALUNO ou PERSONAL)' })
  @ApiQuery({ name: 'date', required: false, description: 'Data (ISO string)' })
  @ApiQuery({ name: 'studentId', required: false, description: 'ID do aluno (apenas para PERSONAL)' })
  @ApiResponse({ status: 200, description: 'Consumo do dia' })
  async getDaily(
    @Query('date') date?: string,
    @Query('studentId') studentId?: string,
    @CurrentUser() user?: any,
  ) {
    console.log(`[FoodConsumptionController] getDaily chamado - user.role: ${user?.role}, studentId: ${studentId}, date: ${date}`);
    
    const targetDate = date ? new Date(date) : new Date();
    // Normalizar para UTC para garantir consistência
    targetDate.setUTCHours(12, 0, 0, 0);
    
    // Se for PERSONAL e forneceu studentId, usar o studentId fornecido
    // Se for ALUNO, usar o próprio userId
    const targetUserId = user.role === 'PERSONAL' && studentId ? studentId : user.id;
    
    console.log(`[FoodConsumptionController] targetUserId: ${targetUserId}, user.id: ${user.id}, user.role: ${user.role}`);
    
    return this.foodConsumptionService.getDailyConsumption(targetUserId, targetDate, user.id, user.role);
  }

  @Get('weekly')
  @UseGuards(RolesGuard)
  @Roles('ALUNO', 'PERSONAL')
  @ApiOperation({ summary: 'Obter consumo semanal (ALUNO ou PERSONAL)' })
  @ApiQuery({ name: 'startDate', required: true, description: 'Data de início (ISO string)' })
  @ApiQuery({ name: 'studentId', required: false, description: 'ID do aluno (apenas para PERSONAL)' })
  @ApiResponse({ status: 200, description: 'Consumo semanal' })
  async getWeekly(
    @CurrentUser() user: any,
    @Query('startDate') startDate: string,
    @Query('studentId') studentId?: string,
  ) {
    const parsedDate = new Date(startDate);
    // Normalizar para UTC para garantir consistência
    parsedDate.setUTCHours(0, 0, 0, 0);
    
    // Se for PERSONAL e forneceu studentId, usar o studentId fornecido
    // Se for ALUNO, usar o próprio userId
    const targetUserId = user.role === 'PERSONAL' && studentId ? studentId : user.id;
    
    return this.foodConsumptionService.getWeeklyConsumption(targetUserId, parsedDate, user.id, user.role);
  }

  @Put(':id')
  @UseGuards(RolesGuard)
  @Roles('ALUNO')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Atualizar registro de consumo (ALUNO)' })
  @ApiParam({ name: 'id', description: 'ID do registro de consumo' })
  @ApiResponse({ status: 200, description: 'Registro atualizado com sucesso' })
  @ApiResponse({ status: 404, description: 'Registro não encontrado' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateFoodConsumptionDto,
    @CurrentUser() user: any,
  ) {
    return this.foodConsumptionService.update(id, updateDto, user.id);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles('ALUNO')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remover registro de consumo (ALUNO)' })
  @ApiParam({ name: 'id', description: 'ID do registro de consumo' })
  @ApiResponse({ status: 200, description: 'Registro removido com sucesso' })
  @ApiResponse({ status: 404, description: 'Registro não encontrado' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  async remove(
    @Param('id') id: string,
    @CurrentUser() user: any,
  ) {
    const result = await this.foodConsumptionService.remove(id, user.id);
    return result;
  }
}





