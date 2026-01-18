import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { StudentsRepository } from './students.repository';
import { UpdateStudentProfileDto } from './dto/update-student-profile.dto';
import { CreateStudentInjuryDto } from './dto/create-student-injury.dto';
import { UpdateStudentInjuryDto } from './dto/update-student-injury.dto';
import { UsersService } from '../users/users.service';

@Injectable()
export class StudentsService {
  constructor(
    private readonly studentsRepository: StudentsRepository,
    private readonly usersService: UsersService,
  ) {}

  async getProfile(studentId: string, currentUserId: string, currentUserRole: string) {
    const student = await this.studentsRepository.findById(studentId);
    if (!student) {
      throw new NotFoundException('Student not found');
    }

    // Verificar acesso: aluno só vê próprio perfil, personal vê alunos vinculados, admin vê todos
    if (currentUserRole === 'ALUNO' && student.userId !== currentUserId) {
      throw new ForbiddenException('You can only access your own profile');
    }

    if (currentUserRole === 'PERSONAL') {
      if (student.userId !== currentUserId && student.personalTrainerId) {
        // Verificar se o personal está vinculado a este aluno
        const personal = await this.usersService.findById(currentUserId);
        if (personal?.personalTrainer?.id !== student.personalTrainerId) {
          throw new ForbiddenException('You can only access profiles of your students');
        }
      } else if (student.userId !== currentUserId && !student.personalTrainerId) {
        throw new ForbiddenException('You can only access profiles of your students');
      }
    }

    // Parse JSON fields
    return {
      ...student,
      dietaryRestrictions: student.dietaryRestrictions
        ? JSON.parse(student.dietaryRestrictions as any)
        : [],
      preferences: student.preferences
        ? JSON.parse(student.preferences as any)
        : [],
      studentInjuries: student.studentInjuries.map((injury) => ({
        ...injury,
        restrictions: injury.restrictions
          ? JSON.parse(injury.restrictions as any)
          : null,
      })),
    };
  }

  async getProfileByUserId(userId: string) {
    const student = await this.studentsRepository.findByUserId(userId);
    if (!student) {
      // Se não existe, criar automaticamente
      return this.studentsRepository.create(userId);
    }

    return {
      ...student,
      dietaryRestrictions: student.dietaryRestrictions
        ? JSON.parse(student.dietaryRestrictions as any)
        : [],
      preferences: student.preferences
        ? JSON.parse(student.preferences as any)
        : [],
      studentInjuries: student.studentInjuries.map((injury) => ({
        ...injury,
        restrictions: injury.restrictions
          ? JSON.parse(injury.restrictions as any)
          : null,
      })),
    };
  }

  async updateProfile(
    studentId: string,
    updateDto: UpdateStudentProfileDto,
    currentUserId: string,
    currentUserRole: string,
  ) {
    // Verificar acesso
    await this.getProfile(studentId, currentUserId, currentUserRole);

    return this.studentsRepository.updateProfile(studentId, updateDto);
  }

  async updateObjective(
    studentId: string,
    objective: string,
    currentUserId: string,
    currentUserRole: string,
  ) {
    // Verificar acesso
    await this.getProfile(studentId, currentUserId, currentUserRole);

    return this.studentsRepository.updateObjective(studentId, objective);
  }

  async updateDietaryRestrictions(
    studentId: string,
    restrictions: string[],
    currentUserId: string,
    currentUserRole: string,
  ) {
    // Verificar acesso
    await this.getProfile(studentId, currentUserId, currentUserRole);

    return this.studentsRepository.updateDietaryRestrictions(
      studentId,
      restrictions,
    );
  }

  async updatePreferences(
    studentId: string,
    preferences: string[],
    currentUserId: string,
    currentUserRole: string,
  ) {
    // Verificar acesso
    await this.getProfile(studentId, currentUserId, currentUserRole);

    return this.studentsRepository.updatePreferences(studentId, preferences);
  }

  // Student Injuries
  async getInjuries(studentId: string, currentUserId: string, currentUserRole: string) {
    // Verificar acesso
    await this.getProfile(studentId, currentUserId, currentUserRole);

    const injuries = await this.studentsRepository.findInjuries(studentId);
    return injuries.map((injury) => ({
      ...injury,
      restrictions: injury.restrictions
        ? JSON.parse(injury.restrictions as any)
        : null,
    }));
  }

  async createInjury(
    studentId: string,
    createDto: CreateStudentInjuryDto,
    currentUserId: string,
    currentUserRole: string,
  ) {
    // Verificar acesso
    await this.getProfile(studentId, currentUserId, currentUserRole);

    return this.studentsRepository.createInjury(studentId, createDto);
  }

  async updateInjury(
    injuryId: string,
    updateDto: UpdateStudentInjuryDto,
    currentUserId: string,
    currentUserRole: string,
  ) {
    const injury = await this.studentsRepository.findInjuryById(injuryId);
    if (!injury) {
      throw new NotFoundException('Injury not found');
    }

    // Verificar acesso
    await this.getProfile(injury.studentId, currentUserId, currentUserRole);

    return this.studentsRepository.updateInjury(injuryId, updateDto);
  }

  async deleteInjury(
    injuryId: string,
    currentUserId: string,
    currentUserRole: string,
  ) {
    const injury = await this.studentsRepository.findInjuryById(injuryId);
    if (!injury) {
      throw new NotFoundException('Injury not found');
    }

    // Verificar acesso
    await this.getProfile(injury.studentId, currentUserId, currentUserRole);

    return this.studentsRepository.deleteInjury(injuryId);
  }

  async findAll() {
    return this.studentsRepository.findAll();
  }

  async findByPersonalTrainer(personalTrainerUserId: string) {
    return this.studentsRepository.findByPersonalTrainer(personalTrainerUserId);
  }
}


