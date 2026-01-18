import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMessageDto } from './dto/create-message.dto';

@Injectable()
export class MessagesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(createMessageDto: CreateMessageDto, senderId: string) {
    return this.prisma.message.create({
      data: {
        senderId,
        receiverId: createMessageDto.receiverId,
        content: createMessageDto.content,
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
        receiver: {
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

  async findConversation(userId1: string, userId2: string, limit = 50, cursor?: string) {
    const where = {
      OR: [
        {
          senderId: userId1,
          receiverId: userId2,
        },
        {
          senderId: userId2,
          receiverId: userId1,
        },
      ],
    };

    if (cursor) {
      return this.prisma.message.findMany({
        where: {
          ...where,
          id: {
            lt: cursor,
          },
        },
        include: {
          sender: {
            select: {
              id: true,
              name: true,
              email: true,
              avatar: true,
            },
          },
          receiver: {
            select: {
              id: true,
              name: true,
              email: true,
              avatar: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        take: limit,
      });
    }

    return this.prisma.message.findMany({
      where,
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
        receiver: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: limit,
    });
  }

  async findUserConversations(userId: string) {
    // Buscar todas as conversas onde o usuário é remetente ou receptor
    const sentMessages = await this.prisma.message.findMany({
      where: {
        senderId: userId,
      },
      include: {
        receiver: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      distinct: ['receiverId'],
    });

    const receivedMessages = await this.prisma.message.findMany({
      where: {
        receiverId: userId,
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      distinct: ['senderId'],
    });

    // Combinar e agrupar por usuário
    const conversationsMap = new Map();

    // Processar mensagens enviadas
    sentMessages.forEach((msg) => {
      const otherUserId = msg.receiverId;
      if (!conversationsMap.has(otherUserId)) {
        conversationsMap.set(otherUserId, {
          userId: otherUserId,
          user: msg.receiver,
          lastMessage: msg,
          unreadCount: 0,
        });
      } else {
        const existing = conversationsMap.get(otherUserId);
        if (msg.createdAt > existing.lastMessage.createdAt) {
          existing.lastMessage = msg;
        }
      }
    });

    // Processar mensagens recebidas
    receivedMessages.forEach((msg) => {
      const otherUserId = msg.senderId;
      if (!conversationsMap.has(otherUserId)) {
        conversationsMap.set(otherUserId, {
          userId: otherUserId,
          user: msg.sender,
          lastMessage: msg,
          unreadCount: 0,
        });
      } else {
        const existing = conversationsMap.get(otherUserId);
        if (msg.createdAt > existing.lastMessage.createdAt) {
          existing.lastMessage = msg;
        }
        // Contar não lidas
        if (!msg.readAt && msg.receiverId === userId) {
          existing.unreadCount += 1;
        }
      }
    });

    // Contar mensagens não lidas para cada conversa
    for (const [otherUserId, conversation] of conversationsMap.entries()) {
      const unreadCount = await this.prisma.message.count({
        where: {
          senderId: otherUserId,
          receiverId: userId,
          readAt: null,
        },
      });
      conversation.unreadCount = unreadCount;
    }

    return Array.from(conversationsMap.values());
  }

  async markAsRead(messageId: string, userId: string) {
    // Verificar se a mensagem pertence ao usuário
    const message = await this.prisma.message.findUnique({
      where: { id: messageId },
    });

    if (!message || message.receiverId !== userId) {
      throw new Error('Message not found or user is not the receiver');
    }

    return this.prisma.message.update({
      where: { id: messageId },
      data: {
        readAt: new Date(),
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
        receiver: {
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

  async markConversationAsRead(userId: string, otherUserId: string) {
    return this.prisma.message.updateMany({
      where: {
        senderId: otherUserId,
        receiverId: userId,
        readAt: null,
      },
      data: {
        readAt: new Date(),
      },
    });
  }

  async getUnreadCount(userId: string) {
    return this.prisma.message.count({
      where: {
        receiverId: userId,
        readAt: null,
      },
    });
  }
}



