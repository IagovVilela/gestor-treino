import {
  Injectable,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { FoodsRepository } from './foods.repository';
import { ExternalFoodsService } from './external-foods.service';
import { CreateFoodDto } from './dto/create-food.dto';
import { UpdateFoodDto } from './dto/update-food.dto';
import { CalculateMacrosDto } from './dto/calculate-macros.dto';

@Injectable()
export class FoodsService {
  private readonly logger = new Logger(FoodsService.name);

  constructor(
    private readonly foodsRepository: FoodsRepository,
    private readonly externalFoodsService: ExternalFoodsService,
  ) {}

  async create(createFoodDto: CreateFoodDto) {
    return this.foodsRepository.create({
      name: createFoodDto.name,
      caloriesPer100g: createFoodDto.caloriesPer100g,
      carbsPer100g: createFoodDto.carbsPer100g,
      proteinsPer100g: createFoodDto.proteinsPer100g,
      fatsPer100g: createFoodDto.fatsPer100g,
      fibersPer100g: createFoodDto.fibersPer100g ?? 0,
      unit: createFoodDto.unit ?? 'g',
    });
  }

  async findAll(filters?: {
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const skip = filters?.page && filters?.limit
      ? (filters.page - 1) * filters.limit
      : undefined;
    const take = filters?.limit;

    // Se há busca, tentar PRIMEIRO no banco local (alimentos brasileiros)
    if (filters?.search && filters.search.length >= 2) {
      const searchTerm = filters.search.toLowerCase().trim();
      this.logger.log(`[FoodsService] Buscando "${searchTerm}" no banco local...`);
      
      // Verificar quantos alimentos existem no banco (para debug)
      // Buscar todos os alimentos sem filtro para contar
      const allFoodsResult = await this.foodsRepository.findAll({});
      this.logger.log(`[FoodsService] Total de alimentos no banco: ${allFoodsResult.total}`);
      
      const localResult = await this.foodsRepository.findAll({
        search: searchTerm,
        skip,
        take,
      });

      this.logger.log(`[FoodsService] Encontrados ${localResult.foods.length} alimentos locais para "${searchTerm}"`);
      
      // Log dos primeiros resultados encontrados (para debug)
      if (localResult.foods.length > 0) {
        this.logger.log(`[FoodsService] Primeiros resultados locais: ${localResult.foods.slice(0, 3).map(f => f.name).join(', ')}`);
      }

      // Se encontrou resultados locais suficientes, retornar
      if (localResult.foods.length >= (take || 20)) {
        this.logger.log(`Retornando ${localResult.foods.length} resultados locais`);
        return {
          ...localResult,
          source: 'local',
        };
      }

      // Se encontrou alguns resultados locais mas não suficientes, buscar na API externa também
      if (localResult.foods.length > 0) {
        const remaining = (take || 20) - localResult.foods.length;
        this.logger.log(`Encontrados ${localResult.foods.length} locais, buscando ${remaining} na API externa...`);
        
        const externalFoods = await this.externalFoodsService.searchFoods(
          filters.search,
          remaining,
        );

        this.logger.log(`Encontrados ${externalFoods.length} alimentos externos`);

        // Combinar resultados locais e externos
        return {
          foods: [...localResult.foods, ...externalFoods],
          total: localResult.total + externalFoods.length,
          page: 1,
          totalPages: 1,
          source: 'mixed',
        };
      }

      // Se não encontrou nada local, buscar na API externa
      this.logger.log(`Nenhum resultado local, buscando na API externa...`);
      const externalFoods = await this.externalFoodsService.searchFoods(
        filters.search,
        take || 20,
      );

      this.logger.log(`Encontrados ${externalFoods.length} alimentos externos`);

      // Se encontrou alimentos na API externa, retornar
      if (externalFoods.length > 0) {
        return {
          foods: externalFoods,
          total: externalFoods.length,
          page: 1,
          totalPages: 1,
          source: 'external',
        };
      }

      // Se não encontrou nada, retornar resultado local vazio
      this.logger.warn(`Nenhum alimento encontrado para "${searchTerm}" (nem local nem externo)`);
      return {
        ...localResult,
        source: 'local',
      };
    }

    // Sem busca, retornar apenas do banco local
    const localResult = await this.foodsRepository.findAll({
      search: filters?.search,
      skip,
      take,
    });

    return {
      ...localResult,
      source: 'local',
    };
  }

  async findOne(id: string) {
    // Tentar buscar no banco local primeiro
    let food = await this.foodsRepository.findById(id);
    
    // Se não encontrou no banco local, verificar se é alimento externo (usda_)
    if (!food && id.startsWith('usda_')) {
      if (this.externalFoodsService.isConfigured()) {
        try {
          const externalFood = await this.externalFoodsService.getFoodById(id);
          if (externalFood) {
            // Retornar os dados da API externa diretamente
            return externalFood as any;
          }
        } catch (err) {
          // Se falhar ao buscar na API externa, continuar e lançar NotFoundException
          console.warn(`Erro ao buscar alimento externo ${id}: ${err.message}`);
        }
      }
    }
    
    if (!food) {
      throw new NotFoundException('Alimento não encontrado');
    }
    return food;
  }

  async update(id: string, updateFoodDto: UpdateFoodDto) {
    const food = await this.foodsRepository.findById(id);
    if (!food) {
      throw new NotFoundException('Alimento não encontrado');
    }

    return this.foodsRepository.update(id, updateFoodDto);
  }

  async remove(id: string) {
    const food = await this.foodsRepository.findById(id);
    if (!food) {
      throw new NotFoundException('Alimento não encontrado');
    }

    return this.foodsRepository.delete(id);
  }

  // Motor Nutricional: Calcular macros por gramas
  async calculateMacros(calculateMacrosDto: CalculateMacrosDto) {
    // Tentar buscar no banco local primeiro
    let food = await this.foodsRepository.findById(calculateMacrosDto.foodId);
    
    // Se não encontrou no banco local, verificar se é alimento externo (usda_)
    if (!food && calculateMacrosDto.foodId.startsWith('usda_')) {
      if (this.externalFoodsService.isConfigured()) {
        const externalFood = await this.externalFoodsService.getFoodById(calculateMacrosDto.foodId);
        if (externalFood) {
          // Usar os dados da API externa diretamente
          food = externalFood as any;
        }
      }
    }
    
    if (!food) {
      throw new NotFoundException('Alimento não encontrado');
    }

    // Verificar se os valores nutricionais estão presentes
    if (!food.caloriesPer100g && !food.carbsPer100g && !food.proteinsPer100g && !food.fatsPer100g) {
      throw new NotFoundException('Alimento sem informações nutricionais disponíveis');
    }

    const quantity = calculateMacrosDto.quantityInGrams;
    const ratio = quantity / 100; // Proporção em relação a 100g

    const calculated = {
      food: {
        id: food.id,
        name: food.name,
      },
      quantityInGrams: quantity,
      calories: Math.round((food.caloriesPer100g || 0) * ratio * 10) / 10,
      carbs: Math.round((food.carbsPer100g || 0) * ratio * 10) / 10,
      proteins: Math.round((food.proteinsPer100g || 0) * ratio * 10) / 10,
      fats: Math.round((food.fatsPer100g || 0) * ratio * 10) / 10,
      fibers: food.fibersPer100g
        ? Math.round(food.fibersPer100g * ratio * 10) / 10
        : 0,
    };

    return calculated;
  }

  // Simulação: Calcular macros de múltiplos alimentos
  async simulateConsumption(foods: Array<{ foodId: string; quantityInGrams: number }>) {
    const results = await Promise.all(
      foods.map((item) =>
        this.calculateMacros({
          foodId: item.foodId,
          quantityInGrams: item.quantityInGrams,
        }),
      ),
    );

    const totals = results.reduce(
      (acc, result) => ({
        calories: acc.calories + result.calories,
        carbs: acc.carbs + result.carbs,
        proteins: acc.proteins + result.proteins,
        fats: acc.fats + result.fats,
        fibers: acc.fibers + result.fibers,
      }),
      { calories: 0, carbs: 0, proteins: 0, fats: 0, fibers: 0 },
    );

    return {
      items: results,
      totals: {
        calories: Math.round(totals.calories * 10) / 10,
        carbs: Math.round(totals.carbs * 10) / 10,
        proteins: Math.round(totals.proteins * 10) / 10,
        fats: Math.round(totals.fats * 10) / 10,
        fibers: Math.round(totals.fibers * 10) / 10,
      },
    };
  }
}





