import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { MessagesService } from './messages.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { MessageResponseDto } from './dto/message-response.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('messages')
@Controller('messages')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Post()
  @Roles('ADMIN', 'PERSONAL', 'ALUNO')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Enviar uma mensagem' })
  @ApiResponse({ status: 201, description: 'Mensagem enviada com sucesso', type: MessageResponseDto })
  @ApiResponse({ status: 404, description: 'Receptor não encontrado' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  async create(@Body() createMessageDto: CreateMessageDto, @CurrentUser() user: any) {
    return this.messagesService.create(createMessageDto, user.id);
  }

  @Get('conversations')
  @Roles('ADMIN', 'PERSONAL', 'ALUNO')
  @ApiOperation({ summary: 'Listar todas as conversas do usuário' })
  @ApiResponse({ status: 200, description: 'Lista de conversas', type: [MessageResponseDto] })
  async getUserConversations(@CurrentUser() user: any) {
    return this.messagesService.getUserConversations(user.id);
  }

  @Get('available-users')
  @Roles('ADMIN', 'PERSONAL', 'ALUNO')
  @ApiOperation({ summary: 'Obter lista de usuários disponíveis para iniciar conversa' })
  @ApiResponse({ status: 200, description: 'Lista de usuários disponíveis' })
  async getAvailableUsers(@CurrentUser() user: any) {
    return this.messagesService.getAvailableUsers(user.id);
  }

  @Get('unread/count')
  @Roles('ADMIN', 'PERSONAL', 'ALUNO')
  @ApiOperation({ summary: 'Obter contador de mensagens não lidas' })
  @ApiResponse({ status: 200, description: 'Contador de mensagens não lidas', schema: { type: 'object', properties: { count: { type: 'number' } } } })
  async getUnreadCount(@CurrentUser() user: any) {
    const count = await this.messagesService.getUnreadCount(user.id);
    return { count };
  }

  @Get(':userId')
  @Roles('ADMIN', 'PERSONAL', 'ALUNO')
  @ApiOperation({ summary: 'Obter mensagens de uma conversa específica' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Número máximo de mensagens (padrão: 50)' })
  @ApiQuery({ name: 'cursor', required: false, type: String, description: 'Cursor para paginação' })
  @ApiResponse({ status: 200, description: 'Mensagens da conversa', type: [MessageResponseDto] })
  @ApiResponse({ status: 404, description: 'Usuário não encontrado' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  async getConversation(
    @Param('userId') otherUserId: string,
    @Query('limit') limit?: string,
    @Query('cursor') cursor?: string,
    @CurrentUser() user?: any,
  ) {
    const limitNum = limit ? parseInt(limit, 10) : 50;
    return this.messagesService.getConversation(user.id, otherUserId, limitNum, cursor);
  }

  @Put(':messageId/read')
  @Roles('ADMIN', 'PERSONAL', 'ALUNO')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Marcar uma mensagem como lida' })
  @ApiResponse({ status: 200, description: 'Mensagem marcada como lida', type: MessageResponseDto })
  @ApiResponse({ status: 404, description: 'Mensagem não encontrada' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  async markAsRead(@Param('messageId') messageId: string, @CurrentUser() user: any) {
    return this.messagesService.markAsRead(messageId, user.id);
  }

  @Put('conversation/:userId/read')
  @Roles('ADMIN', 'PERSONAL', 'ALUNO')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Marcar todas as mensagens de uma conversa como lidas' })
  @ApiResponse({ status: 200, description: 'Mensagens marcadas como lidas' })
  async markConversationAsRead(@Param('userId') otherUserId: string, @CurrentUser() user: any) {
    return this.messagesService.markConversationAsRead(user.id, otherUserId);
  }

}

