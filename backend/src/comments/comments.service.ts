import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { CommentsRepository } from './comments.repository';
import { CreateCommentDto, EntityType } from './dto/create-comment.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CommentsService {
  constructor(
    private readonly commentsRepository: CommentsRepository,
    private readonly prisma: PrismaService,
  ) {}

  async create(createCommentDto: CreateCommentDto, userId: string) {
    // Verificar se a entidade existe
    await this.validateEntity(createCommentDto.entityType, createCommentDto.entityId);

    return this.commentsRepository.create(createCommentDto, userId);
  }

  async findByEntity(entityType: EntityType, entityId: string) {
    // Verificar se a entidade existe
    await this.validateEntity(entityType, entityId);

    return this.commentsRepository.findByEntity(entityType, entityId);
  }

  async update(id: string, content: string, userId: string) {
    try {
      return await this.commentsRepository.update(id, content, userId);
    } catch (error: any) {
      if (error.message.includes('not found')) {
        throw new NotFoundException('Comment not found');
      }
      throw new ForbiddenException(error.message);
    }
  }

  async delete(id: string, userId: string) {
    try {
      return await this.commentsRepository.delete(id, userId);
    } catch (error: any) {
      if (error.message.includes('not found')) {
        throw new NotFoundException('Comment not found');
      }
      throw new ForbiddenException(error.message);
    }
  }

  private async validateEntity(entityType: EntityType, entityId: string) {
    switch (entityType) {
      case EntityType.EXERCISE:
        const exercise = await this.prisma.exercise.findUnique({
          where: { id: entityId },
        });
        if (!exercise) {
          throw new NotFoundException('Exercise not found');
        }
        break;

      case EntityType.WORKOUT:
        const workout = await this.prisma.workout.findUnique({
          where: { id: entityId },
        });
        if (!workout) {
          throw new NotFoundException('Workout not found');
        }
        break;

      case EntityType.NUTRITION_PLAN:
        const nutritionPlan = await this.prisma.nutritionPlan.findUnique({
          where: { id: entityId },
        });
        if (!nutritionPlan) {
          throw new NotFoundException('Nutrition plan not found');
        }
        break;

      default:
        throw new NotFoundException('Invalid entity type');
    }
  }
}



