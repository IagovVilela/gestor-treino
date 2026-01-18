import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { ExercisesRepository } from './exercises.repository';
import { CreateExerciseDto } from './dto/create-exercise.dto';
import { UpdateExerciseDto } from './dto/update-exercise.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ExercisesService {
  constructor(
    private readonly exercisesRepository: ExercisesRepository,
    private readonly prisma: PrismaService,
  ) {}

  async create(createExerciseDto: CreateExerciseDto) {
    return this.exercisesRepository.create({
      name: createExerciseDto.name,
      description: createExerciseDto.description,
      biomechanics: createExerciseDto.biomechanics
        ? JSON.stringify(createExerciseDto.biomechanics)
        : null,
      targetMuscles: createExerciseDto.targetMuscles,
      equipment: createExerciseDto.equipment,
      level: createExerciseDto.level,
      category: createExerciseDto.category || null,
      videoUrl: createExerciseDto.videoUrl,
      images: createExerciseDto.images ? JSON.stringify(createExerciseDto.images) : null,
      commonMistakes: createExerciseDto.commonMistakes || null,
      contraindications: createExerciseDto.contraindications || null,
      exercisedbId: createExerciseDto.exercisedbId || null,
    });
  }

  async findAll(filters?: {
    search?: string;
    equipment?: string;
    level?: string;
    muscleGroup?: string;
    category?: string;
    page?: number;
    limit?: number;
  }) {
    const skip = filters?.page && filters?.limit
      ? (filters.page - 1) * filters.limit
      : undefined;
    const take = filters?.limit;

    const result = await this.exercisesRepository.findAll({
      search: filters?.search,
      equipment: filters?.equipment,
      level: filters?.level,
      muscleGroup: filters?.muscleGroup,
      skip,
      take,
    });

    // Parse JSON fields e filtrar por grupo muscular se necessário
    let exercises = result.exercises.map((exercise) => {
      const parseJson = (value: any) => {
        if (!value) return null;
        if (typeof value === 'string') {
          try {
            return JSON.parse(value);
          } catch {
            return value;
          }
        }
        return value;
      };

      return {
        ...exercise,
        biomechanics: parseJson(exercise.biomechanics),
        commonMistakes: parseJson(exercise.commonMistakes),
        contraindications: parseJson(exercise.contraindications),
      };
    });

    // Filtro por grupo muscular (após parse do JSON)
    if (filters?.muscleGroup) {
      exercises = exercises.filter((exercise) => {
        const muscles = Array.isArray(exercise.targetMuscles)
          ? exercise.targetMuscles
          : [];
        return muscles.some(
          (muscle: string) =>
            muscle.toLowerCase().includes(filters.muscleGroup!.toLowerCase()),
        );
      });
    }

    return {
      ...result,
      exercises,
      total: filters?.muscleGroup ? exercises.length : result.total,
    };
  }

  async findOne(id: string) {
    const exercise = await this.exercisesRepository.findById(id);
    if (!exercise) {
      throw new NotFoundException('Exercício não encontrado');
    }

    // Parse JSON fields
    const parseJson = (value: any) => {
      if (!value) return null;
      if (typeof value === 'string') {
        try {
          return JSON.parse(value);
        } catch {
          return value;
        }
      }
      return value;
    };

    const parsedImages = parseJson(exercise.images);

    let imagesArray = Array.isArray(parsedImages) 
      ? parsedImages 
      : (parsedImages ? [parsedImages] : []);

    // Se não houver imagens mas houver videoUrl, usar videoUrl como imagem
    if (imagesArray.length === 0 && exercise.videoUrl) {
      imagesArray = [exercise.videoUrl];
    }

    // Debug: verificar se há imagens
    if (process.env.NODE_ENV === 'development') {
      console.log('[ExercisesService] findOne - images:', {
        raw: exercise.images,
        parsed: parsedImages,
        final: imagesArray,
        videoUrl: exercise.videoUrl,
        exercisedbId: exercise.exercisedbId,
      });
    }

    return {
      ...exercise,
      biomechanics: parseJson(exercise.biomechanics),
      images: imagesArray,
      commonMistakes: parseJson(exercise.commonMistakes),
      contraindications: parseJson(exercise.contraindications),
    };
  }

  async update(id: string, updateExerciseDto: UpdateExerciseDto) {
    const exercise = await this.exercisesRepository.findById(id);
    if (!exercise) {
      throw new NotFoundException('Exercício não encontrado');
    }

    const updateData: any = {};
    if (updateExerciseDto.name) updateData.name = updateExerciseDto.name;
    if (updateExerciseDto.description !== undefined)
      updateData.description = updateExerciseDto.description;
    if (updateExerciseDto.biomechanics)
      updateData.biomechanics = JSON.stringify(updateExerciseDto.biomechanics);
    if (updateExerciseDto.targetMuscles)
      updateData.targetMuscles = updateExerciseDto.targetMuscles;
    if (updateExerciseDto.equipment !== undefined)
      updateData.equipment = updateExerciseDto.equipment;
    if (updateExerciseDto.level) updateData.level = updateExerciseDto.level;
    if (updateExerciseDto.videoUrl !== undefined)
      updateData.videoUrl = updateExerciseDto.videoUrl;
    if (updateExerciseDto.images !== undefined)
      updateData.images = updateExerciseDto.images ? JSON.stringify(updateExerciseDto.images) : null;
    if (updateExerciseDto.commonMistakes !== undefined)
      updateData.commonMistakes = updateExerciseDto.commonMistakes
        ? updateExerciseDto.commonMistakes
        : null;
    if (updateExerciseDto.contraindications !== undefined)
      updateData.contraindications = updateExerciseDto.contraindications
        ? updateExerciseDto.contraindications
        : null;

    return this.exercisesRepository.update(id, updateData);
  }

  async remove(id: string) {
    const exercise = await this.exercisesRepository.findById(id);
    if (!exercise) {
      throw new NotFoundException('Exercício não encontrado');
    }

    return this.exercisesRepository.delete(id);
  }

  // Exercícios similares com cálculo de similaridade
  async findSimilarExercises(exerciseId: string) {
    const exercise = await this.exercisesRepository.findById(exerciseId);
    if (!exercise) {
      throw new NotFoundException('Exercício não encontrado');
    }

    // Buscar exercícios similares já cadastrados
    const similarRelations = await this.prisma.exerciseSimilar.findMany({
      where: { exerciseId },
      include: {
        similarExercise: {
          select: {
            id: true,
            name: true,
            description: true,
            equipment: true,
            level: true,
            targetMuscles: true,
          },
        },
      },
      orderBy: { similarityScore: 'desc' },
      take: 10,
    });

    // Se não houver similares cadastrados, calcular automaticamente
    if (similarRelations.length === 0) {
      const allExercises = await this.prisma.exercise.findMany({
        where: {
          id: { not: exerciseId },
        },
        select: {
          id: true,
          name: true,
          description: true,
          equipment: true,
          level: true,
          targetMuscles: true,
        },
      });

      const exerciseTargetMuscles = Array.isArray(exercise.targetMuscles)
        ? exercise.targetMuscles.map((m: string) => m.toLowerCase())
        : [];

      const similarExercises = allExercises
        .map((ex) => {
          const exMuscles = Array.isArray(ex.targetMuscles)
            ? ex.targetMuscles.map((m: string) => m.toLowerCase())
            : [];

          // Calcular score de similaridade
          const commonMuscles = exerciseTargetMuscles.filter((m) =>
            exMuscles.includes(m),
          );
          let score =
            (commonMuscles.length /
              Math.max(exerciseTargetMuscles.length, exMuscles.length)) *
            100;

          // Bonus por mesmo equipamento e nível
          if (exercise.equipment && ex.equipment === exercise.equipment) {
            score += 20;
          }
          if (exercise.level === ex.level) {
            score += 10;
          }

          return { ...ex, similarityScore: score };
        })
        .filter((ex) => ex.similarityScore > 30) // Apenas similares com score > 30%
        .sort((a, b) => b.similarityScore - a.similarityScore)
        .slice(0, 10);

      return similarExercises;
    }

    return similarRelations.map((rel) => ({
      ...rel.similarExercise,
      similarityScore: rel.similarityScore,
    }));
  }

  // Substituições automáticas
  async findSubstitutions(exerciseId: string, studentId?: string) {
    const exercise = await this.exercisesRepository.findById(exerciseId);
    if (!exercise) {
      throw new NotFoundException('Exercício não encontrado');
    }

    // Buscar substituições cadastradas
    const substitutions = await this.prisma.exerciseSubstitution.findMany({
      where: { exerciseId },
      include: {
        substituteExercise: {
          select: {
            id: true,
            name: true,
            description: true,
            equipment: true,
            level: true,
            targetMuscles: true,
            contraindications: true,
          },
        },
      },
    });

    // Se houver studentId, buscar lesões e filtrar contraindicações
    let studentInjuries: string[] = [];
    if (studentId) {
      const student = await this.prisma.student.findUnique({
        where: { userId: studentId },
        include: {
          studentInjuries: {
            select: {
              bodyPart: true,
            },
          },
        },
      });

      if (student) {
        studentInjuries = student.studentInjuries.map(
          (injury) => injury.bodyPart.toLowerCase(),
        );
      }
    }

    // Filtrar substituições seguras
    const safeSubstitutions = substitutions.filter((sub) => {
      if (!studentInjuries.length) return true;

      const contraindications = Array.isArray(sub.substituteExercise.contraindications)
        ? sub.substituteExercise.contraindications.map((c: string) => c.toLowerCase())
        : [];

      return !contraindications.some((contra) =>
        studentInjuries.some((injury) => injury.includes(contra) || contra.includes(injury)),
      );
    });

    // Se não houver substituições cadastradas, sugerir automaticamente
    if (safeSubstitutions.length === 0) {
      const exerciseTargetMuscles = Array.isArray(exercise.targetMuscles)
        ? exercise.targetMuscles.map((m: string) => m.toLowerCase())
        : [];

      const allExercises = await this.prisma.exercise.findMany({
        where: {
          id: { not: exerciseId },
        },
        select: {
          id: true,
          name: true,
          description: true,
          equipment: true,
          level: true,
          targetMuscles: true,
          contraindications: true,
        },
      });

      const suggested = allExercises
        .map((ex) => {
          const exMuscles = Array.isArray(ex.targetMuscles)
            ? ex.targetMuscles.map((m: string) => m.toLowerCase())
            : [];

          const commonMuscles = exerciseTargetMuscles.filter((m) =>
            exMuscles.includes(m),
          );
          const muscleMatch = commonMuscles.length > 0;

          // Verificar contraindicações
          const exContraindications = Array.isArray(ex.contraindications)
            ? ex.contraindications.map((c: string) => c.toLowerCase())
            : [];

          const isSafe = !studentInjuries.some((injury) =>
            exContraindications.some(
              (contra) => injury.includes(contra) || contra.includes(injury),
            ),
          );

          if (!muscleMatch || !isSafe) return null;

          return {
            ...ex,
            automatic: true,
            reason: `Trabalha os mesmos grupos musculares (${commonMuscles.join(', ')})`,
          };
        })
        .filter((ex) => ex !== null)
        .slice(0, 5);

      return suggested;
    }

    return safeSubstitutions.map((sub) => ({
      ...sub.substituteExercise,
      automatic: sub.automatic,
      reason: sub.reason,
    }));
  }

  // Criar substituição manual
  async createSubstitution(exerciseId: string, createSubstitutionDto: { substituteExerciseId: string; reason?: string }) {
    const exercise = await this.exercisesRepository.findById(exerciseId);
    if (!exercise) {
      throw new NotFoundException('Exercício não encontrado');
    }

    const substituteExercise = await this.exercisesRepository.findById(createSubstitutionDto.substituteExerciseId);
    if (!substituteExercise) {
      throw new NotFoundException('Exercício substituto não encontrado');
    }

    if (exerciseId === createSubstitutionDto.substituteExerciseId) {
      throw new BadRequestException('Um exercício não pode ser substituto de si mesmo');
    }

    // Verificar se já existe
    const existing = await this.prisma.exerciseSubstitution.findFirst({
      where: {
        exerciseId,
        substituteExerciseId: createSubstitutionDto.substituteExerciseId,
      },
    });

    if (existing) {
      throw new BadRequestException('Esta substituição já existe');
    }

    return this.prisma.exerciseSubstitution.create({
      data: {
        exercise: { connect: { id: exerciseId } },
        substituteExercise: { connect: { id: createSubstitutionDto.substituteExerciseId } },
        automatic: false,
        reason: createSubstitutionDto.reason || 'Substituição manual criada pelo personal trainer',
      },
      include: {
        substituteExercise: {
          select: {
            id: true,
            name: true,
            description: true,
          },
        },
      },
    });
  }

  // Verificar contraindicações para um aluno
  async checkContraindications(exerciseId: string, studentId: string) {
    const exercise = await this.exercisesRepository.findById(exerciseId);
    if (!exercise) {
      throw new NotFoundException('Exercício não encontrado');
    }

    const student = await this.prisma.student.findUnique({
      where: { userId: studentId },
      include: {
        studentInjuries: {
          select: {
            id: true,
            bodyPart: true,
            injuryType: true,
            severity: true,
            description: true,
          },
        },
      },
    });

    if (!student) {
      return { hasContraindications: false, warnings: [] };
    }

    const exerciseContraindications = Array.isArray(exercise.contraindications)
      ? exercise.contraindications.map((c: string) => c.toLowerCase())
      : [];

    const warnings = student.studentInjuries
      .map((injury) => {
        const injuryPart = injury.bodyPart.toLowerCase();
        const matches = exerciseContraindications.some(
          (contra) =>
            injuryPart.includes(contra) || contra.includes(injuryPart),
        );

        if (matches) {
          return {
            injury: injury.bodyPart,
            type: injury.injuryType,
            severity: injury.severity,
            description: injury.description,
            message: `Este exercício pode agravar a lesão em ${injury.bodyPart}`,
          };
        }
        return null;
      })
      .filter((w) => w !== null);

    return {
      hasContraindications: warnings.length > 0,
      warnings,
    };
  }

  // Exercícios seguros para um aluno (filtra por contraindicações)
  async findSafeExercisesForStudent(studentId: string, filters?: {
    search?: string;
    equipment?: string;
    level?: string;
    muscleGroup?: string;
  }) {
    const student = await this.prisma.student.findUnique({
      where: { userId: studentId },
      include: {
        studentInjuries: {
          select: {
            bodyPart: true,
          },
        },
      },
    });

    if (!student) {
      throw new NotFoundException('Aluno não encontrado');
    }

    const studentInjuries = student.studentInjuries.map(
      (injury) => injury.bodyPart.toLowerCase(),
    );

    // Buscar todos os exercícios com filtros
    const result = await this.findAll(filters);

    // Filtrar exercícios com contraindicações
    const safeExercises = result.exercises.filter((exercise) => {
      if (!exercise.contraindications || !Array.isArray(exercise.contraindications)) {
        return true;
      }

      const contraindications = exercise.contraindications.map((c: string) =>
        c.toLowerCase(),
      );

      return !studentInjuries.some((injury) =>
        contraindications.some(
          (contra) => injury.includes(contra) || contra.includes(injury),
        ),
      );
    });

    return {
      ...result,
      exercises: safeExercises,
      total: safeExercises.length,
    };
  }

  async findByExercisedbId(exercisedbId: string) {
    return this.exercisesRepository.findByExercisedbId(exercisedbId);
  }
}

