import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class WorkoutsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: Prisma.WorkoutCreateInput) {
    return this.prisma.workout.create({
      data,
      include: {
        workoutDays: {
          include: {
            workoutExercises: {
              include: {
                exercise: {
                  select: {
                    id: true,
                    name: true,
                    description: true,
                    equipment: true,
                    level: true,
                    targetMuscles: true,
                    videoUrl: true,
                  },
                },
              },
              orderBy: { order: 'asc' },
            },
          },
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
    const where: Prisma.WorkoutWhereInput = {};

    if (filters?.studentId) {
      where.studentId = filters.studentId;
    }

    if (filters?.personalTrainerId) {
      where.personalTrainerId = filters.personalTrainerId;
    }

    if (filters?.isActive !== undefined) {
      where.isActive = filters.isActive;
    }

    return this.prisma.workout.findMany({
      where,
      include: {
        workoutDays: {
          include: {
            workoutExercises: {
              include: {
                exercise: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
          },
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
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: string) {
    return this.prisma.workout.findUnique({
      where: { id },
      include: {
        workoutDays: {
          include: {
            workoutExercises: {
              include: {
                exercise: {
                  select: {
                    id: true,
                    name: true,
                    description: true,
                    equipment: true,
                    level: true,
                    targetMuscles: true,
                    videoUrl: true,
                    contraindications: true,
                  },
                },
              },
              orderBy: { order: 'asc' },
            },
          },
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

  async update(id: string, data: Prisma.WorkoutUpdateInput) {
    return this.prisma.workout.update({
      where: { id },
      data,
      include: {
        workoutDays: {
          include: {
            workoutExercises: {
              include: {
                exercise: {
                  select: {
                    id: true,
                    name: true,
                    description: true,
                  },
                },
              },
            },
          },
        },
      },
    });
  }

  async delete(id: string) {
    return this.prisma.workout.delete({
      where: { id },
    });
  }

  async findWorkoutDayByDay(workoutId: string, dayOfWeek: string) {
    return this.prisma.workoutDay.findFirst({
      where: {
        workoutId,
        dayOfWeek: dayOfWeek as any,
      },
      include: {
        workoutExercises: {
          include: {
            exercise: {
              select: {
                id: true,
                name: true,
                description: true,
                equipment: true,
                level: true,
                targetMuscles: true,
                videoUrl: true,
                images: true,
              },
            },
          },
          orderBy: { order: 'asc' },
        },
        workout: {
          select: {
            id: true,
            name: true,
            description: true,
          },
        },
      },
    });
  }
}




