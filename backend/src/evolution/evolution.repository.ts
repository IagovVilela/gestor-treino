import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEvolutionDto } from './dto/create-evolution.dto';
import { CreateLoadHistoryDto } from './dto/create-load-history.dto';

@Injectable()
export class EvolutionRepository {
  constructor(private prisma: PrismaService) {}

  async createEvolution(studentId: string, data: CreateEvolutionDto) {
    return this.prisma.physicalEvolution.create({
      data: {
        student: { connect: { id: studentId } },
        weight: data.weight,
        measurements: data.measurements ? JSON.stringify(data.measurements) : null,
        photos: data.photos ? JSON.stringify(data.photos) : null,
        photoPrivacy: data.photoPrivacy ?? false,
        recordedAt: data.recordedAt ? new Date(data.recordedAt) : new Date(),
      },
      include: {
        student: {
          include: {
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

  async findEvolutionById(id: string) {
    return this.prisma.physicalEvolution.findUnique({
      where: { id },
      include: {
        student: {
          include: {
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

  async findEvolutionHistory(studentId: string, limit?: number) {
    return this.prisma.physicalEvolution.findMany({
      where: { studentId },
      orderBy: { recordedAt: 'desc' },
      take: limit,
      include: {
        student: {
          include: {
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

  async updateEvolution(id: string, data: Partial<CreateEvolutionDto>) {
    const updateData: any = {};
    if (data.weight !== undefined) updateData.weight = data.weight;
    if (data.measurements !== undefined) updateData.measurements = JSON.stringify(data.measurements);
    if (data.photos !== undefined) updateData.photos = JSON.stringify(data.photos);
    if (data.photoPrivacy !== undefined) updateData.photoPrivacy = data.photoPrivacy;
    if (data.recordedAt !== undefined) updateData.recordedAt = new Date(data.recordedAt);

    return this.prisma.physicalEvolution.update({
      where: { id },
      data: updateData,
      include: {
        student: {
          include: {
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

  async deleteEvolution(id: string) {
    return this.prisma.physicalEvolution.delete({
      where: { id },
    });
  }

  async createLoadHistory(studentId: string, data: CreateLoadHistoryDto) {
    const volume = data.weight * data.sets * data.reps;

    return this.prisma.exerciseLoadHistory.create({
      data: {
        student: { connect: { id: studentId } },
        exercise: { connect: { id: data.exerciseId } },
        weight: data.weight,
        sets: data.sets,
        reps: data.reps,
        volume,
        recordedAt: data.recordedAt ? new Date(data.recordedAt) : new Date(),
      },
      include: {
        exercise: {
          select: {
            id: true,
            name: true,
            targetMuscles: true,
          },
        },
        student: {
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
    });
  }

  async findLoadHistory(studentId: string, exerciseId?: string, limit?: number) {
    const where: any = { studentId };
    if (exerciseId) where.exerciseId = exerciseId;

    return this.prisma.exerciseLoadHistory.findMany({
      where,
      orderBy: { recordedAt: 'desc' },
      take: limit,
      include: {
        exercise: {
          select: {
            id: true,
            name: true,
            targetMuscles: true,
          },
        },
      },
    });
  }

  async getWeeklyVolume(studentId: string, startDate: Date, endDate: Date) {
    const loads = await this.prisma.exerciseLoadHistory.findMany({
      where: {
        studentId,
        recordedAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: {
        exercise: {
          select: {
            id: true,
            name: true,
            targetMuscles: true,
          },
        },
      },
    });

    // Agrupar por semana e calcular volume total e por grupo muscular
    const weeklyData: Record<string, { 
      volume: number; 
      count: number;
      byMuscleGroup: Record<string, number>;
      exercises: Set<string>;
    }> = {};

    // Mapeamento de músculos para grupos musculares
    const muscleGroupMap: Record<string, string> = {
      'peitoral': 'Peito',
      'triceps': 'Braços',
      'biceps': 'Braços',
      'ombro': 'Ombros',
      'ombro anterior': 'Ombros',
      'ombro lateral': 'Ombros',
      'ombro posterior': 'Ombros',
      'costas': 'Costas',
      'dorsal': 'Costas',
      'trapézio': 'Costas',
      'quadriceps': 'Pernas',
      'posterior': 'Pernas',
      'glúteo': 'Pernas',
      'panturrilha': 'Pernas',
      'abdomen': 'Core',
      'core': 'Core',
    };

    loads.forEach((load) => {
      const weekStart = new Date(load.recordedAt);
      weekStart.setDate(weekStart.getDate() - weekStart.getDay()); // Domingo da semana
      weekStart.setUTCHours(0, 0, 0, 0);
      const weekKey = weekStart.toISOString().split('T')[0];

      if (!weeklyData[weekKey]) {
        weeklyData[weekKey] = { 
          volume: 0, 
          count: 0,
          byMuscleGroup: {},
          exercises: new Set(),
        };
      }

      weeklyData[weekKey].volume += load.volume;
      weeklyData[weekKey].count += 1;
      weeklyData[weekKey].exercises.add(load.exercise.name);

      // Agrupar por grupo muscular
      if (load.exercise.targetMuscles && Array.isArray(load.exercise.targetMuscles)) {
        load.exercise.targetMuscles.forEach((muscle: string) => {
          const muscleLower = muscle.toLowerCase();
          let group = 'Outros';
          
          for (const [key, value] of Object.entries(muscleGroupMap)) {
            if (muscleLower.includes(key)) {
              group = value;
              break;
            }
          }

          if (!weeklyData[weekKey].byMuscleGroup[group]) {
            weeklyData[weekKey].byMuscleGroup[group] = 0;
          }
          weeklyData[weekKey].byMuscleGroup[group] += load.volume;
        });
      }
    });

    return Object.entries(weeklyData).map(([week, data]) => ({
      week,
      volume: data.volume,
      count: data.count,
      exercisesCount: data.exercises.size,
      byMuscleGroup: data.byMuscleGroup,
    }));
  }

  async getChartData(studentId: string, type: 'weight' | 'measurements' | 'loads') {
    if (type === 'weight') {
      const evolutions = await this.prisma.physicalEvolution.findMany({
        where: {
          studentId,
          weight: { not: null },
        },
        orderBy: { recordedAt: 'asc' },
        select: {
          weight: true,
          recordedAt: true,
        },
      });

      // Calcular estatísticas
      const weights = evolutions.map((e) => e.weight!).filter((w) => w !== null);
      const minWeight = weights.length > 0 ? Math.min(...weights) : null;
      const maxWeight = weights.length > 0 ? Math.max(...weights) : null;
      const avgWeight = weights.length > 0 ? weights.reduce((a, b) => a + b, 0) / weights.length : null;
      const firstWeight = weights.length > 0 ? weights[0] : null;
      const lastWeight = weights.length > 0 ? weights[weights.length - 1] : null;
      const change = firstWeight && lastWeight ? lastWeight - firstWeight : null;
      const changePercent = firstWeight && change ? (change / firstWeight) * 100 : null;

      return {
        data: evolutions.map((e) => ({
          date: e.recordedAt.toISOString().split('T')[0],
          value: e.weight,
          timestamp: e.recordedAt.getTime(),
        })),
        stats: {
          min: minWeight,
          max: maxWeight,
          avg: avgWeight ? Math.round(avgWeight * 10) / 10 : null,
          first: firstWeight,
          last: lastWeight,
          change: change ? Math.round(change * 10) / 10 : null,
          changePercent: changePercent ? Math.round(changePercent * 10) / 10 : null,
        },
      };
    }

    if (type === 'measurements') {
      const evolutions = await this.prisma.physicalEvolution.findMany({
        where: {
          studentId,
          measurements: { not: null },
        },
        orderBy: { recordedAt: 'asc' },
        select: {
          measurements: true,
          recordedAt: true,
        },
      });

      const measurements: Record<string, any[]> = {};
      const measurementNames: string[] = [];

      evolutions.forEach((e) => {
        if (e.measurements) {
          const data = typeof e.measurements === 'string' ? JSON.parse(e.measurements) : e.measurements;
          const date = e.recordedAt.toISOString().split('T')[0];

          Object.entries(data).forEach(([key, value]) => {
            if (!measurements[key]) {
              measurements[key] = [];
              measurementNames.push(key);
            }
            measurements[key].push({ 
              date, 
              value,
              timestamp: e.recordedAt.getTime(),
            });
          });
        }
      });

      // Calcular estatísticas para cada medida
      const stats: Record<string, any> = {};
      measurementNames.forEach((name) => {
        const values = measurements[name].map((m) => m.value).filter((v) => v !== null && v !== undefined);
        if (values.length > 0) {
          stats[name] = {
            min: Math.min(...values),
            max: Math.max(...values),
            avg: Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10,
            first: values[0],
            last: values[values.length - 1],
            change: values.length > 1 ? Math.round((values[values.length - 1] - values[0]) * 10) / 10 : 0,
          };
        }
      });

      return {
        data: measurements,
        availableMeasurements: measurementNames,
        stats,
      };
    }

    if (type === 'loads') {
      const loads = await this.prisma.exerciseLoadHistory.findMany({
        where: { studentId },
        orderBy: { recordedAt: 'asc' },
        include: {
          exercise: {
            select: {
              id: true,
              name: true,
              targetMuscles: true,
            },
          },
        },
      });

      // Agrupar por exercício
      const exerciseData: Record<string, any[]> = {};
      const exerciseStats: Record<string, any> = {};

      loads.forEach((load) => {
        const exerciseName = load.exercise.name;
        if (!exerciseData[exerciseName]) {
          exerciseData[exerciseName] = [];
        }

        exerciseData[exerciseName].push({
          date: load.recordedAt.toISOString().split('T')[0],
          timestamp: load.recordedAt.getTime(),
          weight: load.weight,
          sets: load.sets,
          reps: load.reps,
          volume: load.volume,
        });
      });

      // Calcular estatísticas por exercício
      Object.keys(exerciseData).forEach((exerciseName) => {
        const exerciseLoads = exerciseData[exerciseName];
        const weights = exerciseLoads.map((l) => l.weight);
        const volumes = exerciseLoads.map((l) => l.volume);
        
        exerciseStats[exerciseName] = {
          maxWeight: Math.max(...weights),
          maxVolume: Math.max(...volumes),
          avgWeight: Math.round((weights.reduce((a, b) => a + b, 0) / weights.length) * 10) / 10,
          avgVolume: Math.round((volumes.reduce((a, b) => a + b, 0) / volumes.length) * 10) / 10,
          totalRecords: exerciseLoads.length,
          firstWeight: weights[0],
          lastWeight: weights[weights.length - 1],
          weightChange: weights.length > 1 ? Math.round((weights[weights.length - 1] - weights[0]) * 10) / 10 : 0,
        };
      });

      // Agrupar por grupo muscular também
      const muscleGroupMap: Record<string, string> = {
        'peitoral': 'Peito',
        'triceps': 'Braços',
        'biceps': 'Braços',
        'ombro': 'Ombros',
        'costas': 'Costas',
        'dorsal': 'Costas',
        'quadriceps': 'Pernas',
        'posterior': 'Pernas',
        'glúteo': 'Pernas',
        'abdomen': 'Core',
      };

      const byMuscleGroup: Record<string, any[]> = {};
      loads.forEach((load) => {
        if (load.exercise.targetMuscles && Array.isArray(load.exercise.targetMuscles)) {
          load.exercise.targetMuscles.forEach((muscle: string) => {
            const muscleLower = muscle.toLowerCase();
            let group = 'Outros';
            
            for (const [key, value] of Object.entries(muscleGroupMap)) {
              if (muscleLower.includes(key)) {
                group = value;
                break;
              }
            }

            if (!byMuscleGroup[group]) {
              byMuscleGroup[group] = [];
            }
            byMuscleGroup[group].push({
              date: load.recordedAt.toISOString().split('T')[0],
              timestamp: load.recordedAt.getTime(),
              weight: load.weight,
              volume: load.volume,
              exercise: load.exercise.name,
            });
          });
        }
      });

      return {
        byExercise: exerciseData,
        byMuscleGroup,
        exerciseStats,
        availableExercises: Object.keys(exerciseData),
        availableMuscleGroups: Object.keys(byMuscleGroup),
      };
    }

    return null;
  }
}

