import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiQuery,
} from '@nestjs/swagger';
import { NutritionAdherenceService } from './nutrition-adherence.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('nutrition-adherence')
@Controller('nutrition-adherence')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class NutritionAdherenceController {
  constructor(private readonly nutritionAdherenceService: NutritionAdherenceService) {}

  @Get('daily/:studentId')
  @ApiOperation({ summary: 'Obter aderência diária' })
  @ApiQuery({ name: 'date', required: false, description: 'Data (ISO string)' })
  @ApiResponse({ status: 200, description: 'Aderência do dia' })
  async getDaily(
    @Param('studentId') studentId: string,
    @CurrentUser() user: any,
    @Query('date') date?: string,
  ) {
    // Parsear a data corretamente (formato YYYY-MM-DD)
    let targetDate: Date;
    if (date) {
      // Se a data vem no formato YYYY-MM-DD, criar Date no UTC para evitar problemas de timezone
      const dateParts = date.split('T')[0].split('-');
      if (dateParts.length === 3) {
        targetDate = new Date(Date.UTC(parseInt(dateParts[0]), parseInt(dateParts[1]) - 1, parseInt(dateParts[2])));
      } else {
        targetDate = new Date(date);
      }
    } else {
      targetDate = new Date();
    }
    
    console.log(`[NutritionAdherenceController] getDaily chamado - date query: ${date}, targetDate: ${targetDate.toISOString()}`);
    
    return this.nutritionAdherenceService.getDailyAdherence(studentId, targetDate, user.id, user.role);
  }

  @Get('weekly/:studentId')
  @ApiOperation({ summary: 'Obter aderência semanal' })
  @ApiQuery({ name: 'startDate', required: true, description: 'Data de início (ISO string)' })
  @ApiResponse({ status: 200, description: 'Aderência semanal' })
  async getWeekly(
    @Param('studentId') studentId: string,
    @Query('startDate') startDate: string,
    @CurrentUser() user: any,
  ) {
    return this.nutritionAdherenceService.getWeeklyAdherence(studentId, new Date(startDate), user.id, user.role);
  }

  @Get('analysis/:studentId')
  @UseGuards(RolesGuard)
  @Roles('PERSONAL', 'ADMIN')
  @ApiOperation({ summary: 'Obter análise de aderência (PERSONAL/ADMIN)' })
  @ApiResponse({ status: 200, description: 'Análise completa' })
  async getAnalysis(
    @Param('studentId') studentId: string,
    @CurrentUser() user: any,
  ) {
    return this.nutritionAdherenceService.getAnalysis(studentId, user.id, user.role);
  }
}

