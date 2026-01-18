import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UsersRepository } from './users.repository';
import { CreateUserDto } from './dto/create-user.dto';
import { CreateUserByAdminDto } from './dto/create-user-by-admin.dto';
import { CreateStudentByPersonalDto } from './dto/create-student-by-personal.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PrismaService } from '../prisma/prisma.service';
import { DayOfWeek } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly prisma: PrismaService,
  ) {}

  async create(createUserDto: CreateUserDto) {
    return this.usersRepository.create(createUserDto);
  }

  async createByAdmin(createUserDto: CreateUserByAdminDto) {
    // Verificar se email já existe
    const existingUser = await this.usersRepository.findByEmail(
      createUserDto.email.toLowerCase().trim(),
    );
    if (existingUser) {
      throw new ConflictException({
        message: 'Este email já está cadastrado',
        error: 'Email already registered',
        statusCode: 409,
      });
    }

    // Hash da senha
    const hashedPassword = await bcrypt.hash(createUserDto.password, 10);

    // Criar usuário
    const user = await this.usersRepository.create({
      ...createUserDto,
      email: createUserDto.email.toLowerCase().trim(),
      password: hashedPassword,
    });

    // Se for ALUNO, criar perfil de Student automaticamente
    if (createUserDto.role === 'ALUNO') {
      await this.prisma.student.create({
        data: {
          userId: user.id,
        },
      });
    }

    // Se for PERSONAL, criar perfil de PersonalTrainer automaticamente
    if (createUserDto.role === 'PERSONAL') {
      await this.prisma.personalTrainer.create({
        data: {
          userId: user.id,
        },
      });
    }

    return user;
  }

  async createStudentByPersonal(
    createStudentDto: CreateStudentByPersonalDto,
    personalTrainerId: string,
  ) {
    // Verificar se email já existe
    const existingUser = await this.usersRepository.findByEmail(
      createStudentDto.email.toLowerCase().trim(),
    );
    if (existingUser) {
      throw new ConflictException({
        message: 'Este email já está cadastrado',
        error: 'Email already registered',
        statusCode: 409,
      });
    }

    // Hash da senha
    const hashedPassword = await bcrypt.hash(createStudentDto.password, 10);

    // Criar usuário com role ALUNO
    const user = await this.usersRepository.create({
      ...createStudentDto,
      email: createStudentDto.email.toLowerCase().trim(),
      password: hashedPassword,
      role: 'ALUNO',
    });

    // Criar perfil de Student vinculado ao personal trainer
    await this.prisma.student.create({
      data: {
        userId: user.id,
        personalTrainerId: personalTrainerId,
      },
    });

    return user;
  }

  async findAll() {
    return this.usersRepository.findAll();
  }

  async findById(id: string) {
    const user = await this.usersRepository.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async findByEmail(email: string) {
    return this.usersRepository.findByEmail(email);
  }

  async update(id: string, updateUserDto: UpdateUserDto) {
    await this.findById(id); // Check if user exists
    return this.usersRepository.update(id, updateUserDto);
  }

  async remove(id: string) {
    await this.findById(id); // Check if user exists
    return this.usersRepository.remove(id);
  }

  async getStats() {
    return this.usersRepository.getStats();
  }

  async getDashboardStats(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { student: true },
    });

    if (!user || !user.student) {
      throw new NotFoundException('Student profile not found');
    }

    const studentId = user.student.id;
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0 = Domingo, 1 = Segunda, etc.
    const dayNames: DayOfWeek[] = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
    const currentDayOfWeek = dayNames[dayOfWeek];

    // 1. Treinos de hoje
    const todayWorkouts = await this.prisma.workout.findMany({
      where: {
        studentId,
        isActive: true,
        workoutDays: {
          some: {
            dayOfWeek: currentDayOfWeek,
          },
        },
      },
      include: {
        workoutDays: {
          where: {
            dayOfWeek: currentDayOfWeek,
          },
        },
      },
    });

    // 2. Treinos concluídos este mês
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const workoutsCompletedThisMonth = await this.prisma.workoutExecution.count({
      where: {
        studentId,
        executedAt: {
          gte: firstDayOfMonth,
        },
      },
    });

    // 3. Aderência nutricional da última semana
    const oneWeekAgo = new Date(today);
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    
    const nutritionAdherence = await this.prisma.nutritionAdherence.findMany({
      where: {
        studentId,
        date: {
          gte: oneWeekAgo,
          lte: today,
        },
      },
      select: {
        adherencePercentage: true,
      },
    });

    const avgAdherence = nutritionAdherence.length > 0
      ? nutritionAdherence.reduce((sum, n) => sum + (n.adherencePercentage || 0), 0) / nutritionAdherence.length
      : 0;

    // 4. Evolução de peso (último mês)
    const oneMonthAgo = new Date(today);
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

    const recentEvolutions = await this.prisma.physicalEvolution.findMany({
      where: {
        studentId,
        recordedAt: {
          gte: oneMonthAgo,
        },
      },
      orderBy: { recordedAt: 'asc' },
      select: {
        weight: true,
        recordedAt: true,
      },
    });

    let weightEvolution = '+0kg';
    if (recentEvolutions.length >= 2) {
      const firstWeight = recentEvolutions[0].weight;
      const lastWeight = recentEvolutions[recentEvolutions.length - 1].weight;
      if (firstWeight && lastWeight) {
        const diff = lastWeight - firstWeight;
        weightEvolution = diff >= 0 ? `+${diff.toFixed(1)}kg` : `${diff.toFixed(1)}kg`;
      }
    }

    // 5. Peso atual
    const latestEvolution = await this.prisma.physicalEvolution.findFirst({
      where: { studentId },
      orderBy: { recordedAt: 'desc' },
      select: { weight: true },
    });

    // 6. Dados históricos para gráficos (últimos 30 dias)
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Evolução de peso (últimos 30 dias)
    const weightHistory = await this.prisma.physicalEvolution.findMany({
      where: {
        studentId,
        recordedAt: {
          gte: thirtyDaysAgo,
        },
        weight: {
          not: null,
        },
      },
      orderBy: { recordedAt: 'asc' },
      select: {
        weight: true,
        recordedAt: true,
      },
    });

    const weightChartData = weightHistory.map((e) => ({
      date: new Date(e.recordedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }),
      weight: e.weight,
    }));

    // Aderência nutricional (últimos 30 dias)
    const adherenceHistory = await this.prisma.nutritionAdherence.findMany({
      where: {
        studentId,
        date: {
          gte: thirtyDaysAgo,
        },
      },
      orderBy: { date: 'asc' },
      select: {
        adherencePercentage: true,
        date: true,
      },
    });

    const adherenceChartData = adherenceHistory.map((a) => ({
      date: new Date(a.date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }),
      adherence: Math.round(a.adherencePercentage || 0),
    }));

    return {
      workoutsToday: todayWorkouts.length,
      workoutsCompletedThisMonth,
      nutritionAdherenceLastWeek: Math.round(avgAdherence * 10) / 10,
      weightEvolutionLastMonth: weightEvolution,
      todayWorkoutName: todayWorkouts[0]?.name,
      todayWorkoutId: todayWorkouts[0]?.id,
      currentWeight: latestEvolution?.weight,
      weightChartData,
      adherenceChartData,
    };
  }

  async getPersonalDashboardStats(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { personalTrainer: true },
    });

    if (!user || !user.personalTrainer) {
      throw new NotFoundException('Personal trainer profile not found');
    }

    const personalTrainerId = user.personalTrainer.id;

    // 1. Total de alunos
    const totalStudents = await this.prisma.student.count({
      where: { personalTrainerId },
    });

    // 2. Treinos ativos
    const activeWorkouts = await this.prisma.workout.count({
      where: {
        personalTrainerId,
        isActive: true,
      },
    });

    // 3. Planos nutricionais ativos
    const activeNutritionPlans = await this.prisma.nutritionPlan.count({
      where: {
        personalTrainerId,
        isActive: true,
      },
    });

    // 4. Taxa média de aderência (última semana de todos os alunos)
    const oneWeekAgoAdherence = new Date();
    oneWeekAgoAdherence.setDate(oneWeekAgoAdherence.getDate() - 7);

    const students = await this.prisma.student.findMany({
      where: { personalTrainerId },
      select: { id: true },
    });

    const studentIds = students.map(s => s.id);
    
    const nutritionAdherence = await this.prisma.nutritionAdherence.findMany({
      where: {
        studentId: { in: studentIds },
        date: {
          gte: oneWeekAgoAdherence,
        },
      },
      select: {
        adherencePercentage: true,
      },
    });

    const averageAdherenceRate = nutritionAdherence.length > 0
      ? nutritionAdherence.reduce((sum, n) => sum + (n.adherencePercentage || 0), 0) / nutritionAdherence.length
      : 0;

    // 5. Alunos com baixa aderência (< 70%)
    const studentsWithLowAdherence = await this.prisma.nutritionAdherence.groupBy({
      by: ['studentId'],
      where: {
        studentId: { in: studentIds },
        date: {
          gte: oneWeekAgoAdherence,
        },
        adherencePercentage: {
          lt: 70,
        },
      },
    });

    // 6. Feedbacks pendentes (treinos executados sem feedback)
    // Buscar todos os workouts dos alunos deste personal
    const workouts = await this.prisma.workout.findMany({
      where: {
        personalTrainerId,
      },
      select: {
        id: true,
      },
    });

    const workoutIds = workouts.map((w) => w.id);

    // Buscar execuções recentes (últimos 7 dias) para verificar se há treinos executados
    const oneWeekAgoFeedback = new Date();
    oneWeekAgoFeedback.setDate(oneWeekAgoFeedback.getDate() - 7);

    const recentExecutions = await this.prisma.workoutExecution.findMany({
      where: {
        student: {
          personalTrainerId,
        },
        executedAt: {
          gte: oneWeekAgoFeedback,
        },
      },
      include: {
        workoutExercise: {
          include: {
            workoutDay: {
              select: {
                workoutId: true,
              },
            },
          },
        },
        student: {
          select: {
            id: true,
          },
        },
      },
    });

    // Obter pares únicos de (workoutId, studentId) que foram executados
    const executedPairs = new Set(
      recentExecutions.map(
        (e) => `${e.workoutExercise.workoutDay.workoutId}-${e.student.id}`,
      ),
    );

    // Buscar feedbacks existentes
    const existingFeedbacks = await this.prisma.workoutFeedback.findMany({
      where: {
        workoutId: { in: workoutIds },
        student: {
          personalTrainerId,
        },
        createdAt: {
          gte: oneWeekAgoFeedback,
        },
      },
      select: {
        workoutId: true,
        studentId: true,
      },
    });

    // Criar conjunto de workouts com feedback
    const feedbackPairs = new Set(
      existingFeedbacks.map((f) => `${f.workoutId}-${f.studentId}`),
    );

    // Contar pares executados sem feedback
    const pendingPairs = Array.from(executedPairs).filter(
      (pair) => !feedbackPairs.has(pair),
    );

    // Contar alunos únicos com feedbacks pendentes
    const uniqueStudentsWithPendingFeedback = new Set(
      pendingPairs.map((pair) => pair.split('-')[1]),
    ).size;

    // Dados para gráficos (últimos 30 dias)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Aderência por aluno (última semana)
    const studentsWithAdherence = await this.prisma.student.findMany({
      where: { personalTrainerId },
      include: {
        user: {
          select: {
            name: true,
          },
        },
      },
    });

    const adherenceByStudent = await Promise.all(
      studentsWithAdherence.map(async (student) => {
        const adherence = await this.prisma.nutritionAdherence.findMany({
          where: {
            studentId: student.id,
            date: {
              gte: oneWeekAgoAdherence,
            },
          },
          select: {
            adherencePercentage: true,
          },
        });

        const avgAdherence = adherence.length > 0
          ? adherence.reduce((sum, n) => sum + (n.adherencePercentage || 0), 0) / adherence.length
          : 0;

        return {
          studentId: student.id,
          studentName: student.user.name,
          adherence: Math.round(avgAdherence),
        };
      })
    );

    // Evolução de aderência média (últimos 30 dias)
    const adherenceHistory = await this.prisma.nutritionAdherence.findMany({
      where: {
        studentId: { in: studentIds },
        date: {
          gte: thirtyDaysAgo,
        },
      },
      orderBy: { date: 'asc' },
      select: {
        adherencePercentage: true,
        date: true,
      },
    });

    // Agrupar por dia e calcular média
    const adherenceByDate: Record<string, number[]> = {};
    adherenceHistory.forEach((a) => {
      const dateKey = new Date(a.date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
      if (!adherenceByDate[dateKey]) {
        adherenceByDate[dateKey] = [];
      }
      adherenceByDate[dateKey].push(a.adherencePercentage || 0);
    });

    const adherenceChartData = Object.entries(adherenceByDate)
      .map(([date, values]) => ({
        date,
        adherence: Math.round(values.reduce((sum, v) => sum + v, 0) / values.length),
      }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return {
      totalStudents,
      activeWorkouts,
      activeNutritionPlans,
      averageAdherenceRate: Math.round(averageAdherenceRate * 10) / 10,
      studentsWithLowAdherence: new Set(studentsWithLowAdherence.map(s => s.studentId)).size,
      pendingFeedbacks: uniqueStudentsWithPendingFeedback,
      adherenceByStudent: adherenceByStudent.sort((a, b) => b.adherence - a.adherence),
      adherenceChartData,
    };
  }

  async getRecentActivities(userId: string, limit = 10) {
    // Verificar se o usuário existe
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { student: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const studentId = user?.student?.id;
    const activities: any[] = [];

    // 1. Execuções de treino
    if (studentId) {
      const workoutExecutions = await this.prisma.workoutExecution.findMany({
        where: { studentId },
        include: {
          workoutExercise: {
            include: {
              exercise: {
                select: { name: true },
              },
              workoutDay: {
                include: {
                  workout: {
                    select: { id: true, name: true },
                  },
                },
              },
            },
          },
        },
        orderBy: { executedAt: 'desc' },
        take: limit,
      });

      workoutExecutions.forEach((execution) => {
        activities.push({
          id: execution.id,
          type: 'WORKOUT_EXECUTION',
          title: 'Treino executado',
          description: `Você executou ${execution.workoutExercise.exercise.name} no treino ${execution.workoutExercise.workoutDay.workout.name}`,
          createdAt: execution.executedAt,
          link: `/workouts/${execution.workoutExercise.workoutDay.workout.id}`,
          icon: 'Dumbbell',
        });
      });

      // 2. Feedback de treinos
      const workoutFeedbacks = await this.prisma.workoutFeedback.findMany({
        where: { studentId },
        include: {
          workout: {
            select: { id: true, name: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
      });

      workoutFeedbacks.forEach((feedback) => {
        activities.push({
          id: feedback.id,
          type: 'WORKOUT_FEEDBACK',
          title: 'Feedback enviado',
          description: `Você enviou feedback sobre o treino ${feedback.workout.name}`,
          createdAt: feedback.createdAt,
          link: `/workouts/${feedback.workoutId}/feedback`,
          icon: 'MessageSquare',
        });
      });

      // 3. Registros de evolução física
      const physicalEvolutions = await this.prisma.physicalEvolution.findMany({
        where: { studentId },
        orderBy: { recordedAt: 'desc' },
        take: limit,
      });

      physicalEvolutions.forEach((evolution) => {
        let description = 'Você registrou sua evolução física';
        if (evolution.weight) {
          description += ` - Peso: ${evolution.weight}kg`;
        }
        if (evolution.photos && Array.isArray(evolution.photos) && evolution.photos.length > 0) {
          description += ` - ${evolution.photos.length} foto(s)`;
        }

        activities.push({
          id: evolution.id,
          type: 'PHYSICAL_EVOLUTION',
          title: 'Evolução registrada',
          description,
          createdAt: evolution.recordedAt,
          link: '/evolution',
          icon: 'TrendingUp',
        });
      });

      // 4. Consumo de alimentos
      const foodConsumptions = await this.prisma.foodConsumption.findMany({
        where: { studentId },
        include: {
          food: {
            select: { name: true },
          },
        },
        orderBy: { consumedAt: 'desc' },
        take: limit,
      });

      foodConsumptions.forEach((consumption) => {
        activities.push({
          id: consumption.id,
          type: 'FOOD_CONSUMPTION',
          title: 'Alimento registrado',
          description: `Você registrou ${consumption.quantityInGrams}g de ${consumption.food.name}`,
          createdAt: consumption.consumedAt,
          link: '/nutrition/log',
          icon: 'UtensilsCrossed',
        });
      });
    }

    // 5. Mensagens recebidas
    const messages = await this.prisma.message.findMany({
      where: { receiverId: userId },
      include: {
        sender: {
          select: { name: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    messages.forEach((message) => {
      activities.push({
        id: message.id,
        type: 'MESSAGE',
        title: 'Mensagem recebida',
        description: `${message.sender.name} enviou uma mensagem`,
        createdAt: message.createdAt,
        link: `/chat?userId=${message.senderId}`,
        icon: 'Mail',
      });
    });

    // 6. Comentários feitos
    const comments = await this.prisma.comment.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    comments.forEach((comment) => {
      let link = '';
      if (comment.entityType === 'EXERCISE') {
        link = `/exercises/${comment.entityId}`;
      } else if (comment.entityType === 'WORKOUT') {
        link = `/workouts/${comment.entityId}`;
      } else if (comment.entityType === 'NUTRITION_PLAN') {
        link = `/nutrition/my-plan`;
      }

      activities.push({
        id: comment.id,
        type: 'COMMENT',
        title: 'Comentário adicionado',
        description: `Você comentou em um ${comment.entityType.toLowerCase()}`,
        createdAt: comment.createdAt,
        link,
        icon: 'MessageCircle',
      });
    });

    // Ordenar por data (mais recente primeiro) e limitar
    activities.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return activities.slice(0, limit);
  }
}

