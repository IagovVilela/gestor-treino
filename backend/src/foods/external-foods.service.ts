import { Injectable, Logger } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';
import { TranslationService } from '../common/services/translation.service';
import { NutritionValidatorService } from './nutrition-validator.service';

interface USDAFood {
  fdcId: number;
  description: string;
  brandOwner?: string;
  dataType?: string; // Foundation, SR Legacy, Branded, etc.
  foodNutrients: Array<{
    nutrientId: number;
    nutrientName: string;
    value: number;
    unitName: string;
  }>;
  foodCategory?: {
    description: string;
  };
}

interface USDASearchResponse {
  foods: USDAFood[];
  totalHits: number;
  currentPage: number;
  totalPages: number;
}

@Injectable()
export class ExternalFoodsService {
  private readonly logger = new Logger(ExternalFoodsService.name);
  private readonly axiosInstance: AxiosInstance;
  private readonly baseUrl = 'https://api.nal.usda.gov/fdc/v1';
  private readonly apiKey: string;

  constructor(
    private readonly translationService: TranslationService,
    private readonly nutritionValidator: NutritionValidatorService,
  ) {
    // USDA FoodData Central é GRATUITA mas requer API key (também gratuita)
    this.apiKey = process.env.USDA_API_KEY || '';
    
    this.axiosInstance = axios.create({
      baseURL: this.baseUrl,
      timeout: 15000,
    });
  }

  /**
   * Verifica se a API está configurada
   */
  isConfigured(): boolean {
    return !!this.apiKey;
  }

