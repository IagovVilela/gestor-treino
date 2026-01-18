import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { WorkoutsRepository } from './workouts.repository';
import { CreateWorkoutDto } from './dto/create-workout.dto';
import { UpdateWorkoutDto } from './dto/update-workout.dto';
import { WorkoutExecutionDto } from './dto/workout-execution.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WorkoutsService {
  private notificationsService: any;

  constructor(
    private readonly workoutsRepository: WorkoutsRepository,
    private readonly prisma: PrismaService,
  ) {}

  // Método para injetar o serviço de notificações (chamado pelo módulo)
  setNotificationsService(service: any) {
    this.notificationsService = service;
  }

  async create(createWorkoutDto: CreateWorkoutDto, personalTrainerId: string) {
    // Verificar se o personal trainer existe
    const personal = await this.prisma.personalTrainer.findUnique({
      where: { userId: personalTrainerId },
    });

    if (!personal) {
      throw new NotFoundException('Personal trainer não encontrado');
    }

    // Verificar se o aluno existe e está vinculado ao personal
    const student = await this.prisma.student.findUnique({
      where: { userId: createWorkoutDto.studentId },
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

    // Criar treino com dias e exercícios
    const workoutData = {
      name: createWorkoutDto.name,
      description: createWorkoutDto.description,
      student: { connect: { userId: createWorkoutDto.studentId } },
      personalTrainer: { connect: { userId: personalTrainerId } },
      workoutDays: {
        create: createWorkoutDto.days.map((day) => ({
          dayOfWeek: day.dayOfWeek as any,
          name: day.name,
          workoutExercises: {
            create: day.exercises.map((ex, index) => ({
              exercise: { connect: { id: ex.exerciseId } },
              sets: ex.sets,
              reps: ex.reps,
              weight: ex.weight,
              restSeconds: ex.restSeconds,
              order: ex.order ?? index,
            })),
          },
        })),
      },
    };

    const createdWorkout = await this.workoutsRepository.create(workoutData);

    // Registrar histórico de criação
    await this.prisma.workoutHistory.create({
      data: {
        workout: { connect: { id: createdWorkout.id } },
        changedBy: personalTrainerId,
        changeType: 'CREATED',
        description: `Treino "${createWorkoutDto.name}" criado`,
        newData: JSON.stringify({
          name: createWorkoutDto.name,
          description: createWorkoutDto.description,
          daysCount: createWorkoutDto.days.length,
        }),
      },
    });

    return createdWorkout;
  }

  async findAll(filters?: {
    studentId?: string;
    personalTrainerId?: string;
    isActive?: boolean;
  }) {
    const workouts = await this.workoutsRepository.findAll(filters);
    
    // Adicionar informações de status e duração média para cada treino
    const workoutsWithStats = await Promise.all(
      workouts.map(async (workout) => {
        // Buscar última execução do treino
        const student = workout.student ? await this.prisma.student.findUnique({
          where: { userId: workout.student.userId },
          select: { id: true },
        }) : null;

        if (!student) {
          return {
            ...workout,
            status: 'never_done',
            averageDuration: null,
            lastExecutionDate: null,
          };
        }

        // Buscar todas as execuções do treino
        const workoutExercises = await this.prisma.workoutExercise.findMany({
          where: {
            workoutDay: {
              workoutId: workout.id,
            },
          },
          include: {
            workoutExecutions: {
              where: {
                studentId: student.id,
              },
              orderBy: {
                executedAt: 'desc',
              },
              take: 1,
            },
          },
        });

        // Encontrar última execução
        let lastExecutionDate: Date | null = null;
        for (const we of workoutExercises) {
          if (we.workoutExecutions.length > 0) {
            const execDate = new Date(we.workoutExecutions[0].executedAt);
            if (!lastExecutionDate || execDate > lastExecutionDate) {
              lastExecutionDate = execDate;
            }
          }
        }

        // Calcular status
        let status: 'never_done' | 'recent' | 'old' = 'never_done';
        if (lastExecutionDate) {
          const daysSinceLastExecution = Math.floor(
            (new Date().getTime() - lastExecutionDate.getTime()) / (1000 * 60 * 60 * 24)
          );
          if (daysSinceLastExecution <= 7) {
            status = 'recent';
          } else {
            status = 'old';
          }
        }

        // Calcular duração média (simplificado - baseado no número de exercícios)
        // Em uma implementação completa, isso seria calculado a partir do tempo real de execução
        const totalExercises = workoutExercises.length;
        const estimatedMinutes = totalExercises * 5; // Estimativa: 5 minutos por exercício

        return {
          ...workout,
          status,
          averageDuration: lastExecutionDate ? estimatedMinutes : null,
          lastExecutionDate: lastExecutionDate?.toISOString() || null,
        };
      })
    );

    return workoutsWithStats;
  }

  async getWeeklyWorkouts(userId: string) {
    // Buscar o aluno pelo userId
    const student = await this.prisma.student.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!student) {
      throw new NotFoundException('Aluno não encontrado');
    }

    // Buscar todos os treinos ativos do aluno
    const workouts = await this.prisma.workout.findMany({
      where: {
        studentId: student.id,
        isActive: true,
      },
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
              orderBy: {
                order: 'asc',
              },
            },
          },
        },
      },
    });

    // Organizar por dia da semana
    const weeklySchedule: Record<string, any[]> = {
      MONDAY: [],
      TUESDAY: [],
      WEDNESDAY: [],
      THURSDAY: [],
      FRIDAY: [],
      SATURDAY: [],
      SUNDAY: [],
    };

    workouts.forEach((workout) => {
      workout.workoutDays.forEach((day) => {
        weeklySchedule[day.dayOfWeek].push({
          workoutId: workout.id,
          workoutName: workout.name,
          dayName: day.name || workout.name,
          exercisesCount: day.workoutExercises.length,
          exercises: day.workoutExercises.map((ex) => ({
            id: ex.exercise.id,
            name: ex.exercise.name,
            sets: ex.sets,
            reps: ex.reps,
            weight: ex.weight,
          })),
        });
      });
    });

    return weeklySchedule;
  }

  async findOne(id: string, currentUserId: string, currentUserRole: string) {
    const workout = await this.workoutsRepository.findById(id);
    if (!workout) {
      throw new NotFoundException('Treino não encontrado');
    }

    // Verificar acesso
    if (currentUserRole === 'ALUNO' && workout.student.userId !== currentUserId) {
      throw new ForbiddenException('Você só pode acessar seus próprios treinos');
    }

    if (currentUserRole === 'PERSONAL' && workout.personalTrainer.userId !== currentUserId) {
      throw new ForbiddenException('Você só pode acessar treinos de seus alunos');
    }

    return workout;
  }

  async findWorkoutDay(workoutId: string, dayOfWeek: string, currentUserId: string, currentUserRole: string) {
    const workout = await this.workoutsRepository.findById(workoutId);
    if (!workout) {
      throw new NotFoundException('Treino não encontrado');
    }

    // Verificar acesso
    if (currentUserRole === 'ALUNO' && workout.student.userId !== currentUserId) {
      throw new ForbiddenException('Você só pode acessar seus próprios treinos');
    }

    const workoutDay = await this.workoutsRepository.findWorkoutDayByDay(workoutId, dayOfWeek);
    if (!workoutDay) {
      throw new NotFoundException('Dia de treino não encontrado');
    }

    return workoutDay;
  }

  async update(id: string, updateWorkoutDto: UpdateWorkoutDto, currentUserId: string, currentUserRole: string) {
    const workout = await this.workoutsRepository.findById(id);
    if (!workout) {
      throw new NotFoundException('Treino não encontrado');
    }

    // Apenas personal trainer pode editar
    if (currentUserRole !== 'PERSONAL' && currentUserRole !== 'ADMIN') {
      throw new ForbiddenException('Apenas personal trainers podem editar treinos');
    }

    if (currentUserRole === 'PERSONAL' && workout.personalTrainer.userId !== currentUserId) {
      throw new ForbiddenException('Você só pode editar treinos de seus alunos');
    }

    // TODO: Implementar lógica de atualização completa (dias e exercícios)
    const updateData: any = {};
    if (updateWorkoutDto.name) updateData.name = updateWorkoutDto.name;
    if (updateWorkoutDto.description !== undefined) updateData.description = updateWorkoutDto.description;

    const updatedWorkout = await this.workoutsRepository.update(id, updateData);

    // Notificar o aluno sobre a alteração
    if (this.notificationsService && workout.student.userId) {
      try {
        await this.notificationsService.create({
          userId: workout.student.userId,
          type: 'CHANGE',
          title: 'Treino Atualizado',
          message: `Seu personal trainer atualizou o treino "${updatedWorkout.name || workout.name}"`,
        });
      } catch (error) {
        console.error('Erro ao criar notificação de alteração de treino:', error);
      }
    }

    return updatedWorkout;
  }

  async remove(id: string, currentUserId: string, currentUserRole: string) {
    const workout = await this.workoutsRepository.findById(id);
    if (!workout) {
      throw new NotFoundException('Treino não encontrado');
    }

    // Apenas personal trainer ou admin pode deletar
    if (currentUserRole !== 'PERSONAL' && currentUserRole !== 'ADMIN') {
      throw new ForbiddenException('Apenas personal trainers podem deletar treinos');
    }

    if (currentUserRole === 'PERSONAL' && workout.personalTrainer.userId !== currentUserId) {
      throw new ForbiddenException('Você só pode deletar treinos de seus alunos');
    }

    return this.workoutsRepository.delete(id);
  }

  async recordExecution(workoutExerciseId: string, executionDto: WorkoutExecutionDto, studentId: string) {
    // Verificar se o workout exercise existe e pertence ao aluno
    const workoutExercise = await this.prisma.workoutExercise.findUnique({
      where: { id: workoutExerciseId },
      include: {
        workoutDay: {
          include: {
            workout: {
              include: {
                student: true,
              },
            },
          },
        },
      },
    });

    if (!workoutExercise) {
      throw new NotFoundException('Exercício do treino não encontrado');
    }

    if (workoutExercise.workoutDay.workout.student.userId !== studentId) {
      throw new ForbiddenException('Você só pode registrar execuções dos seus próprios treinos');
    }

    return this.prisma.workoutExecution.create({
      data: {
        workoutExercise: { connect: { id: workoutExerciseId } },
        student: { connect: { userId: studentId } },
        setsCompleted: executionDto.setsCompleted,
        repsCompleted: executionDto.repsCompleted,
        weightUsed: executionDto.weightUsed,
        rpe: executionDto.rpe,
        pain: executionDto.pain ?? false,
        observations: executionDto.observations,
      },
    });
  }

  async getExecutionHistory(workoutId: string, studentId: string) {
    const workout = await this.workoutsRepository.findById(workoutId);
    if (!workout) {
      throw new NotFoundException('Treino não encontrado');
    }

    if (workout.student.userId !== studentId) {
      throw new ForbiddenException('Você só pode ver histórico dos seus próprios treinos');
    }

    // Buscar o Student pelo userId para pegar o ID correto
    const student = await this.prisma.student.findUnique({
      where: { userId: studentId },
      select: { id: true },
    });

    if (!student) {
      throw new NotFoundException('Aluno não encontrado');
    }

    // Buscar todas as execuções do treino
    const workoutExercises = await this.prisma.workoutExercise.findMany({
      where: {
        workoutDay: {
          workoutId: workoutId,
        },
      },
      include: {
        exercise: {
          select: {
            id: true,
            name: true,
          },
        },
        workoutExecutions: {
          where: {
            studentId: student.id, // Usar Student.id, não userId
          },
          orderBy: { executedAt: 'desc' },
        },
      },
    });

    return workoutExercises;
  }

  async submitFeedback(workoutId: string, feedbackDto: any, studentId: string) {
    const workout = await this.workoutsRepository.findById(workoutId);
    if (!workout) {
      throw new NotFoundException('Treino não encontrado');
    }

    if (workout.student.userId !== studentId) {
      throw new ForbiddenException('Você só pode enviar feedback dos seus próprios treinos');
    }

    // Buscar o Student pelo userId
    const student = await this.prisma.student.findUnique({
      where: { userId: studentId },
      select: { id: true },
    });

    if (!student) {
      throw new NotFoundException('Aluno não encontrado');
    }

    return this.prisma.workoutFeedback.create({
      data: {
        workout: { connect: { id: workoutId } },
        student: { connect: { id: student.id } },
        overallRpe: feedbackDto.overallRpe,
        difficulty: feedbackDto.difficulty,
        pain: feedbackDto.pain ?? false,
        painAreas: feedbackDto.painAreas ? JSON.stringify(feedbackDto.painAreas) : null,
        energy: feedbackDto.energy,
        motivation: feedbackDto.motivation,
        observations: feedbackDto.observations,
      },
    });
  }

  async getChangeHistory(workoutId: string, currentUserId: string, currentUserRole: string) {
    const workout = await this.workoutsRepository.findById(workoutId);
    if (!workout) {
      throw new NotFoundException('Treino não encontrado');
    }

    // Verificar acesso
    if (currentUserRole === 'ALUNO' && workout.student.userId !== currentUserId) {
      throw new ForbiddenException('Você só pode ver histórico dos seus próprios treinos');
    }

    if (currentUserRole === 'PERSONAL' && workout.personalTrainer.userId !== currentUserId) {
      throw new ForbiddenException('Você só pode ver histórico dos treinos de seus alunos');
    }

    const history = await this.prisma.workoutHistory.findMany({
      where: { workoutId },
      orderBy: { createdAt: 'desc' },
      include: {
        workout: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return history;
  }

  async getLastExecution(workoutExerciseId: string, studentId: string) {
    // Buscar o Student pelo userId
    const student = await this.prisma.student.findUnique({
      where: { userId: studentId },
      select: { id: true },
    });

    if (!student) {
      throw new NotFoundException('Aluno não encontrado');
    }

    // Buscar última execução deste exercício
    const lastExecution = await this.prisma.workoutExecution.findFirst({
      where: {
        workoutExerciseId,
        studentId: student.id,
      },
      orderBy: {
        executedAt: 'desc',
      },
      include: {
        workoutExercise: {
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
    });

    return lastExecution;
  }

  async getLastExecutionsForDay(workoutId: string, dayOfWeek: string, studentId: string) {
    const workout = await this.workoutsRepository.findById(workoutId);
    if (!workout) {
      throw new NotFoundException('Treino não encontrado');
    }

    if (workout.student.userId !== studentId) {
      throw new ForbiddenException('Você só pode ver histórico dos seus próprios treinos');
    }

    // Buscar o Student pelo userId
    const student = await this.prisma.student.findUnique({
      where: { userId: studentId },
      select: { id: true },
    });

    if (!student) {
      throw new NotFoundException('Aluno não encontrado');
    }

    // Buscar o workoutDay
    const workoutDay = await this.prisma.workoutDay.findFirst({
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
              },
            },
            workoutExecutions: {
              where: {
                studentId: student.id,
              },
              orderBy: {
                executedAt: 'desc',
              },
              take: 1, // Apenas a última execução
            },
          },
        },
      },
    });

    if (!workoutDay) {
      return {};
    }

    // Mapear para um objeto com workoutExerciseId como chave
    const lastExecutions: Record<string, any> = {};
    workoutDay.workoutExercises.forEach((we) => {
      if (we.workoutExecutions.length > 0) {
        lastExecutions[we.id] = we.workoutExecutions[0];
      }
    });

    return lastExecutions;
  }
}

