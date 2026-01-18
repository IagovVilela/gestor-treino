import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { Injectable, Logger } from '@nestjs/common';
import { MessagesService } from './messages.service';

interface AuthenticatedSocket extends Socket {
  userId?: string;
}

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  },
  namespace: '/messages',
})
@Injectable()
export class MessagesGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(MessagesGateway.name);
  private connectedUsers = new Map<string, string>(); // userId -> socketId

  constructor(
    private jwtService: JwtService,
    private messagesService: MessagesService,
  ) {}

  async handleConnection(client: AuthenticatedSocket) {
    try {
      // Autenticar via token JWT
      const token = client.handshake.auth?.token || client.handshake.headers?.authorization?.replace('Bearer ', '');
      
      if (!token) {
        this.logger.warn(`Connection rejected: No token provided`);
        client.disconnect();
        return;
      }

      try {
        const payload = this.jwtService.verify(token);
        client.userId = payload.id;
        
        // Armazenar conexão do usuário
        this.connectedUsers.set(payload.id, client.id);
        
        // Adicionar usuário a uma sala com seu próprio ID para receber mensagens diretas
        client.join(`user:${payload.id}`);
        
        this.logger.log(`User ${payload.id} connected (socket: ${client.id})`);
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
      this.logger.log(`User ${client.userId} disconnected`);
    }
  }

  // Emitir nova mensagem para os usuários envolvidos na conversa
  emitNewMessage(message: any) {
    // Enviar para o remetente
    this.server.to(`user:${message.senderId}`).emit('newMessage', message);
    
    // Enviar para o destinatário
    this.server.to(`user:${message.receiverId}`).emit('newMessage', message);
    
    // Também emitir evento de atualização de conversas
    this.server.to(`user:${message.senderId}`).emit('conversationUpdated');
    this.server.to(`user:${message.receiverId}`).emit('conversationUpdated');
    
    this.logger.log(`Message ${message.id} emitted to users ${message.senderId} and ${message.receiverId}`);
  }

  // Emitir quando uma mensagem é marcada como lida
  emitMessageRead(messageId: string, userId: string, otherUserId: string) {
    this.server.to(`user:${otherUserId}`).emit('messageRead', { messageId, readBy: userId });
    this.logger.log(`Message ${messageId} marked as read by ${userId}`);
  }
}



