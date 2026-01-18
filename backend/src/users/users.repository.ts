import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersRepository {
  constructor(private prisma: PrismaService) {}

  async create(createUserDto: CreateUserDto) {
    return this.prisma.user.create({
      data: createUserDto,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        avatar: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async findAll() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        avatar: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async findById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      include: {
        personalTrainer: true,
        student: true,
      },
    });
  }

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
    });
  }

  async update(id: string, updateUserDto: UpdateUserDto) {
    return this.prisma.user.update({
      where: { id },
      data: updateUserDto,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        avatar: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async remove(id: string) {
    return this.prisma.user.delete({
      where: { id },
    });
  }

  async getStats() {
    const [
      totalUsers,
      totalPersonalTrainers,
      totalStudents,
      totalExercises,
      totalWorkouts,
      totalNutritionPlans,
      totalMessages,
      usersThisMonth,
      usersLastMonth,
      workoutsThisMonth,
      workoutsLastMonth,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.personalTrainer.count(),
      this.prisma.student.count(),
      this.prisma.exercise.count(),
      this.prisma.workout.count(),
      this.prisma.nutritionPlan.count(),
      this.prisma.message.count(),
      // Usuários criados este mês
      this.prisma.user.count({
        where: {
          createdAt: {
            gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          },
        },
      }),
      // Usuários criados no mês passado
      this.prisma.user.count({
        where: {
          createdAt: {
            gte: new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1),
            lt: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          },
        },
      }),
      // Treinos criados este mês
      this.prisma.workout.count({
        where: {
          createdAt: {
            gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          },
        },
      }),
      // Treinos criados no mês passado
      this.prisma.workout.count({
        where: {
          createdAt: {
            gte: new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1),
            lt: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          },
        },
      }),
    ]);

    // Calcular crescimento de usuários
    const userGrowth = usersLastMonth > 0
      ? ((usersThisMonth - usersLastMonth) / usersLastMonth) * 100
      : usersThisMonth > 0 ? 100 : 0;

    // Calcular crescimento de treinos
    const workoutGrowth = workoutsLastMonth > 0
      ? ((workoutsThisMonth - workoutsLastMonth) / workoutsLastMonth) * 100
      : workoutsThisMonth > 0 ? 100 : 0;

    // Distribuição de roles
    const usersByRole = await this.prisma.user.groupBy({
      by: ['role'],
      _count: {
        role: true,
      },
    });

    const roleDistribution = usersByRole.reduce((acc, item) => {
      acc[item.role] = item._count.role;
      return acc;
    }, {} as Record<string, number>);

    // Usuários criados nos últimos 6 meses (para gráfico)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    
    const usersByMonth = await this.prisma.user.findMany({
      where: {
        createdAt: {
          gte: sixMonthsAgo,
        },
      },
      select: {
        createdAt: true,
      },
    });

    // Agrupar por mês
    const monthlyUsers: Record<string, number> = {};
    usersByMonth.forEach((user) => {
      const month = new Date(user.createdAt).toLocaleDateString('pt-BR', { year: 'numeric', month: 'short' });
      monthlyUsers[month] = (monthlyUsers[month] || 0) + 1;
    });

    const userGrowthChart = Object.entries(monthlyUsers)
      .sort(([a], [b]) => new Date(a).getTime() - new Date(b).getTime())
      .map(([month, count]) => ({
        month,
        users: count,
      }));

    return {
      totalUsers,
      totalPersonalTrainers,
      totalStudents,
      totalExercises,
      totalWorkouts,
      totalNutritionPlans,
      totalMessages,
      usersThisMonth,
      usersLastMonth,
      workoutsThisMonth,
      workoutsLastMonth,
      userGrowth: Number(userGrowth.toFixed(1)),
      workoutGrowth: Number(workoutGrowth.toFixed(1)),
      roleDistribution,
      userGrowthChart,
    };
  }
}


