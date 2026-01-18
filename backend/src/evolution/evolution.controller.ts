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
  UseInterceptors,
  UploadedFiles,
  BadRequestException,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery, ApiConsumes } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { EvolutionService } from './evolution.service';
import { CreateEvolutionDto } from './dto/create-evolution.dto';
import { CreateLoadHistoryDto } from './dto/create-load-history.dto';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('evolution')
@Controller('evolution')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class EvolutionController {
  constructor(
    private evolutionService: EvolutionService,
    private prisma: PrismaService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Registrar evolução física' })
  @ApiResponse({ status: 201, description: 'Evolução registrada com sucesso' })
  @ApiResponse({ status: 404, description: 'Aluno não encontrado' })
  @ApiResponse({ status: 403, description: 'Sem permissão' })
  async createEvolution(
    @Body() createEvolutionDto: CreateEvolutionDto,
    @Query('studentId') studentId: string | undefined,
    @CurrentUser() user: any,
  ) {
    // Se não forneceu studentId, usar o próprio aluno
    let targetStudentId = studentId;

    if (!targetStudentId && user.role === 'ALUNO') {
      const student = await this.prisma.student.findUnique({
        where: { userId: user.id },
      });
      if (!student) {
        throw new Error('Aluno não encontrado');
      }
      targetStudentId = student.id;
    } else if (!targetStudentId) {
      throw new Error('studentId é obrigatório para PERSONAL e ADMIN');
    }

    return this.evolutionService.createEvolution(targetStudentId!, createEvolutionDto, user.id, user.role);
  }

  @Get(':studentId/history')
  @ApiOperation({ summary: 'Obter histórico de evolução física' })
  @ApiQuery({ name: 'limit', required: false, description: 'Limite de registros' })
  @ApiResponse({ status: 200, description: 'Histórico de evolução' })
  @ApiResponse({ status: 404, description: 'Aluno não encontrado' })
  async getEvolutionHistory(
    @Param('studentId') studentId: string,
    @Query('limit') limit?: string,
    @CurrentUser() user?: any,
  ) {
    // O studentId pode ser userId ou Student.id - o service vai tratar
    return this.evolutionService.getEvolutionHistory(
      studentId,
      user.id,
      user.role,
      limit ? parseInt(limit, 10) : undefined,
    );
  }

  @Put(':id')
  @ApiOperation({ summary: 'Atualizar registro de evolução' })
  @ApiResponse({ status: 200, description: 'Registro atualizado' })
  @ApiResponse({ status: 404, description: 'Registro não encontrado' })
  async updateEvolution(
    @Param('id') id: string,
    @Body() updateData: Partial<CreateEvolutionDto>,
    @CurrentUser() user: any,
  ) {
    return this.evolutionService.updateEvolution(id, updateData, user.id, user.role);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Deletar registro de evolução' })
  @ApiResponse({ status: 204, description: 'Registro deletado' })
  @ApiResponse({ status: 404, description: 'Registro não encontrado' })
  async deleteEvolution(@Param('id') id: string, @CurrentUser() user: any) {
    return this.evolutionService.deleteEvolution(id, user.id, user.role);
  }

  @Post('load')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Registrar histórico de carga' })
  @ApiResponse({ status: 201, description: 'Carga registrada com sucesso' })
  async createLoadHistory(
    @Body() createLoadHistoryDto: CreateLoadHistoryDto,
    @Query('studentId') studentId: string | undefined,
    @CurrentUser() user: any,
  ) {
    // Se não forneceu studentId, usar o próprio aluno
    let targetStudentId = studentId;

    if (!targetStudentId && user.role === 'ALUNO') {
      const student = await this.prisma.student.findUnique({
        where: { userId: user.id },
      });
      if (!student) {
        throw new Error('Aluno não encontrado');
      }
      targetStudentId = student.id;
    } else if (!targetStudentId) {
      throw new Error('studentId é obrigatório para PERSONAL e ADMIN');
    }

    return this.evolutionService.createLoadHistory(targetStudentId!, createLoadHistoryDto, user.id, user.role);
  }

  @Get(':studentId/loads')
  @ApiOperation({ summary: 'Obter histórico de cargas' })
  @ApiQuery({ name: 'exerciseId', required: false, description: 'Filtrar por exercício' })
  @ApiQuery({ name: 'limit', required: false, description: 'Limite de registros' })
  @ApiResponse({ status: 200, description: 'Histórico de cargas' })
  async getLoadHistory(
    @Param('studentId') studentId: string,
    @Query('exerciseId') exerciseId?: string,
    @Query('limit') limit?: string,
    @CurrentUser() user?: any,
  ) {
    return this.evolutionService.getLoadHistory(
      studentId,
      exerciseId,
      user.id,
      user.role,
      limit ? parseInt(limit, 10) : undefined,
    );
  }

  @Get(':studentId/weekly-volume')
  @ApiOperation({ summary: 'Obter volume semanal' })
  @ApiQuery({ name: 'startDate', required: true, description: 'Data inicial (ISO string)' })
  @ApiQuery({ name: 'endDate', required: true, description: 'Data final (ISO string)' })
  @ApiResponse({ status: 200, description: 'Volume semanal' })
  async getWeeklyVolume(
    @Param('studentId') studentId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @CurrentUser() user?: any,
  ) {
    return this.evolutionService.getWeeklyVolume(studentId, startDate, endDate, user.id, user.role);
  }

  @Get(':studentId/charts')
  @ApiOperation({ summary: 'Obter dados para gráficos' })
  @ApiQuery({ name: 'type', required: true, enum: ['weight', 'measurements', 'loads'], description: 'Tipo de gráfico' })
  @ApiResponse({ status: 200, description: 'Dados para gráficos' })
  async getChartData(
    @Param('studentId') studentId: string,
    @Query('type') type: 'weight' | 'measurements' | 'loads',
    @CurrentUser() user?: any,
  ) {
    return this.evolutionService.getChartData(studentId, type, user.id, user.role);
  }

  @Post('upload-photos')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ALUNO', 'PERSONAL', 'ADMIN')
  @UseInterceptors(
    FilesInterceptor('photos', 5, {
      storage: diskStorage({
        destination: (req, file, cb) => {
          const uploadPath = join(process.cwd(), 'uploads', 'evolution-photos');
          if (!existsSync(uploadPath)) {
            mkdirSync(uploadPath, { recursive: true });
          }
          cb(null, uploadPath);
        },
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          const ext = extname(file.originalname);
          cb(null, `evolution-${uniqueSuffix}${ext}`);
        },
      }),
      fileFilter: (req, file, cb) => {
        const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        const allowedExts = ['.jpg', '.jpeg', '.png', '.webp'];
        const ext = extname(file.originalname).toLowerCase();
        const isValidMime = allowedMimes.includes(file.mimetype);
        const isValidExt = allowedExts.includes(ext);
        if (isValidMime && isValidExt) {
          cb(null, true);
        } else {
          cb(new BadRequestException(`Tipo de arquivo não permitido. Use: ${allowedExts.join(', ')}`), false);
        }
      },
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  @ApiBearerAuth('JWT-auth')
  @ApiConsumes('multipart/form-data')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Upload de fotos de evolução (ALUNO/PERSONAL/ADMIN)' })
  @ApiResponse({ status: 201, description: 'Fotos enviadas com sucesso' })
  @ApiResponse({ status: 400, description: 'Arquivo inválido ou muito grande' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  async uploadPhotos(@UploadedFiles() files: Express.Multer.File[]) {
    if (!files || files.length === 0) {
      throw new BadRequestException('Nenhuma foto foi enviada');
    }
    const photoUrls = files.map((file) => `/uploads/evolution-photos/${file.filename}`);
    return {
      photos: photoUrls,
      count: files.length,
      files: files.map((file) => ({
        url: `/uploads/evolution-photos/${file.filename}`,
        filename: file.filename,
        size: file.size,
        mimetype: file.mimetype,
      })),
    };
  }
}

