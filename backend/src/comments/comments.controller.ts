import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { CommentsService } from './comments.service';
import { CreateCommentDto, EntityType } from './dto/create-comment.dto';
import { CommentResponseDto } from './dto/comment-response.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('comments')
@Controller('comments')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Post()
  @Roles('ADMIN', 'PERSONAL', 'ALUNO')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Criar um comentário' })
  @ApiResponse({ status: 201, description: 'Comentário criado com sucesso', type: CommentResponseDto })
  @ApiResponse({ status: 404, description: 'Entidade não encontrada' })
  async create(@Body() createCommentDto: CreateCommentDto, @CurrentUser() user: any) {
    return this.commentsService.create(createCommentDto, user.id);
  }

  @Get(':entityType/:entityId')
  @Roles('ADMIN', 'PERSONAL', 'ALUNO')
  @ApiOperation({ summary: 'Obter comentários de uma entidade' })
  @ApiResponse({ status: 200, description: 'Lista de comentários', type: [CommentResponseDto] })
  @ApiResponse({ status: 404, description: 'Entidade não encontrada' })
  async findByEntity(
    @Param('entityType') entityType: EntityType,
    @Param('entityId') entityId: string,
  ) {
    return this.commentsService.findByEntity(entityType, entityId);
  }

  @Put(':id')
  @Roles('ADMIN', 'PERSONAL', 'ALUNO')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Atualizar um comentário' })
  @ApiResponse({ status: 200, description: 'Comentário atualizado com sucesso', type: CommentResponseDto })
  @ApiResponse({ status: 404, description: 'Comentário não encontrado' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  async update(
    @Param('id') id: string,
    @Body('content') content: string,
    @CurrentUser() user: any,
  ) {
    return this.commentsService.update(id, content, user.id);
  }

  @Delete(':id')
  @Roles('ADMIN', 'PERSONAL', 'ALUNO')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Deletar um comentário' })
  @ApiResponse({ status: 204, description: 'Comentário deletado com sucesso' })
  @ApiResponse({ status: 404, description: 'Comentário não encontrado' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  async delete(@Param('id') id: string, @CurrentUser() user: any) {
    await this.commentsService.delete(id, user.id);
  }
}



