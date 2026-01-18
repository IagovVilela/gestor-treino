import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { EvolutionRepository } from './evolution.repository';
import { CreateEvolutionDto } from './dto/create-evolution.dto';
import { CreateLoadHistoryDto } from './dto/create-load-history.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class EvolutionService {
  constructor(
    private evolutionRepository: EvolutionRepository,
    private prisma: PrismaService,
  ) {}

  async createEvolution(studentId: string, data: CreateEvolutionDto, currentUserId: string, currentUserRole: string) {
    // O studentId pode ser userId ou Student.id - tentar ambos
    let student = await this.prisma.student.findUnique({
      where: { id: studentId },
      include: { user: true },
    });

    // Se não encontrou pelo Student.id, tentar pelo userId
    if (!student) {
      student = await this.prisma.student.findUnique({
        where: { userId: studentId },
        include: { user: true },
      });
    }

    if (!student) {
      throw new NotFoundException('Aluno não encontrado');
    }

    // Usar o Student.id real para criar o registro
    const realStudentId = student.id;

    // Aluno só pode criar para si mesmo, Personal/Admin pode criar para seus alunos
    if (currentUserRole === 'ALUNO' && student.userId !== currentUserId) {
      throw new ForbiddenException('Você só pode registrar evolução para si mesmo');
    }

    if (currentUserRole === 'PERSONAL') {
      const personal = await this.prisma.personalTrainer.findUnique({
        where: { userId: currentUserId },
      });

      if (!personal || student.personalTrainerId !== personal.id) {
        throw new ForbiddenException('Você só pode registrar evolução para seus próprios alunos');
      }
    }

    return this.evolutionRepository.createEvolution(realStudentId, data);
  }

  async getEvolutionHistory(studentId: string, currentUserId: string, currentUserRole: string, limit?: number) {
    // O studentId pode ser userId ou Student.id - tentar ambos
    let student = await this.prisma.student.findUnique({
      where: { id: studentId },
      include: { user: true },
    });

    // Se não encontrou pelo Student.id, tentar pelo userId
    if (!student) {
      student = await this.prisma.student.findUnique({
        where: { userId: studentId },
        include: { user: true },
      });
    }

    if (!student) {
      throw new NotFoundException('Aluno não encontrado');
    }

    // Usar o Student.id real para buscar os dados
    const realStudentId = student.id;

    if (currentUserRole === 'ALUNO' && student.userId !== currentUserId) {
      throw new ForbiddenException('Você só pode ver sua própria evolução');
    }

    if (currentUserRole === 'PERSONAL') {
      const personal = await this.prisma.personalTrainer.findUnique({
        where: { userId: currentUserId },
      });

      if (!personal || student.personalTrainerId !== personal.id) {
        throw new ForbiddenException('Você só pode ver a evolução dos seus próprios alunos');
      }
    }

    const evolutions = await this.evolutionRepository.findEvolutionHistory(realStudentId, limit);

    // Parse JSON fields
    return evolutions.map((e) => ({
      ...e,
      measurements: e.measurements ? (typeof e.measurements === 'string' ? JSON.parse(e.measurements) : e.measurements) : null,
      photos: e.photos ? (typeof e.photos === 'string' ? JSON.parse(e.photos) : e.photos) : null,
    }));
  }

  async updateEvolution(id: string, data: Partial<CreateEvolutionDto>, currentUserId: string, currentUserRole: string) {
    const evolution = await this.evolutionRepository.findEvolutionById(id);
    if (!evolution) {
      throw new NotFoundException('Registro de evolução não encontrado');
    }

    // Verificar permissão
    if (currentUserRole === 'ALUNO' && evolution.student.userId !== currentUserId) {
      throw new ForbiddenException('Você só pode editar seus próprios registros');
    }

    if (currentUserRole === 'PERSONAL') {
      const personal = await this.prisma.personalTrainer.findUnique({
        where: { userId: currentUserId },
      });

      if (!personal || evolution.student.personalTrainerId !== personal.id) {
        throw new ForbiddenException('Você só pode editar registros dos seus próprios alunos');
      }
    }

    const updated = await this.evolutionRepository.updateEvolution(id, data);

    return {
      ...updated,
      measurements: updated.measurements ? (typeof updated.measurements === 'string' ? JSON.parse(updated.measurements) : updated.measurements) : null,
      photos: updated.photos ? (typeof updated.photos === 'string' ? JSON.parse(updated.photos) : updated.photos) : null,
    };
  }

  async deleteEvolution(id: string, currentUserId: string, currentUserRole: string) {
    const evolution = await this.evolutionRepository.findEvolutionById(id);
    if (!evolution) {
      throw new NotFoundException('Registro de evolução não encontrado');
    }

    // Verificar permissão
    if (currentUserRole === 'ALUNO' && evolution.student.userId !== currentUserId) {
      throw new ForbiddenException('Você só pode deletar seus próprios registros');
    }

    if (currentUserRole === 'PERSONAL') {
      const personal = await this.prisma.personalTrainer.findUnique({
        where: { userId: currentUserId },
      });

      if (!personal || evolution.student.personalTrainerId !== personal.id) {
        throw new ForbiddenException('Você só pode deletar registros dos seus próprios alunos');
      }
    }

    return this.evolutionRepository.deleteEvolution(id);
  }

  async createLoadHistory(studentId: string, data: CreateLoadHistoryDto, currentUserId: string, currentUserRole: string) {
    // O studentId pode ser userId ou Student.id - tentar ambos
    let student = await this.prisma.student.findUnique({
      where: { id: studentId },
      include: { user: true },
    });

    // Se não encontrou pelo Student.id, tentar pelo userId
    if (!student) {
      student = await this.prisma.student.findUnique({
        where: { userId: studentId },
        include: { user: true },
      });
    }

    if (!student) {
      throw new NotFoundException('Aluno não encontrado');
    }

    // Usar o Student.id real para criar o registro
    const realStudentId = student.id;

    if (currentUserRole === 'ALUNO' && student.userId !== currentUserId) {
      throw new ForbiddenException('Você só pode registrar carga para si mesmo');
    }

    return this.evolutionRepository.createLoadHistory(realStudentId, data);
  }

  async getLoadHistory(studentId: string, exerciseId: string | undefined, currentUserId: string, currentUserRole: string, limit?: number) {
    // O studentId pode ser userId ou Student.id - tentar ambos
    let student = await this.prisma.student.findUnique({
      where: { id: studentId },
      include: { user: true },
    });

    // Se não encontrou pelo Student.id, tentar pelo userId
    if (!student) {
      student = await this.prisma.student.findUnique({
        where: { userId: studentId },
        include: { user: true },
      });
    }

    if (!student) {
      throw new NotFoundException('Aluno não encontrado');
    }

    // Usar o Student.id real para buscar os dados
    const realStudentId = student.id;

    if (currentUserRole === 'ALUNO' && student.userId !== currentUserId) {
      throw new ForbiddenException('Você só pode ver seu próprio histórico de cargas');
    }

    if (currentUserRole === 'PERSONAL') {
      const personal = await this.prisma.personalTrainer.findUnique({
        where: { userId: currentUserId },
      });

      if (!personal || student.personalTrainerId !== personal.id) {
        throw new ForbiddenException('Você só pode ver o histórico de cargas dos seus próprios alunos');
      }
    }

    return this.evolutionRepository.findLoadHistory(realStudentId, exerciseId, limit);
  }

  async getWeeklyVolume(studentId: string, startDate: string, endDate: string, currentUserId: string, currentUserRole: string) {
    // O studentId pode ser userId ou Student.id - tentar ambos
    let student = await this.prisma.student.findUnique({
      where: { id: studentId },
      include: { user: true },
    });

    // Se não encontrou pelo Student.id, tentar pelo userId
    if (!student) {
      student = await this.prisma.student.findUnique({
        where: { userId: studentId },
        include: { user: true },
      });
    }

    if (!student) {
      throw new NotFoundException('Aluno não encontrado');
    }

    // Usar o Student.id real para buscar os dados
    const realStudentId = student.id;

    if (currentUserRole === 'ALUNO' && student.userId !== currentUserId) {
      throw new ForbiddenException('Você só pode ver seu próprio volume semanal');
    }

    if (currentUserRole === 'PERSONAL') {
      const personal = await this.prisma.personalTrainer.findUnique({
        where: { userId: currentUserId },
      });

      if (!personal || student.personalTrainerId !== personal.id) {
        throw new ForbiddenException('Você só pode ver o volume semanal dos seus próprios alunos');
      }
    }

    return this.evolutionRepository.getWeeklyVolume(realStudentId, new Date(startDate), new Date(endDate));
  }

  async getChartData(studentId: string, type: 'weight' | 'measurements' | 'loads', currentUserId: string, currentUserRole: string) {
    // O studentId pode ser userId ou Student.id - tentar ambos
    let student = await this.prisma.student.findUnique({
      where: { id: studentId },
      include: { user: true },
    });

    // Se não encontrou pelo Student.id, tentar pelo userId
    if (!student) {
      student = await this.prisma.student.findUnique({
        where: { userId: studentId },
        include: { user: true },
      });
    }

    if (!student) {
      throw new NotFoundException('Aluno não encontrado');
    }

    // Usar o Student.id real para buscar os dados
    const realStudentId = student.id;

    if (currentUserRole === 'ALUNO' && student.userId !== currentUserId) {
      throw new ForbiddenException('Você só pode ver seus próprios dados');
    }

    if (currentUserRole === 'PERSONAL') {
      const personal = await this.prisma.personalTrainer.findUnique({
        where: { userId: currentUserId },
      });

      if (!personal || student.personalTrainerId !== personal.id) {
        throw new ForbiddenException('Você só pode ver os dados dos seus próprios alunos');
      }
    }

    return this.evolutionRepository.getChartData(realStudentId, type);
  }
}

