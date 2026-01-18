import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateStudentProfileDto } from './dto/update-student-profile.dto';
import { CreateStudentInjuryDto } from './dto/create-student-injury.dto';
import { UpdateStudentInjuryDto } from './dto/update-student-injury.dto';

@Injectable()
export class StudentsRepository {
  constructor(private prisma: PrismaService) {}

  async findById(id: string) {
    return this.prisma.student.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            avatar: true,
          },
        },
        personalTrainer: {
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
        studentInjuries: true,
      },
    });
  }

  async findByUserId(userId: string) {
    return this.prisma.student.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            avatar: true,
          },
        },
        personalTrainer: {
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
        studentInjuries: true,
      },
    });
  }

  async create(userId: string) {
    return this.prisma.student.create({
      data: {
        userId,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            avatar: true,
          },
        },
        studentInjuries: true,
      },
    });
  }

  async updateProfile(
    studentId: string,
    updateDto: UpdateStudentProfileDto,
  ) {
    const { dietaryRestrictions, preferences, ...rest } = updateDto;

    return this.prisma.student.update({
      where: { id: studentId },
      data: {
        ...rest,
        dietaryRestrictions: dietaryRestrictions
          ? JSON.stringify(dietaryRestrictions)
          : undefined,
        preferences: preferences ? JSON.stringify(preferences) : undefined,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            avatar: true,
          },
        },
        studentInjuries: true,
      },
    });
  }

  async updateObjective(studentId: string, objective: string) {
    return this.prisma.student.update({
      where: { id: studentId },
      data: { objective: objective as any },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            avatar: true,
          },
        },
      },
    });
  }

  async updateDietaryRestrictions(
    studentId: string,
    restrictions: string[],
  ) {
    return this.prisma.student.update({
      where: { id: studentId },
      data: { dietaryRestrictions: JSON.stringify(restrictions) },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            avatar: true,
          },
        },
      },
    });
  }

  async updatePreferences(studentId: string, preferences: string[]) {
    return this.prisma.student.update({
      where: { id: studentId },
      data: { preferences: JSON.stringify(preferences) },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            avatar: true,
          },
        },
      },
    });
  }

  // Student Injuries
  async findInjuries(studentId: string) {
    return this.prisma.studentInjury.findMany({
      where: { studentId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findInjuryById(injuryId: string) {
    return this.prisma.studentInjury.findUnique({
      where: { id: injuryId },
    });
  }

  async createInjury(
    studentId: string,
    createDto: CreateStudentInjuryDto,
  ) {
    return this.prisma.studentInjury.create({
      data: {
        studentId,
        ...createDto,
        restrictions: createDto.restrictions
          ? JSON.stringify(createDto.restrictions)
          : null,
      },
    });
  }

  async updateInjury(
    injuryId: string,
    updateDto: UpdateStudentInjuryDto,
  ) {
    const { restrictions, ...rest } = updateDto;
    return this.prisma.studentInjury.update({
      where: { id: injuryId },
      data: {
        ...rest,
        restrictions: restrictions
          ? JSON.stringify(restrictions)
          : undefined,
      },
    });
  }

  async deleteInjury(injuryId: string) {
    return this.prisma.studentInjury.delete({
      where: { id: injuryId },
    });
  }

  async findAll() {
    return this.prisma.student.findMany({
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            avatar: true,
          },
        },
        personalTrainer: {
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
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByPersonalTrainer(personalTrainerUserId: string) {
    // Primeiro buscar o personal trainer pelo userId
    const personalTrainer = await this.prisma.personalTrainer.findUnique({
      where: { userId: personalTrainerUserId },
    });

    if (!personalTrainer) {
      return [];
    }

    return this.prisma.student.findMany({
      where: {
        personalTrainerId: personalTrainer.id,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            avatar: true,
          },
        },
        personalTrainer: {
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
      orderBy: { createdAt: 'desc' },
    });
  }
}


