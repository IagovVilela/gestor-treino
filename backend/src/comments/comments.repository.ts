import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCommentDto, EntityType } from './dto/create-comment.dto';

@Injectable()
export class CommentsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(createCommentDto: CreateCommentDto, userId: string) {
    return this.prisma.comment.create({
      data: {
        userId,
        entityType: createCommentDto.entityType as EntityType,
        entityId: createCommentDto.entityId,
        content: createCommentDto.content,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
      },
    });
  }

  async findByEntity(entityType: EntityType, entityId: string) {
    return this.prisma.comment.findMany({
      where: {
        entityType: entityType as EntityType,
        entityId,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });
  }

  async findById(id: string) {
    return this.prisma.comment.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
      },
    });
  }

  async update(id: string, content: string, userId: string) {
    // Verificar se o comentário pertence ao usuário
    const comment = await this.prisma.comment.findUnique({
      where: { id },
    });

    if (!comment || comment.userId !== userId) {
      throw new Error('Comment not found or user is not the owner');
    }

    return this.prisma.comment.update({
      where: { id },
      data: {
        content,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
      },
    });
  }

  async delete(id: string, userId: string) {
    // Verificar se o comentário pertence ao usuário
    const comment = await this.prisma.comment.findUnique({
      where: { id },
    });

    if (!comment) {
      throw new Error('Comment not found');
    }

    // Verificar se o usuário é o dono ou é admin
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (comment.userId !== userId && user?.role !== 'ADMIN') {
      throw new Error('User is not authorized to delete this comment');
    }

    return this.prisma.comment.delete({
      where: { id },
    });
  }
}