  /**
   * Busca alimentos na API USDA FoodData Central (GRATUITA, mas requer API key)
   * @param query - Termo de busca (ex: "arroz", "rice")
   * @param limit - Número máximo de resultados
   */
  async searchFoods(query: string, limit: number = 20): Promise<any[]> {
    if (!this.isConfigured()) {
      this.logger.warn('USDA API key não configurada. Configure USDA_API_KEY no .env');
      return [];
    }

    try {
      // Traduzir busca para inglês se necessário (API USDA funciona melhor com termos em inglês)
      let searchQuery = query;
      try {
        // Verificar se a busca parece estar em português (contém caracteres acentuados ou palavras comuns em PT)
        const hasPortugueseChars = /[áàâãéêíóôõúçÁÀÂÃÉÊÍÓÔÕÚÇ]/.test(query);
        const commonPortugueseWords = /\b(frango|arroz|feijão|batata|carne|peixe|ovo|leite|queijo|pão|açúcar|sal|óleo|manteiga)\b/i;
        
        if (hasPortugueseChars || commonPortugueseWords.test(query)) {
          this.logger.log(`Traduzindo busca "${query}" para inglês...`);
          const translated = await this.translationService.translateToEnglish(query);
          if (translated && translated !== query) {
            searchQuery = translated;
            this.logger.log(`Busca traduzida: "${query}" -> "${searchQuery}"`);
          }
        }
      } catch (err) {
        // Se falhar a tradução, usar busca original
        this.logger.warn(`Erro ao traduzir busca "${query}": ${err.message}. Usando busca original.`);
      }

      // USDA FoodData Central - API pública e gratuita, mas requer API key
      // Construir URL manualmente para evitar problemas com arrays nos params
      const params = new URLSearchParams({
        api_key: this.apiKey,
        query: searchQuery, // Usar busca traduzida
        pageSize: (limit * 5).toString(), // Buscar mais resultados para ter opções após filtragem
        pageNumber: '1',
      });
      
      const response = await this.axiosInstance.get<USDASearchResponse>(`/foods/search?${params.toString()}`);

      // Filtrar e priorizar alimentos genéricos (Foundation Foods) que geralmente estão em inglês
      const allFoods = response.data.foods || [];
      
      // Separar alimentos genéricos dos de restaurantes
      const genericFoods = allFoods.filter(f => 
        f.dataType === 'Foundation' || 
        f.dataType === 'SR Legacy' ||
        (!f.brandOwner && !f.description.toLowerCase().includes('restaurant'))
      );
      
      const restaurantFoods = allFoods.filter(f => 
        !genericFoods.includes(f)
      );
      
      // Priorizar alimentos genéricos, depois restaurantes
      // Buscar mais resultados para poder filtrar os melhores depois
      const prioritizedFoods = [...genericFoods, ...restaurantFoods].slice(0, limit * 3);

      const foods = await Promise.all(
        prioritizedFoods.map(async (food) => {
          // Extrair nutrientes do array
          const nutrients = food.foodNutrients || [];
          
          // Mapear IDs de nutrientes do USDA para nossos campos
          // 1008 = Energy (kcal) - valor em kcal
          // 208 = Energy (kJ) - valor em kJ (precisa converter)
          // 1003 = Protein (g)
          // 1004 = Fat, total lipid (g)
          // 1005 = Carbs by difference (g)
          // 1079 = Fiber, total dietary (g)
          
          // Buscar energia - priorizar kcal (1008), se não tiver, usar kJ (208) e converter
          let calories = 0;
          const energyKcal = nutrients.find(n => n.nutrientId === 1008);
          const energyKj = nutrients.find(n => n.nutrientId === 208);
          
          if (energyKcal) {
            calories = energyKcal.value;
          } else if (energyKj) {
            // Converter kJ para kcal (1 kcal = 4.184 kJ)
            calories = energyKj.value / 4.184;
          }
          
          const protein = nutrients.find(n => n.nutrientId === 1003)?.value || 0;
          const fat = nutrients.find(n => n.nutrientId === 1004)?.value || 0;
          const carbs = nutrients.find(n => n.nutrientId === 1005)?.value || 0;
          const fiber = nutrients.find(n => n.nutrientId === 1079)?.value || 0;

          // Limpar e traduzir o nome do alimento para português
          let translatedName = food.description;
          try {
            // Remover prefixos comuns em inglês/espanhol
            let cleanName = food.description
              .replace(/^Restaurant,\s*/i, '')
              .replace(/^Latino,\s*/i, '')
              .replace(/\([^)]*\)/g, '') // Remover parênteses com traduções
              .trim();
            
            // Verificar relevância ANTES de traduzir (usar nome original limpo)
            // Verificar tanto com a busca original quanto com a traduzida
            const originalRelevance = this.nutritionValidator.calculateRelevanceScore(
              query,
              cleanName || food.description,
            );
            const translatedRelevance = this.nutritionValidator.calculateRelevanceScore(
              searchQuery,
              cleanName || food.description,
            );
            const maxRelevance = Math.max(originalRelevance, translatedRelevance);

            // Se não é relevante, pular este alimento (evitar processar alimentos irrelevantes)
            // Threshold mais rigoroso: 0.4
            if (maxRelevance < 0.4) {
              this.logger.debug(
                `Alimento "${food.description}" rejeitado por falta de relevância (score original: ${originalRelevance.toFixed(2)}, traduzido: ${translatedRelevance.toFixed(2)}) para busca "${query}"`,
              );
              return null;
            }
            
            // Se ainda contém palavras em espanhol/inglês, tentar traduzir
            // Mas apenas se o nome for curto (evitar timeout)
            if (cleanName && cleanName.length > 0 && cleanName.length < 100) {
              // Traduzir com timeout curto para não bloquear
              const translationPromise = this.translationService.translateToPortuguese(cleanName);
              const timeoutPromise = new Promise<string>((_, reject) => 
                setTimeout(() => reject(new Error('Timeout')), 3000)
              );
              
              try {
                translatedName = await Promise.race([translationPromise, timeoutPromise]);
              } catch (err) {
                // Se timeout ou erro, usar nome limpo sem prefixos
                translatedName = cleanName;
              }
            } else {
              // Se muito longo, usar nome limpo sem traduzir
              translatedName = cleanName || food.description;
            }

            // Verificar relevância novamente após tradução (com busca original e traduzida)
            const finalRelevanceOriginal = this.nutritionValidator.calculateRelevanceScore(
              query,
              translatedName,
            );
            const finalRelevanceTranslated = this.nutritionValidator.calculateRelevanceScore(
              searchQuery,
              translatedName,
            );
            const finalMaxRelevance = Math.max(finalRelevanceOriginal, finalRelevanceTranslated);

            // Se após tradução não é relevante, rejeitar (threshold: 0.4)
            if (finalMaxRelevance < 0.4) {
              this.logger.debug(
                `Alimento "${translatedName}" (original: "${food.description}") rejeitado por falta de relevância após tradução (score: ${finalMaxRelevance.toFixed(2)}) para busca "${query}"`,
              );
              return null;
            }
          } catch (err) {
            // Se falhar completamente, usar nome original
            this.logger.warn(`Erro ao processar nome "${food.description}": ${err.message}`);
            translatedName = food.description;
            
            // Verificar relevância mesmo com nome original (com busca original e traduzida)
            const errorRelevanceOriginal = this.nutritionValidator.calculateRelevanceScore(query, translatedName);
            const errorRelevanceTranslated = this.nutritionValidator.calculateRelevanceScore(searchQuery, translatedName);
            const errorMaxRelevance = Math.max(errorRelevanceOriginal, errorRelevanceTranslated);
            
            if (errorMaxRelevance < 0.4) {
              this.logger.debug(
                `Alimento "${translatedName}" rejeitado por falta de relevância após erro (score: ${errorMaxRelevance.toFixed(2)}) para busca "${query}"`,
              );
              return null;
            }
          }

          const foodData: any = {
            id: `usda_${food.fdcId}`, // Prefixo para identificar origem
            name: translatedName,
            caloriesPer100g: Math.round(calories || 0),
            carbsPer100g: Math.round((carbs || 0) * 10) / 10,
            proteinsPer100g: Math.round((protein || 0) * 10) / 10,
            fatsPer100g: Math.round((fat || 0) * 10) / 10,
            fibersPer100g: fiber ? Math.round(fiber * 10) / 10 : 0,
            unit: 'g',
            // Metadados adicionais
            brand: food.brandOwner,
            category: food.foodCategory?.description,
            externalId: food.fdcId.toString(),
            source: 'usda',
            dataType: food.dataType,
            reliabilityScore: 0,
            relevanceScore: 0,
          };

          // Validar valores nutricionais antes de retornar
          const validation = this.nutritionValidator.validateNutritionalValues(
            translatedName,
            foodData.caloriesPer100g,
            foodData.carbsPer100g,
            foodData.proteinsPer100g,
            foodData.fatsPer100g,
          );

          if (!validation.isValid) {
            this.logger.warn(
              `Alimento "${translatedName}" rejeitado: ${validation.reason}`,
            );
            return null; // Retornar null para filtrar depois
          }

          // Calcular score de confiabilidade
          foodData.reliabilityScore = this.nutritionValidator.calculateReliabilityScore(
            food.dataType,
            food.brandOwner,
            translatedName,
            foodData.caloriesPer100g,
            foodData.carbsPer100g,
            foodData.proteinsPer100g,
            foodData.fatsPer100g,
          );

          // Calcular score de relevância (usar o maior entre busca original e traduzida)
          const relevanceOriginal = this.nutritionValidator.calculateRelevanceScore(
            query,
            translatedName,
          );
          const relevanceTranslated = this.nutritionValidator.calculateRelevanceScore(
            searchQuery,
            translatedName,
          );
          foodData.relevanceScore = Math.max(relevanceOriginal, relevanceTranslated);

          return foodData;
        })
      );

      // Filtrar nulls e alimentos sem dados nutricionais
      const validFoods = foods
        .filter((food): food is NonNullable<typeof food> => food !== null && food.caloriesPer100g > 0)
        // Ordenar por combinação de relevância e confiabilidade
        // Relevância tem peso maior (70%), confiabilidade tem peso menor (30%)
        .sort((a, b) => {
          const scoreA = (a.relevanceScore || 0) * 0.7 + (a.reliabilityScore || 0) * 0.3;
          const scoreB = (b.relevanceScore || 0) * 0.7 + (b.reliabilityScore || 0) * 0.3;
          return scoreB - scoreA;
        })
        // Limitar ao número solicitado
        .slice(0, limit);

      this.logger.log(
        `Encontrados ${validFoods.length} alimentos válidos na API USDA para "${query}" (de ${foods.length} processados)`,
      );
      return validFoods;
    } catch (error: any) {
      this.logger.error(`Erro ao buscar alimentos na API USDA: ${error.message}`);
      if (error.response) {
        this.logger.error(`Status: ${error.response.status}, Data: ${JSON.stringify(error.response.data)}`);
      }
      return [];
    }
  }

  /**
   * Busca detalhes de um alimento específico por ID
   */
  async getFoodById(foodId: string): Promise<any | null> {
    if (!this.isConfigured()) {
      return null;
    }

    try {
      // Extrair o ID numérico do formato "usda_123456"
      const numericId = foodId.replace('usda_', '');
      
      const response = await this.axiosInstance.get<USDAFood>(`/food/${numericId}`, {
        params: {
          api_key: this.apiKey,
        },
      });

      const food = response.data;
      const nutrients = food.foodNutrients || [];

      // Mapear nutrientes (mesma lógica do searchFoods)
      let calories = 0;
      const energyKcal = nutrients.find(n => n.nutrientId === 1008);
      const energyKj = nutrients.find(n => n.nutrientId === 208);
      
      if (energyKcal) {
        calories = energyKcal.value;
      } else if (energyKj) {
        // Converter kJ para kcal (1 kcal = 4.184 kJ)
        calories = energyKj.value / 4.184;
      }
      
      const protein = nutrients.find(n => n.nutrientId === 1003)?.value || 0;
      const fat = nutrients.find(n => n.nutrientId === 1004)?.value || 0;
      const carbs = nutrients.find(n => n.nutrientId === 1005)?.value || 0;
      const fiber = nutrients.find(n => n.nutrientId === 1079)?.value || 0;

      const foodData = {
        id: `usda_${food.fdcId}`,
        name: food.description,
        caloriesPer100g: Math.round(calories || 0),
        carbsPer100g: Math.round((carbs || 0) * 10) / 10,
        proteinsPer100g: Math.round((protein || 0) * 10) / 10,
        fatsPer100g: Math.round((fat || 0) * 10) / 10,
        fibersPer100g: fiber ? Math.round(fiber * 10) / 10 : 0,
        unit: 'g',
        brand: food.brandOwner,
        category: food.foodCategory?.description,
        externalId: food.fdcId.toString(),
        source: 'usda',
        dataType: food.dataType,
      };

      // Validar valores nutricionais
      const validation = this.nutritionValidator.validateNutritionalValues(
        food.description,
        foodData.caloriesPer100g,
        foodData.carbsPer100g,
        foodData.proteinsPer100g,
        foodData.fatsPer100g,
      );

      if (!validation.isValid) {
        this.logger.warn(
          `Alimento "${food.description}" rejeitado em getFoodById: ${validation.reason}`,
        );
        return null;
      }

      return foodData;
    } catch (error: any) {
      this.logger.error(`Erro ao buscar alimento na API USDA: ${error.message}`);
      return null;
    }
  }
}

