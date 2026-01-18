import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiQuery,
} from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { NotificationResponseDto } from './dto/notification-response.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('notifications')
@Controller('notifications')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post()
  @Roles('ADMIN', 'PERSONAL', 'ALUNO')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Criar uma nova notificação (ADMIN/PERSONAL)' })
  @ApiResponse({
    status: 201,
    description: 'Notificação criada com sucesso',
    type: NotificationResponseDto,
  })
  async create(@Body() createNotificationDto: CreateNotificationDto) {
    return this.notificationsService.create(createNotificationDto);
  }

  @Get('unread/count')
  @Roles('ADMIN', 'PERSONAL', 'ALUNO')
  @ApiOperation({ summary: 'Obter contador de notificações não lidas' })
  @ApiResponse({
    status: 200,
    description: 'Contador de notificações não lidas',
    schema: { type: 'object', properties: { count: { type: 'number' } } },
  })
  async getUnreadCount(@CurrentUser() user: any) {
    const count = await this.notificationsService.getUnreadCount(user.id);
    return { count };
  }

  @Get()
  @Roles('ADMIN', 'PERSONAL', 'ALUNO')
  @ApiOperation({ summary: 'Listar notificações do usuário logado' })
  @ApiQuery({ name: 'unreadOnly', required: false, type: Boolean, description: 'Apenas não lidas' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Limite de resultados' })
  @ApiResponse({
    status: 200,
    description: 'Lista de notificações',
    type: [NotificationResponseDto],
  })
  async findByUserId(
    @CurrentUser() user: any,
    @Query('unreadOnly') unreadOnly?: string,
    @Query('limit') limit?: string,
  ) {
    const unreadOnlyBool = unreadOnly === 'true';
    const limitNum = limit ? parseInt(limit, 10) : undefined;
    return this.notificationsService.findByUserId(user.id, unreadOnlyBool, limitNum);
  }

  @Put('read-all')
  @Roles('ADMIN', 'PERSONAL', 'ALUNO')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Marcar todas as notificações como lidas' })
  @ApiResponse({ status: 200, description: 'Todas as notificações marcadas como lidas' })
  async markAllAsRead(@CurrentUser() user: any) {
    return this.notificationsService.markAllAsRead(user.id);
  }

  @Put(':id/read')
  @Roles('ADMIN', 'PERSONAL', 'ALUNO')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Marcar uma notificação como lida' })
  @ApiResponse({
    status: 200,
    description: 'Notificação marcada como lida',
    type: NotificationResponseDto,
  })
  async markAsRead(@Param('id') id: string, @CurrentUser() user: any) {
    return this.notificationsService.markAsRead(id, user.id);
  }

  @Delete(':id')
  @Roles('ADMIN', 'PERSONAL', 'ALUNO')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Deletar uma notificação' })
  @ApiResponse({ status: 204, description: 'Notificação deletada' })
  async delete(@Param('id') id: string, @CurrentUser() user: any) {
    return this.notificationsService.delete(id, user.id);
  }
}

