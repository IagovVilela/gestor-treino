import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from './notifications.service';
import { DayOfWeek } from '@prisma/client';

@Injectable()
export class NotificationsAutomaticService {
  private readonly logger = new Logger(NotificationsAutomaticService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  // Executa todos os dias às 6h da manhã
  @Cron('0 6 * * *', {
    name: 'daily-workout-notifications',
    timeZone: 'America/Sao_Paulo',
  })
  async sendDailyWorkoutNotifications() {
    this.logger.log('Iniciando envio de notificações de treino do dia...');

    try {
      const today = new Date();
      const dayOfWeek = this.getDayOfWeek(today);

      // Buscar todos os alunos
      const students = await this.prisma.student.findMany({
        include: {
          user: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      let notificationsSent = 0;

      for (const student of students) {
        // Buscar treinos ativos do aluno para o dia de hoje
        const workouts = await this.prisma.workout.findMany({
          where: {
            studentId: student.id,
            isActive: true,
          },
          include: {
            workoutDays: {
              where: {
                dayOfWeek: dayOfWeek,
              },
            },
          },
        });

        // Verificar se há treinos para hoje
        const todayWorkouts = workouts.filter(
          (workout) => workout.workoutDays.length > 0,
        );

        if (todayWorkouts.length > 0) {
          const workoutNames = todayWorkouts.map((w) => w.name).join(', ');
          
          // Verificar se já existe notificação para hoje
          const todayStart = new Date(today);
          todayStart.setHours(0, 0, 0, 0);
          const todayEnd = new Date(today);
          todayEnd.setHours(23, 59, 59, 999);

          const existingNotification = await this.prisma.notification.findFirst({
            where: {
              userId: student.user.id,
              type: 'WORKOUT',
              title: 'Treino do Dia',
              createdAt: {
                gte: todayStart,
                lte: todayEnd,
              },
            },
          });

          if (!existingNotification) {
            await this.notificationsService.createWorkoutNotification(
              student.user.id,
              workoutNames,
            );
            notificationsSent++;
            this.logger.log(
              `Notificação de treino enviada para ${student.user.name}`,
            );
          }
        }
      }

      this.logger.log(
        `Notificações de treino do dia concluídas. Total enviadas: ${notificationsSent}`,
      );
    } catch (error) {
      this.logger.error(
        `Erro ao enviar notificações de treino do dia: ${error.message}`,
        error.stack,
      );
    }
  }

  // Executa a cada hora para verificar refeições próximas
  @Cron(CronExpression.EVERY_HOUR, {
    name: 'meal-reminders',
    timeZone: 'America/Sao_Paulo',
  })
  async sendMealReminders() {
    this.logger.log('Verificando refeições próximas...');

    try {
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();
      
      // Verificar refeições nos próximos 30 minutos
      const targetTime = new Date(now);
      targetTime.setMinutes(currentMinute + 30);

      const students = await this.prisma.student.findMany({
        include: {
          user: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      let notificationsSent = 0;

      for (const student of students) {
        // Buscar plano nutricional ativo
        const activePlan = await this.prisma.nutritionPlan.findFirst({
          where: {
            studentId: student.id,
            isActive: true,
            startDate: { lte: now },
            OR: [
              { endDate: null },
              { endDate: { gte: now } },
            ],
          },
          include: {
            meals: {
              where: {
                time: {
                  not: null,
                },
              },
            },
          },
        });

        if (!activePlan || activePlan.meals.length === 0) {
          continue;
        }

        const dayOfWeek = this.getDayOfWeek(now);

        for (const meal of activePlan.meals) {
          // Verificar se a refeição é para hoje ou para todos os dias
          if (meal.dayOfWeek && meal.dayOfWeek !== dayOfWeek) {
            continue;
          }

          if (!meal.time) {
            continue;
          }

          const [mealHour, mealMinute] = meal.time.split(':').map(Number);
          const mealTime = new Date(now);
          mealTime.setHours(mealHour, mealMinute, 0, 0);

          // Verificar se a refeição está entre agora e 30 minutos
          const timeDiff = mealTime.getTime() - now.getTime();
          const minutesDiff = timeDiff / (1000 * 60);

          if (minutesDiff >= 0 && minutesDiff <= 30) {
            // Verificar se já existe notificação para esta refeição hoje
            const todayStart = new Date(now);
            todayStart.setHours(0, 0, 0, 0);
            const todayEnd = new Date(now);
            todayEnd.setHours(23, 59, 59, 999);

            const existingNotification = await this.prisma.notification.findFirst({
              where: {
                userId: student.user.id,
                type: 'MEAL',
                message: {
                  contains: meal.name,
                },
                createdAt: {
                  gte: todayStart,
                  lte: todayEnd,
                },
              },
            });

            if (!existingNotification) {
              await this.notificationsService.create({
                userId: student.user.id,
                type: 'MEAL',
                title: 'Refeição Prescrita',
                message: `Sua refeição "${meal.name}" está agendada para ${meal.time}`,
              });
              notificationsSent++;
              this.logger.log(
                `Lembrete de refeição enviado para ${student.user.name}: ${meal.name}`,
              );
            }
          }
        }
      }

      this.logger.log(
        `Verificação de refeições concluída. Total de lembretes enviados: ${notificationsSent}`,
      );
    } catch (error) {
      this.logger.error(
        `Erro ao verificar refeições: ${error.message}`,
        error.stack,
      );
    }
  }

  // Executa a cada 4 horas para verificar feedbacks pendentes
  @Cron('0 */4 * * *', {
    name: 'pending-feedback-notifications',
    timeZone: 'America/Sao_Paulo',
  })
  async sendPendingFeedbackNotifications() {
    this.logger.log('Verificando feedbacks pendentes...');

    try {
      // Buscar execuções de treino dos últimos 2 dias sem feedback
      const twoDaysAgo = new Date();
      twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

      const executions = await this.prisma.workoutExecution.findMany({
        where: {
          executedAt: {
            gte: twoDaysAgo,
          },
        },
        include: {
          workoutExercise: {
            include: {
              workoutDay: {
                include: {
                  workout: {
                    include: {
                      student: {
                        include: {
                          user: {
                            select: {
                              id: true,
                              name: true,
                            },
                          },
                          personalTrainer: {
                            include: {
                              user: {
                                select: {
                                  id: true,
                                  name: true,
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      });

      let notificationsSent = 0;

      for (const execution of executions) {
        const workout = execution.workoutExercise.workoutDay.workout;
        const student = workout.student;
        const personalTrainer = student.personalTrainer;

        // Verificar se já existe feedback para este treino
        const existingFeedback = await this.prisma.workoutFeedback.findFirst({
          where: {
            workoutId: workout.id,
            studentId: student.id,
            createdAt: {
              gte: execution.executedAt,
            },
          },
        });

        if (!existingFeedback) {
          // Verificar se já existe notificação de feedback pendente
          const todayStart = new Date();
          todayStart.setHours(0, 0, 0, 0);
          const todayEnd = new Date();
          todayEnd.setHours(23, 59, 59, 999);

          const existingNotification = await this.prisma.notification.findFirst({
            where: {
              userId: personalTrainer.user.id,
              type: 'FEEDBACK',
              message: {
                contains: student.user.name,
              },
              createdAt: {
                gte: todayStart,
                lte: todayEnd,
              },
            },
          });

          if (!existingNotification) {
            await this.notificationsService.createFeedbackNotification(
              personalTrainer.user.id,
              student.user.name,
            );
            notificationsSent++;
            this.logger.log(
              `Notificação de feedback pendente enviada para ${personalTrainer.user.name}`,
            );
          }
        }
      }

      this.logger.log(
        `Verificação de feedbacks pendentes concluída. Total enviadas: ${notificationsSent}`,
      );
    } catch (error) {
      this.logger.error(
        `Erro ao verificar feedbacks pendentes: ${error.message}`,
        error.stack,
      );
    }
  }

  // Executa diariamente às 8h para verificar alertas nutricionais
  @Cron('0 8 * * *', {
    name: 'nutrition-alerts',
    timeZone: 'America/Sao_Paulo',
  })
  async sendNutritionAlerts() {
    this.logger.log('Verificando alertas nutricionais...');

    try {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      yesterday.setHours(0, 0, 0, 0);
      const yesterdayEnd = new Date(yesterday);
      yesterdayEnd.setHours(23, 59, 59, 999);

      const students = await this.prisma.student.findMany({
        include: {
          user: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      let notificationsSent = 0;

      for (const student of students) {
        // Buscar aderência de ontem
        const adherence = await this.prisma.nutritionAdherence.findFirst({
          where: {
            studentId: student.id,
            date: {
              gte: yesterday,
              lte: yesterdayEnd,
            },
          },
        });

        if (!adherence) {
          continue;
        }

        // Verificar se a aderência está muito baixa (< 50%)
        if (adherence.adherencePercentage < 50) {
          // Verificar se já existe notificação para ontem
          const existingNotification = await this.prisma.notification.findFirst({
            where: {
              userId: student.user.id,
              type: 'NUTRITION',
              createdAt: {
                gte: yesterday,
                lte: yesterdayEnd,
              },
            },
          });

          if (!existingNotification) {
            await this.notificationsService.createNutritionNotification(
              student.user.id,
              `Sua aderência nutricional de ontem foi de apenas ${Math.round(adherence.adherencePercentage)}%. Tente melhorar hoje!`,
            );
            notificationsSent++;
            this.logger.log(
              `Alerta nutricional enviado para ${student.user.name}`,
            );
          }
        }

        // Verificar alertas específicos
        if (adherence.alerts && Array.isArray(adherence.alerts)) {
          for (const alert of adherence.alerts) {
            if (typeof alert === 'string' && alert.includes('proteína')) {
              const existingNotification = await this.prisma.notification.findFirst({
                where: {
                  userId: student.user.id,
                  type: 'NUTRITION',
                  message: {
                    contains: 'proteína',
                  },
                  createdAt: {
                    gte: yesterday,
                    lte: yesterdayEnd,
                  },
                },
              });

              if (!existingNotification) {
                await this.notificationsService.createNutritionNotification(
                  student.user.id,
                  'Você consumiu pouca proteína ontem. Tente aumentar a ingestão de proteínas hoje!',
                );
                notificationsSent++;
              }
            }
          }
        }
      }

      this.logger.log(
        `Verificação de alertas nutricionais concluída. Total enviadas: ${notificationsSent}`,
      );
    } catch (error) {
      this.logger.error(
        `Erro ao verificar alertas nutricionais: ${error.message}`,
        error.stack,
      );
    }
  }

  // Método auxiliar para converter Date para DayOfWeek do Prisma
  private getDayOfWeek(date: Date): DayOfWeek {
    const day = date.getDay();
    const dayMap: Record<number, DayOfWeek> = {
      0: 'SUNDAY',
      1: 'MONDAY',
      2: 'TUESDAY',
      3: 'WEDNESDAY',
      4: 'THURSDAY',
      5: 'FRIDAY',
      6: 'SATURDAY',
    };
    return dayMap[day];
  }
}

