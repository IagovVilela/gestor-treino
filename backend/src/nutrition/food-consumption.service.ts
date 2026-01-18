import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateFoodConsumptionDto } from './dto/food-consumption.dto';
import { UpdateFoodConsumptionDto } from './dto/update-food-consumption.dto';
import { FoodsService } from '../foods/foods.service';

@Injectable()
export class FoodConsumptionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly foodsService: FoodsService,
  ) {}

  async create(createConsumptionDto: CreateFoodConsumptionDto, studentId: string) {
    console.log(`[FoodConsumptionService] create chamado - studentId: ${studentId}, foodId: ${createConsumptionDto.foodId}, quantity: ${createConsumptionDto.quantityInGrams}g`);
    try {
      // O studentId passado é o userId, precisamos buscar o Student para pegar o ID correto
      const student = await this.prisma.student.findUnique({
        where: { userId: studentId },
        select: { id: true },
      });

      if (!student) {
        throw new NotFoundException('Aluno não encontrado');
      }

      // Verificar se o alimento existe
      const food = await this.foodsService.findOne(createConsumptionDto.foodId);
      if (!food) {
        throw new NotFoundException('Alimento não encontrado');
      }

      // Se mealId foi fornecido, verificar se existe e pertence ao aluno
      if (createConsumptionDto.mealId) {
        const meal = await this.prisma.meal.findUnique({
          where: { id: createConsumptionDto.mealId },
          include: {
            nutritionPlan: {
              select: { studentId: true },
            },
          },
        });

        if (!meal) {
          throw new NotFoundException('Refeição não encontrada');
        }

        if (meal.nutritionPlan.studentId !== student.id) {
          throw new ForbiddenException('Esta refeição não pertence ao seu plano nutricional');
        }
      }

      // Calcular macros usando o motor nutricional (opcional, apenas para validação)
      try {
        await this.foodsService.calculateMacros({
          foodId: createConsumptionDto.foodId,
          quantityInGrams: createConsumptionDto.quantityInGrams,
        });
      } catch (err) {
        // Se falhar o cálculo, continuar mesmo assim (não é crítico)
        console.warn(`Erro ao calcular macros: ${err.message}`);
      }

      // Normalizar data para evitar problemas de timezone
      let normalizedDate: Date;
      if (createConsumptionDto.consumedAt) {
        const date = new Date(createConsumptionDto.consumedAt);
        // Extrair apenas a data (YYYY-MM-DD) e normalizar para meio-dia UTC
        const year = date.getUTCFullYear();
        const month = date.getUTCMonth();
        const day = date.getUTCDate();
        normalizedDate = new Date(Date.UTC(year, month, day, 12, 0, 0, 0));
        console.log(`[FoodConsumptionService] Data recebida: ${createConsumptionDto.consumedAt}, normalizada para: ${normalizedDate.toISOString()}`);
      } else {
        const now = new Date();
        const year = now.getUTCFullYear();
        const month = now.getUTCMonth();
        const day = now.getUTCDate();
        normalizedDate = new Date(Date.UTC(year, month, day, 12, 0, 0, 0));
        console.log(`[FoodConsumptionService] Nenhuma data fornecida, usando data atual normalizada: ${normalizedDate.toISOString()}`);
      }

      // Criar registro de consumo
      const consumption = await this.prisma.foodConsumption.create({
        data: {
          studentId: student.id,
          foodId: createConsumptionDto.foodId,
          quantityInGrams: createConsumptionDto.quantityInGrams,
          mealId: createConsumptionDto.mealId || null,
          consumedAt: normalizedDate,
          isExtra: createConsumptionDto.isExtra ?? false,
          isFreeMeal: createConsumptionDto.isFreeMeal ?? false,
          replacedFoodId: createConsumptionDto.replacedFoodId || null,
        },
        include: {
          food: true,
          meal: true,
        },
      });

      console.log(`[FoodConsumptionService] Consumo criado com ID: ${consumption.id}, food: ${consumption.food.name}, consumedAt: ${consumption.consumedAt.toISOString()}`);

      // Atualizar aderência do dia (passar userId, não studentId)
      console.log(`[FoodConsumptionService] Chamando updateAdherence para userId: ${studentId}, consumedAt: ${consumption.consumedAt}`);
      try {
        await this.updateAdherence(studentId, new Date(consumption.consumedAt));
        console.log(`[FoodConsumptionService] updateAdherence concluído com sucesso`);
      } catch (err: any) {
        // Se falhar a atualização de aderência, logar mas não falhar a criação
        console.error(`[FoodConsumptionService] Erro ao atualizar aderência: ${err.message}`, err);
      }

      return consumption;
    } catch (error: any) {
      // Re-throw erros conhecidos (NotFoundException, ForbiddenException)
      if (error instanceof NotFoundException || error instanceof ForbiddenException) {
        throw error;
      }
      // Logar erro desconhecido e relançar como erro genérico
      console.error('Erro ao criar consumo:', error);
      throw new Error(`Erro ao criar registro de consumo: ${error.message}`);
    }
  }

  async getDailyConsumption(userId: string, date: Date, currentUserId?: string, currentUserRole?: string) {
    console.log(`[FoodConsumptionService] getDailyConsumption chamado para userId: ${userId}, date: ${date.toISOString()}, currentUserId: ${currentUserId}, currentUserRole: ${currentUserRole}`);
    
    // Buscar o Student pelo userId (pode ser User.id ou Student.id)
    let student = await this.prisma.student.findUnique({
      where: { userId },
      select: { 
        id: true, 
        userId: true, 
        personalTrainerId: true, 
        personalTrainer: { 
          select: { 
            id: true,
            userId: true 
          } 
        } 
      },
    });

    // Se não encontrou por userId, tentar por Student.id
    if (!student) {
      student = await this.prisma.student.findUnique({
        where: { id: userId },
        select: { 
          id: true, 
          userId: true, 
          personalTrainerId: true, 
          personalTrainer: { 
            select: { 
              id: true,
              userId: true 
            } 
          } 
        },
      });
    }

    if (!student) {
      throw new NotFoundException('Aluno não encontrado');
    }
    
    console.log(`[FoodConsumptionService] Student encontrado:`, {
      studentId: student.id,
      userId: student.userId,
      personalTrainerId: student.personalTrainerId,
      personalTrainerUserId: student.personalTrainer?.userId,
      currentUserId,
      currentUserRole,
    });

    // Validação de acesso
    if (currentUserRole === 'ALUNO') {
      // ALUNO só pode ver seus próprios dados
      if (student.userId !== currentUserId) {
        throw new ForbiddenException('Você só pode acessar seus próprios dados de consumo');
      }
    } else if (currentUserRole === 'PERSONAL') {
      // PERSONAL só pode ver dados de seus alunos
      // Verificar se o aluno tem personalTrainer vinculado
      if (!student.personalTrainerId) {
        console.log(`[FoodConsumptionService] Aluno ${student.id} não tem personalTrainer vinculado`);
        throw new ForbiddenException('Este aluno não está vinculado a um personal trainer');
      }
      
      // Buscar o personal trainer para verificar se é o mesmo usuário
      const personalTrainer = await this.prisma.personalTrainer.findUnique({
        where: { id: student.personalTrainerId },
        select: { userId: true },
      });
      
      if (!personalTrainer) {
        console.log(`[FoodConsumptionService] Personal trainer não encontrado com id: ${student.personalTrainerId}`);
        throw new ForbiddenException('Personal trainer do aluno não encontrado');
      }
      
      if (personalTrainer.userId !== currentUserId) {
        console.log(`[FoodConsumptionService] Personal trainer não autorizado. Aluno personalTrainerId: ${student.personalTrainerId}, personalTrainer.userId: ${personalTrainer.userId}, currentUserId: ${currentUserId}`);
        throw new ForbiddenException('Você só pode acessar dados de consumo de seus alunos');
      }
      
      console.log(`[FoodConsumptionService] Acesso autorizado para personal trainer ${currentUserId} ver aluno ${student.id}`);
    }

    console.log(`[FoodConsumptionService] Student encontrado: ${student.id}, acesso autorizado`);

    // Normalizar data para UTC (mesmo padrão usado ao salvar)
    // Extrair apenas a data (YYYY-MM-DD) e criar range do dia
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth();
    const day = date.getUTCDate();
    
    const startOfDay = new Date(Date.UTC(year, month, day, 0, 0, 0, 0));
    const endOfDay = new Date(Date.UTC(year, month, day, 23, 59, 59, 999));

    console.log(`[FoodConsumptionService] Buscando consumos entre ${startOfDay.toISOString()} e ${endOfDay.toISOString()}`);

    const consumptions = await this.prisma.foodConsumption.findMany({
      where: {
        studentId: student.id,
        consumedAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
      include: {
        food: true,
        meal: true,
      },
      orderBy: { consumedAt: 'asc' },
    });

    console.log(`[FoodConsumptionService] Encontrados ${consumptions.length} consumos para o dia`);
    if (consumptions.length > 0) {
      consumptions.forEach((consumption, index) => {
        console.log(`[FoodConsumptionService] Consumo ${index + 1}/${consumptions.length}:`, {
          id: consumption.id,
          foodName: consumption.food.name,
          quantity: consumption.quantityInGrams,
          consumedAt: consumption.consumedAt.toISOString(),
          calories: consumption.food.caloriesPer100g * (consumption.quantityInGrams / 100),
        });
      });
    } else {
      console.log(`[FoodConsumptionService] Nenhum consumo encontrado para o dia`);
    }

    // Calcular totais
    const totals = consumptions.reduce(
      (acc, consumption) => {
        const ratio = consumption.quantityInGrams / 100;
        return {
          calories: acc.calories + consumption.food.caloriesPer100g * ratio,
          carbs: acc.carbs + consumption.food.carbsPer100g * ratio,
          proteins: acc.proteins + consumption.food.proteinsPer100g * ratio,
          fats: acc.fats + consumption.food.fatsPer100g * ratio,
        };
      },
      { calories: 0, carbs: 0, proteins: 0, fats: 0 },
    );

    const result = {
      consumptions,
      totals: {
        calories: Math.round(totals.calories * 10) / 10,
        carbs: Math.round(totals.carbs * 10) / 10,
        proteins: Math.round(totals.proteins * 10) / 10,
        fats: Math.round(totals.fats * 10) / 10,
      },
    };

    console.log(`[FoodConsumptionService] Totais calculados:`, result.totals);
    console.log(`[FoodConsumptionService] Retornando ${result.consumptions.length} consumos para o frontend`);
    result.consumptions.forEach((c, idx) => {
      console.log(`[FoodConsumptionService] Consumo ${idx + 1} a ser retornado: ${c.food.name} (${c.quantityInGrams}g), data: ${c.consumedAt.toISOString()}`);
    });

    return result;
  }

  async getWeeklyConsumption(userId: string, startDate: Date, currentUserId?: string, currentUserRole?: string) {
    console.log(`[FoodConsumptionService] getWeeklyConsumption chamado para userId: ${userId}, startDate: ${startDate.toISOString()}, currentUserId: ${currentUserId}, currentUserRole: ${currentUserRole}`);
    
    // Buscar o Student pelo userId (pode ser User.id ou Student.id)
    let student = await this.prisma.student.findUnique({
      where: { userId },
      select: { id: true, userId: true, personalTrainerId: true, personalTrainer: { select: { userId: true } } },
    });

    // Se não encontrou por userId, tentar por Student.id
    if (!student) {
      student = await this.prisma.student.findUnique({
        where: { id: userId },
        select: { id: true, userId: true, personalTrainerId: true, personalTrainer: { select: { userId: true } } },
      });
    }

    if (!student) {
      throw new NotFoundException('Aluno não encontrado');
    }

    // Validação de acesso
    if (currentUserRole === 'ALUNO') {
      // ALUNO só pode ver seus próprios dados
      if (student.userId !== currentUserId) {
        throw new ForbiddenException('Você só pode acessar seus próprios dados de consumo');
      }
    } else if (currentUserRole === 'PERSONAL') {
      // PERSONAL só pode ver dados de seus alunos
      // Verificar se o aluno tem personalTrainer vinculado
      if (!student.personalTrainerId) {
        console.log(`[FoodConsumptionService] Aluno ${student.id} não tem personalTrainer vinculado`);
        throw new ForbiddenException('Este aluno não está vinculado a um personal trainer');
      }
      
      // Buscar o personal trainer para verificar se é o mesmo usuário
      const personalTrainer = await this.prisma.personalTrainer.findUnique({
        where: { id: student.personalTrainerId },
        select: { userId: true },
      });
      
      if (!personalTrainer) {
        console.log(`[FoodConsumptionService] Personal trainer não encontrado com id: ${student.personalTrainerId}`);
        throw new ForbiddenException('Personal trainer do aluno não encontrado');
      }
      
      if (personalTrainer.userId !== currentUserId) {
        console.log(`[FoodConsumptionService] Personal trainer não autorizado. Aluno personalTrainerId: ${student.personalTrainerId}, personalTrainer.userId: ${personalTrainer.userId}, currentUserId: ${currentUserId}`);
        throw new ForbiddenException('Você só pode acessar dados de consumo de seus alunos');
      }
      
      console.log(`[FoodConsumptionService] Acesso autorizado para personal trainer ${currentUserId} ver aluno ${student.id}`);
    }

    // Normalizar startDate para UTC (início do dia)
    const year = startDate.getUTCFullYear();
    const month = startDate.getUTCMonth();
    const day = startDate.getUTCDate();
    const normalizedStartDate = new Date(Date.UTC(year, month, day, 0, 0, 0, 0));
    
    // Calcular endDate (6 dias depois, fim do dia)
    const endDate = new Date(normalizedStartDate);
    endDate.setUTCDate(endDate.getUTCDate() + 6);
    endDate.setUTCHours(23, 59, 59, 999);

    console.log(`[FoodConsumptionService] Buscando consumos semanais entre ${normalizedStartDate.toISOString()} e ${endDate.toISOString()}`);

    const consumptions = await this.prisma.foodConsumption.findMany({
      where: {
        studentId: student.id,
        consumedAt: {
          gte: normalizedStartDate,
          lte: endDate,
        },
      },
      include: {
        food: true,
        meal: true,
      },
      orderBy: { consumedAt: 'asc' },
    });

    console.log(`[FoodConsumptionService] Encontrados ${consumptions.length} consumos na semana`);
    if (consumptions.length > 0) {
      consumptions.forEach((c, idx) => {
        console.log(`[FoodConsumptionService] Consumo ${idx + 1}: ${c.food.name}, data: ${c.consumedAt.toISOString()}`);
      });
    }

    // Agrupar por dia (usando UTC para garantir consistência)
    const dailyData: Record<string, any> = {};
    consumptions.forEach((consumption) => {
      // Extrair data no formato YYYY-MM-DD usando UTC
      const consumedDate = new Date(consumption.consumedAt);
      const year = consumedDate.getUTCFullYear();
      const month = String(consumedDate.getUTCMonth() + 1).padStart(2, '0');
      const day = String(consumedDate.getUTCDate()).padStart(2, '0');
      const dateKey = `${year}-${month}-${day}`;
      
      console.log(`[FoodConsumptionService] Agrupando consumo ${consumption.food.name} na data: ${dateKey} (consumedAt: ${consumption.consumedAt.toISOString()})`);
      
      if (!dailyData[dateKey]) {
        dailyData[dateKey] = {
          date: dateKey,
          consumptions: [],
          totals: { calories: 0, carbs: 0, proteins: 0, fats: 0 },
        };
      }

      const ratio = consumption.quantityInGrams / 100;
      dailyData[dateKey].consumptions.push(consumption);
      dailyData[dateKey].totals.calories += consumption.food.caloriesPer100g * ratio;
      dailyData[dateKey].totals.carbs += consumption.food.carbsPer100g * ratio;
      dailyData[dateKey].totals.proteins += consumption.food.proteinsPer100g * ratio;
      dailyData[dateKey].totals.fats += consumption.food.fatsPer100g * ratio;
    });

    // Arredondar totais
    Object.keys(dailyData).forEach((key) => {
      dailyData[key].totals = {
        calories: Math.round(dailyData[key].totals.calories * 10) / 10,
        carbs: Math.round(dailyData[key].totals.carbs * 10) / 10,
        proteins: Math.round(dailyData[key].totals.proteins * 10) / 10,
        fats: Math.round(dailyData[key].totals.fats * 10) / 10,
      };
    });

    // Retornar valores ordenados por data
    const sortedData = Object.values(dailyData).sort((a: any, b: any) => {
      return new Date(a.date).getTime() - new Date(b.date).getTime();
    });

    console.log(`[FoodConsumptionService] Retornando ${sortedData.length} dias de consumo semanal`);
    sortedData.forEach((day: any) => {
      console.log(`[FoodConsumptionService] Dia ${day.date}: ${day.consumptions.length} consumos, ${Math.round(day.totals.calories)} kcal`);
    });

    return sortedData;
  }

  private async updateAdherence(userId: string, date: Date) {
    console.log(`[FoodConsumptionService] updateAdherence chamado para userId: ${userId}, date: ${date.toISOString()}`);
    try {
      // Buscar o Student pelo userId
      const student = await this.prisma.student.findUnique({
        where: { userId },
        select: { id: true },
      });

      if (!student) {
        console.warn(`[FoodConsumptionService] Aluno não encontrado para userId: ${userId}`);
        return; // Aluno não encontrado, não atualizar aderência
      }

      console.log(`[FoodConsumptionService] Aluno encontrado: ${student.id}`);

      // Buscar plano ativo
      const plan = await this.prisma.nutritionPlan.findFirst({
        where: {
          studentId: student.id,
          isActive: true,
        },
        include: {
          planDays: true,
        },
      });

      if (!plan) return;

      // Verificar se o plano tem planDays
      if (!plan.planDays || plan.planDays.length === 0) {
        console.warn('Plano não tem planDays configurados');
        return;
      }

      // Obter consumo do dia
      let dailyConsumption;
      try {
        dailyConsumption = await this.getDailyConsumption(userId, date);
        console.log(`[FoodConsumptionService] Consumo do dia obtido:`, {
          calories: dailyConsumption.totals.calories,
          carbs: dailyConsumption.totals.carbs,
          proteins: dailyConsumption.totals.proteins,
          fats: dailyConsumption.totals.fats,
        });
      } catch (err: any) {
        // Se não conseguir buscar consumo (ex: aluno não encontrado), usar valores zerados
        console.warn(`[FoodConsumptionService] Erro ao buscar consumo do dia para atualizar aderência: ${err.message}`);
        dailyConsumption = {
          totals: {
            calories: 0,
            carbs: 0,
            proteins: 0,
            fats: 0,
          },
        };
      }

      // Obter metas do dia
      const dayOfWeek = date.getDay();
      const dayMap: Record<number, string> = {
        0: 'SUNDAY',
        1: 'MONDAY',
        2: 'TUESDAY',
        3: 'WEDNESDAY',
        4: 'THURSDAY',
        5: 'FRIDAY',
        6: 'SATURDAY',
      };
      const currentDay = dayMap[dayOfWeek];
      const planDay = plan.planDays.find((d) => d.dayOfWeek === currentDay) || plan.planDays[0];

      if (!planDay) {
        console.warn('Nenhum planDay encontrado para o plano');
        return; // Se não houver planDay, não atualizar aderência
      }

      // Calcular aderência
      const caloriesAdherence =
        planDay.dailyCalories > 0
          ? Math.min((dailyConsumption.totals.calories / planDay.dailyCalories) * 100, 100)
          : 0;
      const carbsAdherence =
        planDay.dailyCarbs > 0
          ? Math.min((dailyConsumption.totals.carbs / planDay.dailyCarbs) * 100, 100)
          : 0;
      const proteinsAdherence =
        planDay.dailyProteins > 0
          ? Math.min((dailyConsumption.totals.proteins / planDay.dailyProteins) * 100, 100)
          : 0;
      const fatsAdherence =
        planDay.dailyFats > 0
          ? Math.min((dailyConsumption.totals.fats / planDay.dailyFats) * 100, 100)
          : 0;

      const averageAdherence =
        (caloriesAdherence + carbsAdherence + proteinsAdherence + fatsAdherence) / 4;

      // Gerar alertas
      const alerts: string[] = [];
      if (dailyConsumption.totals.proteins < planDay.dailyProteins * 0.8) {
        alerts.push('Pouca proteína no dia');
      }
      if (dailyConsumption.totals.calories < planDay.dailyCalories * 0.7) {
        alerts.push('Caloria muito baixa');
      }
      if (dailyConsumption.totals.fats > planDay.dailyFats * 1.2) {
        alerts.push('Gordura muito alta');
      }

      // Salvar ou atualizar aderência
      // Normalizar a data para meia-noite UTC para evitar problemas de timezone
      const dateOnly = new Date(date);
      dateOnly.setUTCHours(0, 0, 0, 0);
      
      console.log(`[FoodConsumptionService] updateAdherence - date recebida: ${date.toISOString()}, dateOnly (UTC): ${dateOnly.toISOString()}`);

      const adherenceData = {
        caloriesConsumed: dailyConsumption.totals.calories,
        carbsConsumed: dailyConsumption.totals.carbs,
        proteinsConsumed: dailyConsumption.totals.proteins,
        fatsConsumed: dailyConsumption.totals.fats,
        adherencePercentage: averageAdherence,
        alerts: alerts.length > 0 ? JSON.stringify(alerts) : null,
      };

      console.log(`[FoodConsumptionService] Salvando/atualizando aderência para aluno ${student.id} na data ${dateOnly.toISOString().split('T')[0]}:`, adherenceData);

      await this.prisma.nutritionAdherence.upsert({
        where: {
          studentId_date: {
            studentId: student.id,
            date: dateOnly,
          },
        },
        update: adherenceData,
        create: {
          studentId: student.id,
          date: dateOnly,
          ...adherenceData,
        },
      });

      console.log(`[FoodConsumptionService] Aderência salva/atualizada com sucesso`);
    } catch (err: any) {
      // Logar erro mas não relançar (não é crítico para a remoção)
      console.error(`Erro ao atualizar aderência: ${err.message}`, err);
    }
  }

  async update(consumptionId: string, updateDto: UpdateFoodConsumptionDto, userId: string) {
    console.log(`[FoodConsumptionService] update chamado para consumptionId: ${consumptionId}, userId: ${userId}`);
    try {
      // Buscar o consumo
      const consumption = await this.prisma.foodConsumption.findUnique({
        where: { id: consumptionId },
        include: {
          student: {
            select: { userId: true },
          },
          food: true,
        },
      });

      if (!consumption) {
        throw new NotFoundException('Registro de consumo não encontrado');
      }

      // Verificar se o consumo pertence ao usuário
      if (consumption.student.userId !== userId) {
        throw new ForbiddenException('Você só pode editar seus próprios registros de consumo');
      }

      // Se foodId foi fornecido, verificar se o alimento existe
      if (updateDto.foodId) {
        const food = await this.foodsService.findOne(updateDto.foodId);
        if (!food) {
          throw new NotFoundException('Alimento não encontrado');
        }
      }

      // Se mealId foi fornecido, verificar se existe e pertence ao aluno
      if (updateDto.mealId) {
        const meal = await this.prisma.meal.findUnique({
          where: { id: updateDto.mealId },
          include: {
            nutritionPlan: {
              select: { studentId: true },
            },
          },
        });

        if (!meal) {
          throw new NotFoundException('Refeição não encontrada');
        }

        if (meal.nutritionPlan.studentId !== consumption.studentId) {
          throw new ForbiddenException('Esta refeição não pertence ao seu plano nutricional');
        }
      }

      // Salvar a data do consumo antes de atualizar (para recalcular aderência)
      const consumedDate = updateDto.consumedAt 
        ? new Date(updateDto.consumedAt)
        : new Date(consumption.consumedAt);

      // Atualizar o consumo
      const updatedConsumption = await this.prisma.foodConsumption.update({
        where: { id: consumptionId },
        data: {
          foodId: updateDto.foodId || consumption.foodId,
          quantityInGrams: updateDto.quantityInGrams ?? consumption.quantityInGrams,
          mealId: updateDto.mealId !== undefined ? updateDto.mealId : consumption.mealId,
          consumedAt: consumedDate,
          isExtra: updateDto.isExtra !== undefined ? updateDto.isExtra : consumption.isExtra,
          isFreeMeal: updateDto.isFreeMeal !== undefined ? updateDto.isFreeMeal : consumption.isFreeMeal,
        },
        include: {
          food: true,
          meal: true,
        },
      });

      console.log(`[FoodConsumptionService] Registro de consumo ${consumptionId} atualizado. Recalculando aderência para ${userId} em ${consumedDate.toISOString()}`);
      
      // Recalcular aderência do dia (tanto da data antiga quanto da nova, se mudou)
      await this.updateAdherence(userId, consumedDate);
      if (consumedDate.toISOString().split('T')[0] !== consumption.consumedAt.toISOString().split('T')[0]) {
        // Se a data mudou, também atualizar a aderência do dia antigo
        await this.updateAdherence(userId, new Date(consumption.consumedAt));
      }
      
      console.log(`[FoodConsumptionService] Aderência recalculada após atualização de ${consumptionId}`);

      return updatedConsumption;
    } catch (error: any) {
      console.error(`[FoodConsumptionService] Erro ao atualizar consumo ${consumptionId}: ${error.message}`, error);
      if (error instanceof NotFoundException || error instanceof ForbiddenException) {
        throw error;
      }
      throw new Error(`Erro ao atualizar registro de consumo: ${error.message}`);
    }
  }

  async remove(consumptionId: string, userId: string) {
    try {
      // Buscar o consumo
      const consumption = await this.prisma.foodConsumption.findUnique({
        where: { id: consumptionId },
        include: {
          student: {
            select: { userId: true },
          },
        },
      });

      if (!consumption) {
        throw new NotFoundException('Registro de consumo não encontrado');
      }

      // Verificar se o consumo tem student associado
      if (!consumption.student) {
        throw new NotFoundException('Aluno associado ao consumo não encontrado');
      }

      // Verificar se o consumo pertence ao usuário
      if (consumption.student.userId !== userId) {
        throw new ForbiddenException('Você só pode remover seus próprios registros de consumo');
      }

      // Salvar a data do consumo antes de deletar (para recalcular aderência)
      const consumedDate = new Date(consumption.consumedAt);

      // Deletar o consumo
      await this.prisma.foodConsumption.delete({
        where: { id: consumptionId },
      });

      // Recalcular aderência do dia (pode falhar se não houver mais consumos, mas não é crítico)
      try {
        await this.updateAdherence(userId, consumedDate);
      } catch (err) {
        // Se falhar a atualização de aderência, logar mas não falhar a remoção
        console.error(`Erro ao atualizar aderência após remover consumo: ${err.message}`);
        // Continuar mesmo se falhar, pois o consumo já foi removido
      }

      return { message: 'Registro de consumo removido com sucesso' };
    } catch (error: any) {
      // Re-throw erros conhecidos (NotFoundException, ForbiddenException)
      if (error instanceof NotFoundException || error instanceof ForbiddenException) {
        throw error;
      }
      // Logar erro desconhecido e relançar como erro genérico
      console.error('Erro ao remover consumo:', error);
      throw new Error(`Erro ao remover registro de consumo: ${error.message}`);
    }
  }
}

