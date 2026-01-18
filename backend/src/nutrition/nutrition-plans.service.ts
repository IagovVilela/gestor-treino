import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { NutritionPlansRepository } from './nutrition-plans.repository';
import { CreateNutritionPlanDto } from './dto/create-nutrition-plan.dto';
import { UpdateNutritionPlanDto } from './dto/update-nutrition-plan.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NutritionPlansService {
  private notificationsService: any;

  constructor(
    private readonly nutritionPlansRepository: NutritionPlansRepository,
    private readonly prisma: PrismaService,
  ) {}

  // Método para injetar o serviço de notificações (chamado pelo módulo)
  setNotificationsService(service: any) {
    this.notificationsService = service;
  }

  async create(createPlanDto: CreateNutritionPlanDto, personalTrainerId: string) {
    // Verificar se o personal trainer existe
    const personal = await this.prisma.personalTrainer.findUnique({
      where: { userId: personalTrainerId },
    });

    if (!personal) {
      throw new NotFoundException('Personal trainer não encontrado');
    }

    // Verificar se o aluno existe e está vinculado ao personal
    const student = await this.prisma.student.findUnique({
      where: { userId: createPlanDto.studentId },
      include: {
        personalTrainer: true,
      },
    });

    if (!student) {
      throw new NotFoundException('Aluno não encontrado');
    }

    if (student.personalTrainerId !== personal.id) {
      throw new ForbiddenException('Aluno não está vinculado a este personal trainer');
    }

    // Desativar planos anteriores do aluno
    await this.prisma.nutritionPlan.updateMany({
      where: {
        studentId: student.id, // NutritionPlan.studentId referencia Student.id
        isActive: true,
      },
      data: {
        isActive: false,
      },
    });

    // Criar plano nutricional com dias e refeições
    const planData = {
      name: createPlanDto.name || null,
      student: { connect: { id: student.id } }, // Conectar pelo Student.id
      personalTrainer: { connect: { userId: personalTrainerId } },
      dailyCalories: createPlanDto.planDays[0]?.dailyCalories || 0,
      dailyCarbs: createPlanDto.planDays[0]?.dailyCarbs || 0,
      dailyProteins: createPlanDto.planDays[0]?.dailyProteins || 0,
      dailyFats: createPlanDto.planDays[0]?.dailyFats || 0,
      startDate: new Date(createPlanDto.startDate),
      endDate: createPlanDto.endDate ? new Date(createPlanDto.endDate) : null,
      planDays: {
        create: createPlanDto.planDays.map((day) => ({
          dayOfWeek: day.dayOfWeek as any,
          dailyCalories: day.dailyCalories,
          dailyCarbs: day.dailyCarbs,
          dailyProteins: day.dailyProteins,
          dailyFats: day.dailyFats,
        })),
      },
      meals: createPlanDto.meals
        ? {
            create: createPlanDto.meals.map((meal) => ({
              name: meal.name,
              mealOrder: meal.mealOrder,
              time: meal.time,
              dayOfWeek: meal.dayOfWeek ? (meal.dayOfWeek as any) : null,
              mealFoods: {
                create: meal.foods.map((food) => ({
                  food: { connect: { id: food.foodId } },
                  quantityInGrams: food.quantityInGrams,
                })),
              },
            })),
          }
        : undefined,
    };

    return this.nutritionPlansRepository.create(planData);
  }

  async findAll(filters?: {
    studentId?: string;
    personalTrainerId?: string;
    isActive?: boolean;
  }) {
    // Se personalTrainerId foi passado como userId, precisamos converter
    let processedFilters = { ...filters };
    
    if (filters?.personalTrainerId) {
      // Verificar se é userId ou personalTrainerId
      const personalTrainer = await this.prisma.personalTrainer.findUnique({
        where: { userId: filters.personalTrainerId },
        select: { id: true },
      });
      
      if (personalTrainer) {
        // É userId, converter para personalTrainerId
        processedFilters.personalTrainerId = personalTrainer.id;
      }
      // Se não encontrou, pode ser que já seja personalTrainerId, deixar como está
    }
    
    return this.nutritionPlansRepository.findAll(processedFilters);
  }

  async findOne(id: string, currentUserId: string, currentUserRole: string) {
    const plan = await this.nutritionPlansRepository.findById(id);
    if (!plan) {
      throw new NotFoundException('Plano nutricional não encontrado');
    }

    // Verificar acesso
    if (currentUserRole === 'ALUNO' && plan.student.userId !== currentUserId) {
      throw new ForbiddenException('Você só pode acessar seus próprios planos');
    }

    if (currentUserRole === 'PERSONAL' && plan.personalTrainer.userId !== currentUserId) {
      throw new ForbiddenException('Você só pode acessar planos de seus alunos');
    }

    return plan;
  }

  async findActiveByStudent(studentId: string, currentUserId: string, currentUserRole: string) {
    // Verificar acesso
    if (currentUserRole === 'ALUNO' && studentId !== currentUserId) {
      throw new ForbiddenException('Você só pode acessar seu próprio plano');
    }

    // O studentId passado é o userId, precisamos buscar o Student para pegar o ID correto
    const student = await this.prisma.student.findUnique({
      where: { userId: studentId },
      select: { id: true, personalTrainer: { select: { userId: true } } },
    });

    if (!student) {
      throw new NotFoundException('Aluno não encontrado');
    }

    const plan = await this.nutritionPlansRepository.findActiveByStudent(student.id); // Usar Student.id
    if (!plan) {
      throw new NotFoundException('Nenhum plano nutricional ativo encontrado');
    }

    // Se for personal, verificar se o aluno está vinculado
    if (currentUserRole === 'PERSONAL') {
      if (student.personalTrainer?.userId !== currentUserId) {
        throw new ForbiddenException('Você só pode acessar planos de seus alunos');
      }
    }

    // Garantir que o plano tenha um nome (fallback)
    if (!plan.name) {
      plan.name = `Plano Nutricional - ${new Date(plan.startDate).toLocaleDateString('pt-BR')}`;
    }

    return plan;
  }

  async getPlanForDay(studentId: string, date: Date) {
    // O studentId passado é o userId, precisamos buscar o Student para pegar o ID correto
    const student = await this.prisma.student.findUnique({
      where: { userId: studentId },
      select: { id: true },
    });

    if (!student) {
      throw new NotFoundException('Aluno não encontrado');
    }

    const plan = await this.nutritionPlansRepository.findActiveByStudent(student.id);
    if (!plan) {
      throw new NotFoundException('Nenhum plano nutricional ativo encontrado');
    }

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

    const planDay = plan.planDays.find((d) => d.dayOfWeek === currentDay);
    const meals = plan.meals.filter(
      (m) => !m.dayOfWeek || m.dayOfWeek === currentDay,
    );

    return {
      plan,
      planDay: planDay || plan.planDays[0], // Fallback para primeiro dia se não encontrar
      meals,
    };
  }

  async update(id: string, updatePlanDto: UpdateNutritionPlanDto, currentUserId: string, currentUserRole: string) {
    const plan = await this.nutritionPlansRepository.findById(id);
    if (!plan) {
      throw new NotFoundException('Plano nutricional não encontrado');
    }

    // Apenas personal trainer pode editar
    if (currentUserRole !== 'PERSONAL' && currentUserRole !== 'ADMIN') {
      throw new ForbiddenException('Apenas personal trainers podem editar planos');
    }

    if (currentUserRole === 'PERSONAL' && plan.personalTrainer.userId !== currentUserId) {
      throw new ForbiddenException('Você só pode editar planos de seus alunos');
    }

    // TODO: Implementar lógica de atualização completa
    const updateData: any = {};
    if (updatePlanDto.startDate) updateData.startDate = new Date(updatePlanDto.startDate);
    if (updatePlanDto.endDate !== undefined)
      updateData.endDate = updatePlanDto.endDate ? new Date(updatePlanDto.endDate) : null;

    const updatedPlan = await this.nutritionPlansRepository.update(id, updateData);

    // Notificar o aluno sobre a alteração
    if (this.notificationsService && plan.student.userId) {
      try {
        await this.notificationsService.create({
          userId: plan.student.userId,
          type: 'CHANGE',
          title: 'Plano Nutricional Atualizado',
          message: `Seu personal trainer atualizou seu plano nutricional "${plan.name || 'Plano Nutricional'}"`,
        });
      } catch (error) {
        console.error('Erro ao criar notificação de alteração de plano nutricional:', error);
      }
    }

    return updatedPlan;
  }

  async remove(id: string, currentUserId: string, currentUserRole: string) {
    const plan = await this.nutritionPlansRepository.findById(id);
    if (!plan) {
      throw new NotFoundException('Plano nutricional não encontrado');
    }

    // Apenas personal trainer ou admin pode deletar
    if (currentUserRole !== 'PERSONAL' && currentUserRole !== 'ADMIN') {
      throw new ForbiddenException('Apenas personal trainers podem deletar planos');
    }

    if (currentUserRole === 'PERSONAL' && plan.personalTrainer.userId !== currentUserId) {
      throw new ForbiddenException('Você só pode deletar planos de seus alunos');
    }

    return this.nutritionPlansRepository.delete(id);
  }
}




