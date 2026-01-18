import { Injectable, NotFoundException, ForbiddenException, Optional, Inject } from '@nestjs/common';
import { MessagesRepository } from './messages.repository';
import { CreateMessageDto } from './dto/create-message.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MessagesService {
  private messagesGateway: any;

  constructor(
    private readonly messagesRepository: MessagesRepository,
    private readonly prisma: PrismaService,
  ) {}

  // Método para injetar o gateway (chamado pelo módulo)
  setGateway(gateway: any) {
    this.messagesGateway = gateway;
  }

  async create(createMessageDto: CreateMessageDto, senderId: string) {
    // Verificar se o receptor existe
    const receiver = await this.prisma.user.findUnique({
      where: { id: createMessageDto.receiverId },
    });

    if (!receiver) {
      throw new NotFoundException('Receiver not found');
    }

    // Verificar se o remetente não está tentando enviar para si mesmo
    if (senderId === createMessageDto.receiverId) {
      throw new ForbiddenException('Cannot send message to yourself');
    }

    const message = await this.messagesRepository.create(createMessageDto, senderId);
    
    // Emitir evento WebSocket para atualização em tempo real
    if (this.messagesGateway) {
      this.messagesGateway.emitNewMessage(message);
    }
    
    return message;
  }

  async getConversation(userId: string, otherUserId: string, limit = 50, cursor?: string) {
    // Verificar se o outro usuário existe
    const otherUser = await this.prisma.user.findUnique({
      where: { id: otherUserId },
    });

    if (!otherUser) {
      throw new NotFoundException('User not found');
    }

    // Verificar se o usuário tem permissão para ver esta conversa
    if (userId !== otherUserId) {
      // Verificar se há alguma mensagem entre os dois usuários
      const hasMessages = await this.prisma.message.findFirst({
        where: {
          OR: [
            {
              senderId: userId,
              receiverId: otherUserId,
            },
            {
              senderId: otherUserId,
              receiverId: userId,
            },
          ],
        },
      });

      // Se não há mensagens e o usuário não é personal/aluno relacionado, negar acesso
      if (!hasMessages) {
        // Verificar relacionamento personal-aluno
        const user = await this.prisma.user.findUnique({
          where: { id: userId },
          include: {
            student: {
              include: {
                personalTrainer: true,
              },
            },
            personalTrainer: {
              include: {
                students: true,
              },
            },
          },
        });

        const otherUserFull = await this.prisma.user.findUnique({
          where: { id: otherUserId },
          include: {
            student: {
              include: {
                personalTrainer: true,
              },
            },
            personalTrainer: {
              include: {
                students: true,
              },
            },
          },
        });

        // Verificar se há relacionamento personal-aluno
        const isRelated =
          (user?.student?.personalTrainer?.userId === otherUserId) ||
          (user?.personalTrainer?.students.some((s) => s.userId === otherUserId)) ||
          (otherUserFull?.student?.personalTrainer?.userId === userId) ||
          (otherUserFull?.personalTrainer?.students.some((s) => s.userId === userId));

        if (!isRelated && user?.role !== 'ADMIN') {
          throw new ForbiddenException('You can only message users you have a relationship with');
        }
      }
    }

    const messages = await this.messagesRepository.findConversation(userId, otherUserId, limit, cursor);
    return messages.reverse(); // Retornar em ordem cronológica (mais antiga primeiro)
  }

  async getUserConversations(userId: string) {
    return this.messagesRepository.findUserConversations(userId);
  }

  async markAsRead(messageId: string, userId: string) {
    try {
      return await this.messagesRepository.markAsRead(messageId, userId);
    } catch (error: any) {
      if (error.message.includes('not found')) {
        throw new NotFoundException('Message not found');
      }
      throw new ForbiddenException(error.message);
    }
  }

  async markConversationAsRead(userId: string, otherUserId: string) {
    return this.messagesRepository.markConversationAsRead(userId, otherUserId);
  }

  async getUnreadCount(userId: string) {
    return this.messagesRepository.getUnreadCount(userId);
  }

  async getAvailableUsers(userId: string) {
    console.log(`[MessagesService] getAvailableUsers called for userId: ${userId}`);
    
    // Verificar se o usuário existe primeiro
    const userExists = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!userExists) {
      console.log(`[MessagesService] User not found: ${userId}`);
      throw new NotFoundException('User not found');
    }

    // Buscar informações do usuário atual com relacionamentos
    const currentUser = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        student: {
          include: {
            personalTrainer: {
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
            },
          },
        },
        personalTrainer: {
          include: {
            students: {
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
            },
          },
        },
      },
    });

    if (!currentUser) {
      throw new NotFoundException('User not found');
    }

    const availableUsers: Array<{
      id: string;
      name: string;
      email: string;
      avatar?: string;
    }> = [];

    // Se for aluno, adicionar seu personal trainer
    if (currentUser.student?.personalTrainer?.user) {
      availableUsers.push({
        id: currentUser.student.personalTrainer.user.id,
        name: currentUser.student.personalTrainer.user.name,
        email: currentUser.student.personalTrainer.user.email,
        avatar: currentUser.student.personalTrainer.user.avatar || undefined,
      });
    }

    // Se for personal trainer, adicionar todos os seus alunos
    if (currentUser.personalTrainer?.students) {
      currentUser.personalTrainer.students.forEach((student) => {
        if (student.user) {
          availableUsers.push({
            id: student.user.id,
            name: student.user.name,
            email: student.user.email,
            avatar: student.user.avatar || undefined,
          });
        }
      });
    }

    // Remover duplicatas e o próprio usuário
    const uniqueUsers = availableUsers.filter(
      (user, index, self) =>
        index === self.findIndex((u) => u.id === user.id) && user.id !== userId,
    );

    console.log(`[MessagesService] Found ${uniqueUsers.length} available users for userId: ${userId}`);
    return uniqueUsers;
  }
}

