import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { NotificationsRepository } from './notifications.repository';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { NotificationType } from '@prisma/client';

@Injectable()
export class NotificationsService {
  private notificationsGateway: any;

  constructor(
    private readonly notificationsRepository: NotificationsRepository,
  ) {}

  // Método para injetar o gateway (chamado pelo módulo)
  setGateway(gateway: any) {
    this.notificationsGateway = gateway;
  }

  async create(createNotificationDto: CreateNotificationDto) {
    const notification = await this.notificationsRepository.create(createNotificationDto);
    
    // Emitir evento WebSocket para atualização em tempo real
    if (this.notificationsGateway) {
      this.notificationsGateway.emitNewNotification(notification);
    }
    
    return notification;
  }

  // Métodos auxiliares para criar notificações automáticas
  async createWorkoutNotification(userId: string, workoutName: string) {
    return this.create({
      userId,
      type: NotificationType.WORKOUT,
      title: 'Treino do Dia',
      message: `Você tem um treino agendado: ${workoutName}`,
    });
  }

  async createMessageNotification(userId: string, senderName: string) {
    return this.create({
      userId,
      type: NotificationType.MESSAGE,
      title: 'Nova Mensagem',
      message: `Você recebeu uma nova mensagem de ${senderName}`,
    });
  }

  async createFeedbackNotification(userId: string, studentName: string) {
    return this.create({
      userId,
      type: NotificationType.FEEDBACK,
      title: 'Novo Feedback',
      message: `${studentName} enviou feedback sobre o treino`,
    });
  }

  async createNutritionNotification(userId: string, message: string) {
    return this.create({
      userId,
      type: 'NUTRITION' as NotificationType,
      title: 'Aviso Nutricional',
      message,
    });
  }

  async createEvolutionNotification(userId: string, message: string) {
    return this.create({
      userId,
      type: 'EVOLUTION' as NotificationType,
      title: 'Evolução Física',
      message,
    });
  }

  async findByUserId(userId: string, unreadOnly = false, limit?: number) {
    return this.notificationsRepository.findByUserId(userId, { unreadOnly, limit });
  }

  async markAsRead(id: string, userId: string) {
    const notification = await this.notificationsRepository.findById(id);
    if (!notification) {
      throw new NotFoundException('Notification not found');
    }
    if (notification.userId !== userId) {
      throw new ForbiddenException('You can only mark your own notifications as read');
    }
    return this.notificationsRepository.markAsRead(id);
  }

  async markAllAsRead(userId: string) {
    return this.notificationsRepository.markAllAsRead(userId);
  }

  async getUnreadCount(userId: string) {
    return this.notificationsRepository.getUnreadCount(userId);
  }

  async delete(id: string, userId: string) {
    const notification = await this.notificationsRepository.findById(id);
    if (!notification) {
      throw new NotFoundException('Notification not found');
    }
    if (notification.userId !== userId) {
      throw new ForbiddenException('You can only delete your own notifications');
    }
    return this.notificationsRepository.delete(id);
  }
}

