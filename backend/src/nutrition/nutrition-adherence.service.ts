import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FoodConsumptionService } from './food-consumption.service';

@Injectable()
export class NutritionAdherenceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly foodConsumptionService: FoodConsumptionService,
  ) {}

  async getDailyAdherence(studentId: string, date: Date, currentUserId: string, currentUserRole: string) {
    // O studentId pode ser userId ou Student.id - tentar ambos
    let student = await this.prisma.student.findUnique({
      where: { id: studentId },
      select: { id: true, userId: true, personalTrainer: { select: { userId: true } } },
    });

    // Se não encontrou pelo Student.id, tentar pelo userId
    if (!student) {
      student = await this.prisma.student.findUnique({
        where: { userId: studentId },
        select: { id: true, userId: true, personalTrainer: { select: { userId: true } } },
      });
    }

    if (!student) {
      throw new NotFoundException('Aluno não encontrado');
    }

    // Verificar acesso
    if (currentUserRole === 'ALUNO' && student.userId !== currentUserId) {
      throw new ForbiddenException('Você só pode acessar sua própria aderência');
    }

    // Se for personal, verificar se o aluno está vinculado
    if (currentUserRole === 'PERSONAL') {
      if (student.personalTrainer?.userId !== currentUserId) {
        throw new ForbiddenException('Você só pode acessar aderência de seus alunos');
      }
    }

    // Normalizar a data para meia-noite UTC para evitar problemas de timezone
    const dateOnly = new Date(date);
    dateOnly.setUTCHours(0, 0, 0, 0);
    
    console.log(`[NutritionAdherenceService] getDailyAdherence - date recebida: ${date.toISOString()}, dateOnly (UTC): ${dateOnly.toISOString()}`);

    // Buscar aderência
    const adherence = await this.prisma.nutritionAdherence.findUnique({
      where: {
        studentId_date: {
          studentId: student.id, // Usar Student.id, não userId
          date: dateOnly,
        },
      },
    });

    // Buscar plano ativo para obter as metas
    let planDay = null;
    try {
      const plan = await this.prisma.nutritionPlan.findFirst({
        where: {
          studentId: student.id,
          isActive: true,
        },
        include: {
          planDays: true,
        },
      });

      if (plan) {
        // Obter dia da semana (0 = domingo, 1 = segunda, etc.)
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
        planDay = plan.planDays.find((d) => d.dayOfWeek === currentDay) || plan.planDays[0];
      }
    } catch (err) {
      // Se não houver plano, usar valores padrão
      console.warn(`[NutritionAdherenceService] Erro ao buscar plano ativo para aluno ${student.id}: ${err.message}`);
    }

    // Se não há aderência, retornar estrutura com zeros
    if (!adherence) {
      const targetCalories = planDay?.dailyCalories || 0;
      const targetCarbs = planDay?.dailyCarbs || 0;
      const targetProteins = planDay?.dailyProteins || 0;
      const targetFats = planDay?.dailyFats || 0;

      console.log(`[NutritionAdherenceService] Nenhuma aderência encontrada para aluno ${student.id} na data ${dateOnly.toISOString().split('T')[0]}`);
      console.log(`[NutritionAdherenceService] Retornando valores zerados com metas:`, {
        calories: targetCalories,
        carbs: targetCarbs,
        proteins: targetProteins,
        fats: targetFats,
      });

      return {
        date: dateOnly.toISOString().split('T')[0],
        adherence: 0,
        calories: {
          consumed: 0,
          target: targetCalories,
        },
        macros: {
          protein: {
            consumed: 0,
            target: targetProteins,
          },
          carbs: {
            consumed: 0,
            target: targetCarbs,
          },
          fats: {
            consumed: 0,
            target: targetFats,
          },
        },
        alerts: [],
      };
    }

    // Se há aderência, retornar estrutura completa
    const targetCalories = planDay?.dailyCalories || 0;
    const targetCarbs = planDay?.dailyCarbs || 0;
    const targetProteins = planDay?.dailyProteins || 0;
    const targetFats = planDay?.dailyFats || 0;

    const result = {
      date: adherence.date.toISOString().split('T')[0],
      adherence: adherence.adherencePercentage,
      calories: {
        consumed: adherence.caloriesConsumed,
        target: targetCalories,
      },
      macros: {
        protein: {
          consumed: adherence.proteinsConsumed,
          target: targetProteins,
        },
        carbs: {
          consumed: adherence.carbsConsumed,
          target: targetCarbs,
        },
        fats: {
          consumed: adherence.fatsConsumed,
          target: targetFats,
        },
      },
      alerts: adherence.alerts ? JSON.parse(adherence.alerts as any) : [],
    };

    console.log(`[NutritionAdherenceService] Aderência encontrada para aluno ${student.id}:`, {
      caloriesConsumed: adherence.caloriesConsumed,
      caloriesTarget: targetCalories,
      proteinsConsumed: adherence.proteinsConsumed,
      proteinsTarget: targetProteins,
      adherencePercentage: adherence.adherencePercentage,
    });

    return result;
  }

  async getWeeklyAdherence(studentId: string, startDate: Date, currentUserId: string, currentUserRole: string) {
    // O studentId pode ser userId ou Student.id - tentar ambos
    let student = await this.prisma.student.findUnique({
      where: { id: studentId },
      select: { id: true, userId: true, personalTrainer: { select: { userId: true } } },
    });

    // Se não encontrou pelo Student.id, tentar pelo userId
    if (!student) {
      student = await this.prisma.student.findUnique({
        where: { userId: studentId },
        select: { id: true, userId: true, personalTrainer: { select: { userId: true } } },
      });
    }

    if (!student) {
      throw new NotFoundException('Aluno não encontrado');
    }

    // Verificar acesso
    if (currentUserRole === 'ALUNO' && student.userId !== currentUserId) {
      throw new ForbiddenException('Você só pode acessar sua própria aderência');
    }

    // Se for personal, verificar se o aluno está vinculado
    if (currentUserRole === 'PERSONAL') {
      if (student.personalTrainer?.userId !== currentUserId) {
        throw new ForbiddenException('Você só pode acessar aderência de seus alunos');
      }
    }

    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 6);

    const adherences = await this.prisma.nutritionAdherence.findMany({
      where: {
        studentId: student.id, // Usar Student.id, não userId
        date: {
          gte: startDate,
          lte: endDate,
        },
      },
      orderBy: { date: 'asc' },
    });

    return adherences.map((a) => ({
      ...a,
      alerts: a.alerts ? JSON.parse(a.alerts as any) : [],
    }));
  }

  async getAnalysis(studentId: string, currentUserId: string, currentUserRole: string) {
    // O studentId pode ser userId ou Student.id - tentar ambos
    let student = await this.prisma.student.findUnique({
      where: { id: studentId },
      select: { 
        id: true, 
        userId: true,
        personalTrainer: { select: { userId: true } } 
      },
    });

    // Se não encontrou pelo Student.id, tentar pelo userId
    if (!student) {
      student = await this.prisma.student.findUnique({
        where: { userId: studentId },
        select: { 
          id: true, 
          userId: true,
          personalTrainer: { select: { userId: true } } 
        },
      });
    }

    if (!student) {
      throw new NotFoundException('Aluno não encontrado');
    }

    // Verificar acesso
    if (currentUserRole === 'PERSONAL') {
      if (student.personalTrainer?.userId !== currentUserId) {
        throw new ForbiddenException('Você só pode acessar análise de seus alunos');
      }
    } else if (currentUserRole !== 'ADMIN') {
      throw new ForbiddenException('Apenas personal trainers podem acessar análises');
    }

    // Buscar plano ativo (usar Student.id para buscar o plano)
    const plan = await this.prisma.nutritionPlan.findFirst({
      where: {
        studentId: student.id, // NutritionPlan.studentId referencia Student.id
        isActive: true,
      },
      include: {
        planDays: true,
      },
    });

    if (!plan) {
      // Retornar estrutura vazia em vez de erro 404 para melhor UX
      return {
        plan: null,
        period: {
          startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          endDate: new Date().toISOString().split('T')[0],
          totalDays: 0,
        },
        averages: {
          calories: 0,
          proteins: 0,
          adherence: 0,
        },
        performance: {
          daysInTarget: 0,
          daysOutOfTarget: 0,
          adherenceRate: 0,
        },
        dailyData: [],
        hasActivePlan: false,
      };
    }

    // Buscar aderência dos últimos 30 dias (usar Student.id)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    thirtyDaysAgo.setUTCHours(0, 0, 0, 0);

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    // Buscar aderências salvas
    const savedAdherences = await this.prisma.nutritionAdherence.findMany({
      where: {
        studentId: student.id, // Usar Student.id, não userId
        date: {
          gte: thirtyDaysAgo,
          lt: today, // Não incluir hoje, vamos recalcular
        },
      },
      orderBy: { date: 'asc' },
    });

    // Recalcular aderência do dia atual em tempo real
    let todayAdherence = null;
    try {
      // Para recalcular, usar o userId do aluno e permitir acesso do personal
      const todayConsumption = await this.foodConsumptionService.getDailyConsumption(
        student.userId,
        today,
        currentUserId, // Pode ser personal ou aluno
        currentUserRole, // Pode ser PERSONAL ou ALUNO
      );
      
      console.log(`[NutritionAdherenceService] Consumo de hoje recalculado:`, {
        calories: todayConsumption.totals.calories,
        proteins: todayConsumption.totals.proteins,
        carbs: todayConsumption.totals.carbs,
        fats: todayConsumption.totals.fats,
      });

      // Buscar metas do dia de hoje
      const dayOfWeek = today.getDay();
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

      if (planDay) {
        const caloriesAdherence = planDay.dailyCalories > 0
          ? Math.min((todayConsumption.totals.calories / planDay.dailyCalories) * 100, 100)
          : 0;
        const carbsAdherence = planDay.dailyCarbs > 0
          ? Math.min((todayConsumption.totals.carbs / planDay.dailyCarbs) * 100, 100)
          : 0;
        const proteinsAdherence = planDay.dailyProteins > 0
          ? Math.min((todayConsumption.totals.proteins / planDay.dailyProteins) * 100, 100)
          : 0;
        const fatsAdherence = planDay.dailyFats > 0
          ? Math.min((todayConsumption.totals.fats / planDay.dailyFats) * 100, 100)
          : 0;

        const averageAdherence = (caloriesAdherence + carbsAdherence + proteinsAdherence + fatsAdherence) / 4;

        // Gerar alertas
        const alerts: string[] = [];
        if (todayConsumption.totals.proteins < planDay.dailyProteins * 0.8) {
          alerts.push('Pouca proteína no dia');
        }
        if (todayConsumption.totals.calories < planDay.dailyCalories * 0.7) {
          alerts.push('Caloria muito baixa');
        }
        if (todayConsumption.totals.fats > planDay.dailyFats * 1.2) {
          alerts.push('Gordura muito alta');
        }

        todayAdherence = {
          date: today.toISOString().split('T')[0],
          caloriesConsumed: todayConsumption.totals.calories,
          proteinsConsumed: todayConsumption.totals.proteins,
          carbsConsumed: todayConsumption.totals.carbs,
          fatsConsumed: todayConsumption.totals.fats,
          adherencePercentage: averageAdherence,
          alerts,
        };

        console.log(`[NutritionAdherenceService] Aderência de hoje recalculada:`, todayAdherence);
      }
    } catch (err: any) {
      console.error(`[NutritionAdherenceService] Erro ao recalcular aderência de hoje:`, {
        message: err.message,
        stack: err.stack,
        studentUserId: student.userId,
        currentUserId,
        currentUserRole,
      });
      // Se houver erro ao recalcular, não incluir hoje na análise
      // Os dados históricos ainda serão mostrados
    }

    // Combinar aderências salvas com a de hoje (se calculada)
    const allAdherences = todayAdherence
      ? [...savedAdherences, todayAdherence]
      : savedAdherences;

    // Calcular médias
    const avgCalories = allAdherences.reduce((acc, a) => acc + a.caloriesConsumed, 0) / allAdherences.length || 0;
    const avgProteins = allAdherences.reduce((acc, a) => acc + a.proteinsConsumed, 0) / allAdherences.length || 0;
    const avgCarbs = allAdherences.reduce((acc, a) => acc + (a.carbsConsumed || 0), 0) / allAdherences.length || 0;
    const avgFats = allAdherences.reduce((acc, a) => acc + (a.fatsConsumed || 0), 0) / allAdherences.length || 0;
    const avgAdherence = allAdherences.reduce((acc, a) => acc + a.adherencePercentage, 0) / allAdherences.length || 0;

    // Dias dentro/fora da meta
    const daysInTarget = allAdherences.filter((a) => a.adherencePercentage >= 80).length;
    const daysOutOfTarget = allAdherences.length - daysInTarget;

    return {
      plan,
      period: {
        startDate: thirtyDaysAgo.toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
        totalDays: allAdherences.length,
      },
      averages: {
        calories: Math.round(avgCalories * 10) / 10,
        proteins: Math.round(avgProteins * 10) / 10,
        carbs: Math.round(avgCarbs * 10) / 10,
        fats: Math.round(avgFats * 10) / 10,
        adherence: Math.round(avgAdherence * 10) / 10,
      },
      performance: {
        daysInTarget,
        daysOutOfTarget,
        adherenceRate: allAdherences.length > 0 ? (daysInTarget / allAdherences.length) * 100 : 0,
      },
      dailyData: allAdherences.map((a) => ({
        date: a.date instanceof Date ? a.date.toISOString().split('T')[0] : a.date,
        caloriesConsumed: a.caloriesConsumed,
        proteinsConsumed: a.proteinsConsumed,
        carbsConsumed: a.carbsConsumed || 0,
        fatsConsumed: a.fatsConsumed || 0,
        adherencePercentage: a.adherencePercentage,
        alerts: Array.isArray(a.alerts) ? a.alerts : (a.alerts ? JSON.parse(a.alerts as any) : []),
      })),
      hasActivePlan: true,
    };
  }
}




