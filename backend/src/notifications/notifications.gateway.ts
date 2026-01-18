import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { Injectable, Logger } from '@nestjs/common';

interface AuthenticatedSocket extends Socket {
  userId?: string;
}

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  },
  namespace: '/notifications',
})
@Injectable()
export class NotificationsGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(NotificationsGateway.name);
  private connectedUsers = new Map<string, string>(); // userId -> socketId

  constructor(private jwtService: JwtService) {}

  async handleConnection(client: AuthenticatedSocket) {
    try {
      const token = client.handshake.auth?.token || client.handshake.headers?.authorization?.replace('Bearer ', '');
      
      if (!token) {
        this.logger.warn(`Connection rejected: No token provided`);
        client.disconnect();
        return;
      }

      try {
        const payload = this.jwtService.verify(token);
        client.userId = payload.id;
        
        this.connectedUsers.set(payload.id, client.id);
        client.join(`user:${payload.id}`);
        
        this.logger.log(`User ${payload.id} connected to notifications (socket: ${client.id})`);
      } catch (error) {
        this.logger.warn(`Connection rejected: Invalid token`);
        client.disconnect();
      }
    } catch (error) {
      this.logger.error(`Error handling connection: ${error.message}`);
      client.disconnect();
    }
  }

  handleDisconnect(client: AuthenticatedSocket) {
    if (client.userId) {
      this.connectedUsers.delete(client.userId);
      this.logger.log(`User ${client.userId} disconnected from notifications`);
    }
  }

  // Emitir nova notificação para o usuário
  emitNewNotification(notification: any) {
    this.server.to(`user:${notification.userId}`).emit('newNotification', notification);
    this.logger.log(`Notification ${notification.id} emitted to user ${notification.userId}`);
  }

  // Emitir atualização de contador
  emitUnreadCountUpdate(userId: string, count: number) {
    this.server.to(`user:${userId}`).emit('unreadCountUpdate', { count });
  }
}



