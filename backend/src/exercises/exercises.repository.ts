import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class ExercisesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: Prisma.ExerciseCreateInput) {
    return this.prisma.exercise.create({
      data,
      include: {
        similarExercises: {
          include: {
            similarExercise: {
              select: {
                id: true,
                name: true,
                description: true,
              },
            },
          },
        },
        substitutions: {
          include: {
            substituteExercise: {
              select: {
                id: true,
                name: true,
                description: true,
              },
            },
          },
        },
      },
    });
  }

  async findAll(filters?: {
    search?: string;
    equipment?: string;
    level?: string;
    muscleGroup?: string;
    category?: string;
    skip?: number;
    take?: number;
  }) {
    const where: Prisma.ExerciseWhereInput = {};

    if (filters?.search) {
      where.OR = [
        { name: { contains: filters.search } },
        { description: { contains: filters.search } },
      ];
    }

    if (filters?.equipment) {
      where.equipment = filters.equipment;
    }

    if (filters?.level) {
      where.level = filters.level;
    }

    if (filters?.category) {
      where.category = filters.category;
    }

    // Filtro por grupo muscular - MySQL não suporta array_contains diretamente
    // Vamos buscar todos e filtrar depois, ou usar JSON_CONTAINS se disponível
    // Por enquanto, vamos buscar todos e filtrar no service

    const [exercises, total] = await Promise.all([
      this.prisma.exercise.findMany({
        where,
        skip: filters?.skip,
        take: filters?.take,
        orderBy: { name: 'asc' },
        include: {
          similarExercises: {
            take: 3,
            include: {
              similarExercise: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.exercise.count({ where }),
    ]);

    return {
      exercises,
      total,
      page: filters?.skip ? Math.floor(filters.skip / (filters.take || 10)) + 1 : 1,
      totalPages: filters?.take ? Math.ceil(total / filters.take) : 1,
    };
  }

  async findById(id: string) {
    return this.prisma.exercise.findUnique({
      where: { id },
      include: {
        similarExercises: {
          include: {
            similarExercise: {
              select: {
                id: true,
                name: true,
                description: true,
                equipment: true,
                level: true,
              },
            },
          },
        },
        substitutions: {
          include: {
            substituteExercise: {
              select: {
                id: true,
                name: true,
                description: true,
                equipment: true,
                level: true,
              },
            },
          },
        },
      },
    });
  }

  async findByExercisedbId(exercisedbId: string) {
    return this.prisma.exercise.findUnique({
      where: { exercisedbId },
    });
  }

  async update(id: string, data: Prisma.ExerciseUpdateInput) {
    return this.prisma.exercise.update({
      where: { id },
      data,
      include: {
        similarExercises: {
          include: {
            similarExercise: {
              select: {
                id: true,
                name: true,
                description: true,
              },
            },
          },
        },
        substitutions: {
          include: {
            substituteExercise: {
              select: {
                id: true,
                name: true,
                description: true,
              },
            },
          },
        },
      },
    });
  }

  async delete(id: string) {
    return this.prisma.exercise.delete({
      where: { id },
    });
  }
}

