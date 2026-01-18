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
import { FoodsService } from './foods.service';
import { FoodsSeedService } from './foods-seed.service';
import { CreateFoodDto } from './dto/create-food.dto';
import { UpdateFoodDto } from './dto/update-food.dto';
import { CalculateMacrosDto } from './dto/calculate-macros.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Public } from '../common/decorators/public.decorator';

@ApiTags('foods')
@Controller('foods')
export class FoodsController {
  constructor(
    private readonly foodsService: FoodsService,
    private readonly foodsSeedService: FoodsSeedService,
  ) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Listar alimentos (público)' })
  @ApiQuery({ name: 'search', required: false, description: 'Buscar por nome' })
  @ApiQuery({ name: 'page', required: false, description: 'Página (padrão: 1)' })
  @ApiQuery({ name: 'limit', required: false, description: 'Itens por página (padrão: 10)' })
  @ApiResponse({ status: 200, description: 'Lista de alimentos' })
  async findAll(
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.foodsService.findAll({
      search,
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
    });
  }

  @Public()
  @Get('search')
  @ApiOperation({ summary: 'Buscar alimentos (público)' })
  @ApiQuery({ name: 'q', required: true, description: 'Termo de busca' })
  @ApiResponse({ status: 200, description: 'Lista de alimentos encontrados' })
  async search(@Query('q') query: string) {
    return this.foodsService.findAll({
      search: query,
      limit: 20,
    });
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Obter alimento por ID (público)' })
  @ApiResponse({ status: 200, description: 'Detalhes do alimento' })
  @ApiResponse({ status: 404, description: 'Alimento não encontrado' })
  async findOne(@Param('id') id: string) {
    return this.foodsService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'PERSONAL')
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Criar alimento (ADMIN/PERSONAL)' })
  @ApiResponse({ status: 201, description: 'Alimento criado com sucesso' })
  async create(@Body() createFoodDto: CreateFoodDto) {
    return this.foodsService.create(createFoodDto);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'PERSONAL')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Atualizar alimento (ADMIN/PERSONAL)' })
  @ApiResponse({ status: 200, description: 'Alimento atualizado' })
  async update(
    @Param('id') id: string,
    @Body() updateFoodDto: UpdateFoodDto,
  ) {
    return this.foodsService.update(id, updateFoodDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Deletar alimento (apenas ADMIN)' })
  @ApiResponse({ status: 204, description: 'Alimento deletado' })
  async remove(@Param('id') id: string) {
    return this.foodsService.remove(id);
  }

  @Public()
  @Post('calculate')
  @ApiOperation({ summary: 'Calcular macros de um alimento (motor nutricional)' })
  @ApiResponse({ status: 200, description: 'Macros calculados' })
  async calculateMacros(@Body() calculateMacrosDto: CalculateMacrosDto) {
    return this.foodsService.calculateMacros(calculateMacrosDto);
  }

  @Public()
  @Post('simulate')
  @ApiOperation({ summary: 'Simular consumo de múltiplos alimentos' })
  @ApiResponse({ status: 200, description: 'Simulação completa' })
  async simulate(@Body() body: { foods: Array<{ foodId: string; quantityInGrams: number }> }) {
    return this.foodsService.simulateConsumption(body.foods);
  }

  @Public()
  @Post('seed')
  @ApiOperation({ summary: 'Forçar seed de alimentos brasileiros (público)' })
  @ApiResponse({ status: 200, description: 'Seed executado' })
  async seed() {
    return this.foodsSeedService.forceSeed();
  }
}





