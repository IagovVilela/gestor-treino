import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BRAZILIAN_FOODS_SEED } from './brazilian-foods.seed';

@Injectable()
export class FoodsSeedService implements OnModuleInit {
  private readonly logger = new Logger(FoodsSeedService.name);

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    // Aguardar um pouco para garantir que o Prisma está pronto
    this.logger.log('FoodsSeedService iniciado, aguardando 2 segundos...');
    await new Promise((resolve) => setTimeout(resolve, 2000));
    
    this.logger.log('Executando seed de alimentos brasileiros...');
    await this.seedBrazilianFoods();
  }

  async seedBrazilianFoods() {
    try {
      this.logger.log('Verificando se alimentos brasileiros já existem...');

      // Verificar quantos alimentos já existem
      const existingCount = await this.prisma.food.count();
      
      this.logger.log(`Existem ${existingCount} alimentos no banco. Total de alimentos no seed: ${BRAZILIAN_FOODS_SEED.length}`);
      
      // Sempre executar o seed para garantir que todos os alimentos estejam presentes
      // (mesmo que alguns já existam, pode haver novos alimentos adicionados)
      if (existingCount >= BRAZILIAN_FOODS_SEED.length) {
        this.logger.log(
          `Já existem ${existingCount} alimentos no banco (>= ${BRAZILIAN_FOODS_SEED.length}). Verificando se todos os alimentos do seed estão presentes...`,
        );
        
        // Verificar se todos os alimentos do seed existem
        const missingFoods = [];
        for (const food of BRAZILIAN_FOODS_SEED) {
          const existing = await this.prisma.food.findFirst({
            where: {
              name: {
                equals: food.name,
              },
            },
          });
          if (!existing) {
            missingFoods.push(food.name);
          }
        }
        
        if (missingFoods.length === 0) {
          this.logger.log('Todos os alimentos do seed já estão presentes. Pulando seed.');
          return;
        } else {
          this.logger.log(`Faltam ${missingFoods.length} alimentos. Executando seed para adicioná-los...`);
        }
      }

      this.logger.log(
        `Iniciando seed de ${BRAZILIAN_FOODS_SEED.length} alimentos brasileiros...`,
      );

      let created = 0;
      let skipped = 0;

      for (const food of BRAZILIAN_FOODS_SEED) {
        try {
          // Verificar se já existe um alimento com o mesmo nome (case-insensitive)
          // MySQL não suporta mode: 'insensitive', então usamos contains com nome em lowercase
          const existing = await this.prisma.food.findFirst({
            where: {
              name: {
                equals: food.name,
              },
            },
          });

          if (existing) {
            skipped++;
            continue;
          }

          // Criar alimento
          await this.prisma.food.create({
            data: {
              name: food.name,
              caloriesPer100g: food.caloriesPer100g,
              carbsPer100g: food.carbsPer100g,
              proteinsPer100g: food.proteinsPer100g,
              fatsPer100g: food.fatsPer100g,
              fibersPer100g: food.fibersPer100g || 0,
              unit: food.unit || 'g',
            },
          });

          created++;
        } catch (error: any) {
          this.logger.warn(
            `Erro ao criar alimento "${food.name}": ${error.message}`,
          );
        }
      }

      this.logger.log(
        `Seed concluído: ${created} alimentos criados, ${skipped} já existiam.`,
      );
    } catch (error: any) {
      this.logger.error(`Erro ao fazer seed de alimentos: ${error.message}`);
      this.logger.error(error.stack);
    }
  }

  /**
   * Força o seed mesmo se já existirem alimentos
   * Útil para adicionar novos alimentos ao banco
   */
  async forceSeed() {
    this.logger.log('Forçando seed de alimentos brasileiros...');
    
    let created = 0;
    let skipped = 0;
    let errors = 0;

    for (const food of BRAZILIAN_FOODS_SEED) {
      try {
      // Verificar se já existe um alimento com o mesmo nome (case-insensitive)
      // MySQL não suporta mode: 'insensitive', então usamos equals que já é case-insensitive no MySQL
      const existing = await this.prisma.food.findFirst({
        where: {
          name: {
            equals: food.name,
          },
        },
      });

        if (existing) {
          skipped++;
          continue;
        }

        // Criar alimento
        await this.prisma.food.create({
          data: {
            name: food.name,
            caloriesPer100g: food.caloriesPer100g,
            carbsPer100g: food.carbsPer100g,
            proteinsPer100g: food.proteinsPer100g,
            fatsPer100g: food.fatsPer100g,
            fibersPer100g: food.fibersPer100g || 0,
            unit: food.unit || 'g',
          },
        });

        created++;
      } catch (error: any) {
        errors++;
        this.logger.warn(
          `Erro ao criar alimento "${food.name}": ${error.message}`,
        );
      }
    }

    this.logger.log(
      `Seed forçado concluído: ${created} alimentos criados, ${skipped} já existiam, ${errors} erros.`,
    );

    return { created, skipped, errors };
  }
}

