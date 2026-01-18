import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class NutritionPlansRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: Prisma.NutritionPlanCreateInput) {
    return this.prisma.nutritionPlan.create({
      data,
      include: {
        planDays: true,
        meals: {
          include: {
            mealFoods: {
              include: {
                food: {
                  select: {
                    id: true,
                    name: true,
                    caloriesPer100g: true,
                    carbsPer100g: true,
                    proteinsPer100g: true,
                    fatsPer100g: true,
                  },
                },
              },
            },
          },
          orderBy: { mealOrder: 'asc' },
        },
        student: {
          select: {
            userId: true,
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
        personalTrainer: {
          select: {
            userId: true,
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });
  }

  async findAll(filters?: {
    studentId?: string;
    personalTrainerId?: string;
    isActive?: boolean;
  }) {
    const where: Prisma.NutritionPlanWhereInput = {};

    if (filters?.studentId) {
      where.studentId = filters.studentId;
    }

    if (filters?.personalTrainerId) {
      where.personalTrainerId = filters.personalTrainerId;
    }

    if (filters?.isActive !== undefined) {
      where.isActive = filters.isActive;
    }

    return this.prisma.nutritionPlan.findMany({
      where,
      include: {
        planDays: true,
        meals: {
          include: {
            mealFoods: {
              include: {
                food: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
          },
          orderBy: { mealOrder: 'asc' },
        },
        student: {
          select: {
            userId: true,
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
        personalTrainer: {
          select: {
            userId: true,
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: string) {
    return this.prisma.nutritionPlan.findUnique({
      where: { id },
      include: {
        planDays: {
          orderBy: { dayOfWeek: 'asc' },
        },
        meals: {
          include: {
            mealFoods: {
              include: {
                food: {
                  select: {
                    id: true,
                    name: true,
                    caloriesPer100g: true,
                    carbsPer100g: true,
                    proteinsPer100g: true,
                    fatsPer100g: true,
                    fibersPer100g: true,
                  },
                },
              },
            },
          },
          orderBy: { mealOrder: 'asc' },
        },
        student: {
          select: {
            userId: true,
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
        personalTrainer: {
          select: {
            userId: true,
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });
  }

  async findActiveByStudent(studentId: string) {
    // studentId aqui é sempre Student.id (convertido no service)
    return this.prisma.nutritionPlan.findFirst({
      where: {
        studentId,
        isActive: true,
      },
      include: {
        planDays: {
          orderBy: { dayOfWeek: 'asc' },
        },
        meals: {
          include: {
            mealFoods: {
              include: {
                food: {
                  select: {
                    id: true,
                    name: true,
                    caloriesPer100g: true,
                    carbsPer100g: true,
                    proteinsPer100g: true,
                    fatsPer100g: true,
                    fibersPer100g: true,
                  },
                },
              },
            },
          },
          orderBy: { mealOrder: 'asc' },
        },
      },
    });
  }

  async update(id: string, data: Prisma.NutritionPlanUpdateInput) {
    return this.prisma.nutritionPlan.update({
      where: { id },
      data,
      include: {
        planDays: true,
        meals: {
          include: {
            mealFoods: {
              include: {
                food: true,
              },
            },
          },
        },
      },
    });
  }

  async delete(id: string) {
    return this.prisma.nutritionPlan.delete({
      where: { id },
    });
  }
}




