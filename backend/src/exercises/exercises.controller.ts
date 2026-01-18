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
  HttpException,
  Res,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { existsSync, mkdirSync } from 'fs';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiQuery,
} from '@nestjs/swagger';
import { ExercisesService } from './exercises.service';
import { ExerciseDBService } from './exercisedb.service';
import { YouTubeService, YouTubeVideo } from './youtube.service';
import { CreateExerciseDto } from './dto/create-exercise.dto';
import { UpdateExerciseDto } from './dto/update-exercise.dto';
import { CreateSubstitutionDto } from './dto/create-substitution.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('exercises')
@Controller('exercises')
export class ExercisesController {
  constructor(
    private readonly exercisesService: ExercisesService,
    private readonly exerciseDBService: ExerciseDBService,
    private readonly youtubeService: YouTubeService,
  ) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Listar exercícios (público)' })
  @ApiQuery({ name: 'search', required: false, description: 'Buscar por nome ou descrição' })
  @ApiQuery({ name: 'equipment', required: false, description: 'Filtrar por equipamento' })
  @ApiQuery({ name: 'level', required: false, description: 'Filtrar por nível (iniciante, intermediario, avancado)' })
  @ApiQuery({ name: 'muscleGroup', required: false, description: 'Filtrar por grupo muscular' })
  @ApiQuery({ name: 'category', required: false, description: 'Filtrar por categoria (força, hipertrofia, cardio, mobilidade, equilíbrio, alongamento, pliometria, reabilitação)' })
  @ApiQuery({ name: 'page', required: false, description: 'Página (padrão: 1)' })
  @ApiQuery({ name: 'limit', required: false, description: 'Itens por página (padrão: 10)' })
  @ApiResponse({ status: 200, description: 'Lista de exercícios' })
  async findAll(
    @Query('search') search?: string,
    @Query('equipment') equipment?: string,
    @Query('level') level?: string,
    @Query('muscleGroup') muscleGroup?: string,
    @Query('category') category?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.exercisesService.findAll({
      search,
      equipment,
      level,
      muscleGroup,
      category,
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
    });
  }

  @Get(':id/youtube-video')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'PERSONAL', 'ALUNO')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Buscar vídeo do YouTube para um exercício (prioriza mais visualizações)' })
  @ApiResponse({ status: 200, description: 'Vídeo do YouTube encontrado' })
  @ApiResponse({ status: 404, description: 'Vídeo não encontrado' })
  async getExerciseYouTubeVideo(@Param('id') id: string): Promise<YouTubeVideo> {
    try {
      const exercise = await this.exercisesService.findOne(id);
      
      if (!exercise) {
        throw new HttpException(
          {
            statusCode: HttpStatus.NOT_FOUND,
            message: 'Exercício não encontrado',
            error: 'Not Found',
          },
          HttpStatus.NOT_FOUND,
        );
      }

      // Converter targetMuscles para string[] se necessário
      let targetMusclesArray: string[] = [];
      if (exercise.targetMuscles) {
        if (Array.isArray(exercise.targetMuscles)) {
          targetMusclesArray = exercise.targetMuscles.map((m: any) => String(m));
        }
      }

      // Buscar vídeo do YouTube
      const video = await this.youtubeService.searchExerciseVideo(
        exercise.name,
        targetMusclesArray,
        exercise.equipment,
      );

      if (!video) {
        throw new HttpException(
          {
            statusCode: HttpStatus.NOT_FOUND,
            message: 'Nenhum vídeo do YouTube encontrado para este exercício',
            error: 'Not Found',
          },
          HttpStatus.NOT_FOUND,
        );
      }

      return video;
    } catch (error: any) {
      console.error('[ExercisesController] Erro ao buscar vídeo do YouTube:', error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        {
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
          message: error.message || 'Erro ao buscar vídeo do YouTube',
          error: 'Internal Server Error',
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Obter exercício por ID (público)' })
  @ApiResponse({ status: 200, description: 'Detalhes do exercício' })
  @ApiResponse({ status: 404, description: 'Exercício não encontrado' })
  async findOne(@Param('id') id: string) {
    return this.exercisesService.findOne(id);
  }

  @Post('upload-video')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'PERSONAL')
  @UseInterceptors(
    FileInterceptor('video', {
      storage: diskStorage({
        destination: (req, file, cb) => {
          const uploadPath = join(process.cwd(), 'uploads', 'videos');
          // Criar diretório se não existir
          if (!existsSync(uploadPath)) {
            mkdirSync(uploadPath, { recursive: true });
          }
          cb(null, uploadPath);
        },
        filename: (req, file, cb) => {
          // Gerar nome único para o arquivo
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          const ext = extname(file.originalname);
          cb(null, `exercise-${uniqueSuffix}${ext}`);
        },
      }),
      fileFilter: (req, file, cb) => {
        // Aceitar apenas vídeos
        const allowedMimes = [
          'video/mp4',
          'video/mpeg',
          'video/quicktime',
          'video/x-msvideo',
          'video/webm',
        ];
        const allowedExts = ['.mp4', '.mov', '.avi', '.webm', '.mpeg'];
        
        const ext = extname(file.originalname).toLowerCase();
        const isValidMime = allowedMimes.includes(file.mimetype);
        const isValidExt = allowedExts.includes(ext);
        
        if (isValidMime && isValidExt) {
          cb(null, true);
        } else {
          cb(
            new BadRequestException(
              `Tipo de arquivo não permitido. Use: ${allowedExts.join(', ')}`,
            ),
            false,
          );
        }
      },
      limits: {
        fileSize: 100 * 1024 * 1024, // 100MB
      },
    }),
  )
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Upload de vídeo para exercício (ADMIN/PERSONAL)' })
  @ApiResponse({ status: 201, description: 'Vídeo enviado com sucesso' })
  @ApiResponse({ status: 400, description: 'Arquivo inválido ou muito grande' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  async uploadVideo(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Nenhum arquivo foi enviado');
    }

    const videoUrl = `/uploads/videos/${file.filename}`;
    
    return {
      videoUrl,
      filename: file.filename,
      size: file.size,
      mimetype: file.mimetype,
    };
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'PERSONAL')
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Criar exercício (ADMIN/PERSONAL)' })
  @ApiResponse({ status: 201, description: 'Exercício criado com sucesso' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  async create(@Body() createExerciseDto: CreateExerciseDto) {
    return this.exercisesService.create(createExerciseDto);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'PERSONAL')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Atualizar exercício (ADMIN/PERSONAL)' })
  @ApiResponse({ status: 200, description: 'Exercício atualizado' })
  @ApiResponse({ status: 404, description: 'Exercício não encontrado' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  async update(
    @Param('id') id: string,
    @Body() updateExerciseDto: UpdateExerciseDto,
  ) {
    return this.exercisesService.update(id, updateExerciseDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Deletar exercício (apenas ADMIN)' })
  @ApiResponse({ status: 204, description: 'Exercício deletado' })
  @ApiResponse({ status: 404, description: 'Exercício não encontrado' })
  @ApiResponse({ status: 403, description: 'Acesso negado' })
  async remove(@Param('id') id: string) {
    return this.exercisesService.remove(id);
  }

  @Public()
  @Get(':id/similar')
  @ApiOperation({ summary: 'Obter exercícios similares (público)' })
  @ApiResponse({ status: 200, description: 'Lista de exercícios similares' })
  @ApiResponse({ status: 404, description: 'Exercício não encontrado' })
  async findSimilar(@Param('id') id: string) {
    return this.exercisesService.findSimilarExercises(id);
  }

  @Public()
  @Get(':id/substitutions')
  @ApiOperation({ summary: 'Obter substituições do exercício (público)' })
  @ApiQuery({ name: 'studentId', required: false, description: 'ID do aluno para filtrar contraindicações' })
  @ApiResponse({ status: 200, description: 'Lista de substituições' })
  @ApiResponse({ status: 404, description: 'Exercício não encontrado' })
  async findSubstitutions(
    @Param('id') id: string,
    @Query('studentId') studentId?: string,
  ) {
    return this.exercisesService.findSubstitutions(id, studentId);
  }

  @Post(':id/substitutions')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PERSONAL', 'ADMIN')
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Criar substituição manual (PERSONAL/ADMIN)' })
  @ApiResponse({ status: 201, description: 'Substituição criada com sucesso' })
  @ApiResponse({ status: 404, description: 'Exercício não encontrado' })
  async createSubstitution(
    @Param('id') id: string,
    @Body() createSubstitutionDto: CreateSubstitutionDto,
  ) {
    return this.exercisesService.createSubstitution(id, createSubstitutionDto);
  }

  @Get(':id/contraindications')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Verificar contraindicações para o aluno logado' })
  @ApiResponse({ status: 200, description: 'Avisos de contraindicação' })
  @ApiResponse({ status: 404, description: 'Exercício ou aluno não encontrado' })
  async checkContraindications(
    @Param('id') id: string,
    @CurrentUser() user: any,
  ) {
    return this.exercisesService.checkContraindications(id, user.id);
  }

  @Get('for-student/:studentId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Listar exercícios seguros para um aluno (filtra contraindicações)' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'equipment', required: false })
  @ApiQuery({ name: 'level', required: false })
  @ApiQuery({ name: 'muscleGroup', required: false })
  @ApiResponse({ status: 200, description: 'Lista de exercícios seguros' })
  async findSafeForStudent(
    @Param('studentId') studentId: string,
    @Query('search') search?: string,
    @Query('equipment') equipment?: string,
    @Query('level') level?: string,
    @Query('muscleGroup') muscleGroup?: string,
  ) {
    return this.exercisesService.findSafeExercisesForStudent(studentId, {
      search,
      equipment,
      level,
      muscleGroup,
    });
  }

  // EXERCISEDB API - Teste de conexão
  @Get('exercisedb/test')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'PERSONAL')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Testar conexão com API ExerciseDB (ADMIN/PERSONAL)' })
  @ApiResponse({ status: 200, description: 'Conexão OK' })
  async testExerciseDBConnection() {
    try {
      const response = await this.exerciseDBService.searchExercises({ limit: 1 });
      return {
        success: true,
        message: 'Conexão com API ExerciseDB OK',
        count: response.count,
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.message || 'Erro ao conectar com API ExerciseDB',
        error: error.response?.data || error.message,
      };
    }
  }

  // EXERCISEDB API - Buscar TODOS os exercícios
  @Get('exercisedb/all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'PERSONAL')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Buscar todos os exercícios da biblioteca ExerciseDB (ADMIN/PERSONAL)' })
  @ApiQuery({ name: 'limit', required: false, description: 'Limite de resultados' })
  @ApiResponse({ status: 200, description: 'Lista completa de exercícios do ExerciseDB' })
  async getAllExerciseDBExercises(@Query('limit') limit?: string) {
    try {
      const exercises = await this.exerciseDBService.getAllExercises(
        limit ? parseInt(limit, 10) : undefined,
      );

      const convertedExercises = await Promise.all(
        exercises.results.map(async (ex) => {
          try {
            const converted = await this.exerciseDBService.convertExerciseDBToOurFormat(ex);
            return {
              ...converted,
              exercisedbId: ex.id,
              difficulty: ex.difficulty,
              category: ex.category,
            };
          } catch (conversionError: any) {
            console.error(`Erro ao converter exercício ${ex.id}:`, conversionError);
            return {
              name: ex.name || 'Exercício sem nome',
              description: ex.instructions?.join('\n') || '',
              targetMuscles: ex.target ? [ex.target] : ['Não especificado'],
              equipment: ex.equipment || 'Não especificado',
              level: 'iniciante',
              exercisedbId: ex.id,
              images: ex.gifUrl ? [ex.gifUrl] : [],
            };
          }
        })
      );

      return {
        count: exercises.count,
        results: convertedExercises,
      };
    } catch (error: any) {
      console.error('Erro ao buscar todos os exercícios ExerciseDB:', error);
      throw new HttpException(
        {
          statusCode: 500,
          message: error.message || 'Erro ao buscar exercícios da biblioteca ExerciseDB',
          error: 'Internal Server Error',
        },
        500,
      );
    }
  }

  // EXERCISEDB API - Buscar exercícios da biblioteca ExerciseDB
  @Get('exercisedb/search')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'PERSONAL', 'ALUNO')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Buscar exercícios na biblioteca ExerciseDB (todos os usuários)' })
  @ApiQuery({ name: 'search', required: false, description: 'Buscar por nome' })
  @ApiQuery({ name: 'bodyPart', required: false, description: 'Parte do corpo' })
  @ApiQuery({ name: 'equipment', required: false, description: 'Equipamento' })
  @ApiQuery({ name: 'target', required: false, description: 'Músculo alvo' })
  @ApiQuery({ name: 'limit', required: false, description: 'Limite de resultados' })
  @ApiResponse({ status: 200, description: 'Lista de exercícios do ExerciseDB' })
  async searchExerciseDBExercises(
    @Query('search') search?: string,
    @Query('bodyPart') bodyPart?: string,
    @Query('equipment') equipment?: string,
    @Query('target') target?: string,
    @Query('limit') limit?: string,
  ) {
    try {
      const exercises = await this.exerciseDBService.searchExercises({
        name: search,
        bodyPart,
        equipment,
        target,
        limit: limit ? parseInt(limit, 10) : 20,
      });

      // Converter para formato do nosso sistema
      const convertedExercises = await Promise.all(
        exercises.results.map(async (ex) => {
          try {
            const converted = await this.exerciseDBService.convertExerciseDBToOurFormat(ex);
            return {
              ...converted,
              exercisedbId: ex.id,
              difficulty: ex.difficulty,
              category: ex.category,
            };
          } catch (conversionError: any) {
            console.error(`Erro ao converter exercício ${ex.id}:`, conversionError);
            return {
              name: ex.name || 'Exercício sem nome',
              description: ex.instructions?.join('\n') || '',
              targetMuscles: ex.target ? [ex.target] : ['Não especificado'],
              equipment: ex.equipment || 'Não especificado',
              level: 'iniciante',
              exercisedbId: ex.id,
              images: ex.gifUrl ? [ex.gifUrl] : [],
            };
          }
        })
      );

      return {
        count: exercises.count,
        results: convertedExercises,
      };
    } catch (error: any) {
      console.error('Erro no controller ao buscar exercícios ExerciseDB:', error);
      throw new HttpException(
        {
          statusCode: 500,
          message: error.message || 'Erro ao buscar exercícios da biblioteca ExerciseDB',
          error: 'Internal Server Error',
        },
        500,
      );
    }
  }

  // EXERCISEDB API - Buscar exercícios por parte do corpo
  @Get('exercisedb/bodyPart/:bodyPart')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'PERSONAL')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Buscar exercícios por parte do corpo (ADMIN/PERSONAL)' })
  @ApiQuery({ name: 'limit', required: false, description: 'Limite de resultados' })
  @ApiResponse({ status: 200, description: 'Lista de exercícios por parte do corpo' })
  async getExercisesByBodyPart(
    @Param('bodyPart') bodyPart: string,
    @Query('limit') limit?: string,
  ) {
    try {
      const exercises = await this.exerciseDBService.searchExercisesByBodyPart(
        bodyPart,
        limit ? parseInt(limit, 10) : undefined,
      );

      const convertedExercises = await Promise.all(
        exercises.results.map(async (ex) => {
          const converted = await this.exerciseDBService.convertExerciseDBToOurFormat(ex);
          return {
            ...converted,
            exercisedbId: ex.id,
            difficulty: ex.difficulty,
            category: ex.category,
          };
        })
      );

      return {
        count: exercises.count,
        results: convertedExercises,
      };
    } catch (error: any) {
      throw new HttpException(
        {
          statusCode: 500,
          message: error.message || 'Erro ao buscar exercícios por parte do corpo',
          error: 'Internal Server Error',
        },
        500,
      );
    }
  }

  // EXERCISEDB API - Buscar exercícios por equipamento
  @Get('exercisedb/equipment/:equipment')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'PERSONAL')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Buscar exercícios por equipamento (ADMIN/PERSONAL)' })
  @ApiQuery({ name: 'limit', required: false, description: 'Limite de resultados' })
  @ApiResponse({ status: 200, description: 'Lista de exercícios por equipamento' })
  async getExercisesByEquipment(
    @Param('equipment') equipment: string,
    @Query('limit') limit?: string,
  ) {
    try {
      const exercises = await this.exerciseDBService.searchExercisesByEquipment(
        equipment,
        limit ? parseInt(limit, 10) : undefined,
      );

      const convertedExercises = await Promise.all(
        exercises.results.map(async (ex) => {
          const converted = await this.exerciseDBService.convertExerciseDBToOurFormat(ex);
          return {
            ...converted,
            exercisedbId: ex.id,
            difficulty: ex.difficulty,
            category: ex.category,
          };
        })
      );

      return {
        count: exercises.count,
        results: convertedExercises,
      };
    } catch (error: any) {
      throw new HttpException(
        {
          statusCode: 500,
          message: error.message || 'Erro ao buscar exercícios por equipamento',
          error: 'Internal Server Error',
        },
        500,
      );
    }
  }

  // EXERCISEDB API - Buscar exercícios por músculo alvo
  @Get('exercisedb/target/:target')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'PERSONAL')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Buscar exercícios por músculo alvo (ADMIN/PERSONAL)' })
  @ApiQuery({ name: 'limit', required: false, description: 'Limite de resultados' })
  @ApiResponse({ status: 200, description: 'Lista de exercícios por músculo alvo' })
  async getExercisesByTarget(
    @Param('target') target: string,
    @Query('limit') limit?: string,
  ) {
    try {
      const exercises = await this.exerciseDBService.searchExercisesByTarget(
        target,
        limit ? parseInt(limit, 10) : undefined,
      );

      const convertedExercises = await Promise.all(
        exercises.results.map(async (ex) => {
          const converted = await this.exerciseDBService.convertExerciseDBToOurFormat(ex);
          return {
            ...converted,
            exercisedbId: ex.id,
            difficulty: ex.difficulty,
            category: ex.category,
          };
        })
      );

      return {
        count: exercises.count,
        results: convertedExercises,
      };
    } catch (error: any) {
      throw new HttpException(
        {
          statusCode: 500,
          message: error.message || 'Erro ao buscar exercícios por músculo alvo',
          error: 'Internal Server Error',
        },
        500,
      );
    }
  }

  @Get('exercisedb/exercise/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'PERSONAL', 'ALUNO')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Obter detalhes completos de um exercício do ExerciseDB (todos os usuários)' })
  @ApiResponse({ status: 200, description: 'Detalhes completos do exercício' })
  @ApiResponse({ status: 404, description: 'Exercício não encontrado' })
  async getExerciseDBExercise(@Param('id') id: string) {
    try {
      if (!id || id.trim() === '') {
        throw new HttpException(
          {
            statusCode: 400,
            message: 'ID do exercício é obrigatório',
            error: 'Bad Request',
          },
          400,
        );
      }

      console.log(`[ExercisesController] Buscando exercício do ExerciseDB com ID: ${id}`);
      const exercise = await this.exerciseDBService.getExerciseById(id);
      
      if (!exercise) {
        throw new HttpException(
          {
            statusCode: 404,
            message: `Exercício com ID ${id} não encontrado na biblioteca ExerciseDB`,
            error: 'Not Found',
          },
          404,
        );
      }

      const converted = await this.exerciseDBService.convertExerciseDBToOurFormat(exercise);

      return {
        ...converted,
        exercisedbId: exercise.id,
        gifUrl: exercise.gifUrl,
        instructions: exercise.instructions_pt || exercise.instructions || [],
        instructions_en: exercise.instructions || [],
        difficulty: exercise.difficulty,
        category: exercise.category,
        bodyPart: exercise.bodyPart,
        target: exercise.target,
        secondaryMuscles: exercise.secondaryMuscles || [],
        description: exercise.description,
      };
    } catch (error: any) {
      console.error(`[ExercisesController] Erro ao buscar exercício ${id}:`, error.message);
      
      // Se já é um HttpException, re-lançar
      if (error instanceof HttpException) {
        throw error;
      }

      // Verificar se é um erro 404 da API externa
      if (error.response?.status === 404 || error.message?.includes('não encontrado')) {
        throw new HttpException(
          {
            statusCode: 404,
            message: `Exercício com ID ${id} não encontrado na biblioteca ExerciseDB. Verifique se o ID está correto.`,
            error: 'Not Found',
          },
          404,
        );
      }

      // Outros erros
      throw new HttpException(
        {
          statusCode: error.response?.status || 500,
          message: error.message || 'Erro ao buscar exercício do ExerciseDB',
          error: 'Internal Server Error',
        },
        error.response?.status || 500,
      );
    }
  }

  @Post('exercisedb/:exercisedbId/import')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'PERSONAL')
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Importar exercício do ExerciseDB para nosso banco (ADMIN/PERSONAL)' })
  @ApiResponse({ status: 201, description: 'Exercício importado com sucesso' })
  @ApiResponse({ status: 404, description: 'Exercício não encontrado no ExerciseDB' })
  @ApiResponse({ status: 409, description: 'Exercício já existe no banco' })
  async importExerciseDBExercise(@Param('exercisedbId') exercisedbId: string) {
    try {
      // Verificar se já existe pelo exercisedbId
      const existingByExercisedbId = await this.exercisesService.findByExercisedbId(exercisedbId);
      if (existingByExercisedbId) {
        throw new HttpException(
          {
            statusCode: HttpStatus.CONFLICT,
            message: 'Exercício já existe no banco de dados',
            error: 'Conflict',
          },
          HttpStatus.CONFLICT,
        );
      }

      // Buscar exercício do ExerciseDB
      const exercise = await this.exerciseDBService.getExerciseById(exercisedbId);
      
      console.log('[ExercisesController] Exercício do ExerciseDB:', {
        id: exercise.id,
        name: exercise.name,
        gifUrl: exercise.gifUrl,
        hasGif: !!exercise.gifUrl,
      });
      
      const converted = await this.exerciseDBService.convertExerciseDBToOurFormat(exercise);
      
      console.log('[ExercisesController] Exercício convertido:', {
        name: converted.name,
        videoUrl: converted.videoUrl,
        images: converted.images,
        imagesLength: converted.images?.length || 0,
      });

      // Verificar se já existe (por nome)
      const existing = await this.exercisesService.findAll({ search: converted.name });
      if (existing.exercises && existing.exercises.length > 0) {
        throw new HttpException(
          {
            statusCode: HttpStatus.CONFLICT,
            message: 'Exercício com este nome já existe no banco de dados',
            error: 'Conflict',
            exercise: existing.exercises[0],
          },
          HttpStatus.CONFLICT,
        );
      }

      // Criar exercício no nosso banco
      const createDto: CreateExerciseDto = {
        name: converted.name,
        description: converted.description,
        targetMuscles: converted.targetMuscles,
        equipment: converted.equipment,
        level: converted.level as 'iniciante' | 'intermediario' | 'avancado',
        videoUrl: converted.videoUrl, // GIF animado
        images: converted.images, // GIF como imagem
        exercisedbId: exercisedbId, // Salvar o ID do ExerciseDB
      };

      console.log('[ExercisesController] Importando exercício:', {
        name: createDto.name,
        images: createDto.images,
        videoUrl: createDto.videoUrl,
        exercisedbId,
      });

      const created = await this.exercisesService.create(createDto);
      
      console.log('[ExercisesController] Exercício criado:', {
        id: created.id,
        name: created.name,
        images: created.images,
      });

      return created;
    } catch (error: any) {
      console.error('[ExercisesController] Erro ao importar exercício:', error);
      if (error.response) {
        console.error('[ExercisesController] Erro response:', error.response.data);
      }
      if (error instanceof HttpException) {
        throw error;
      }
      if (error.response?.status === 404) {
        throw new HttpException(
          {
            statusCode: HttpStatus.NOT_FOUND,
            message: 'Exercício não encontrado no ExerciseDB',
            error: 'Not Found',
          },
          HttpStatus.NOT_FOUND,
        );
      }
      throw new HttpException(
        {
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
          message: error.message || 'Erro ao importar exercício do ExerciseDB',
          error: 'Internal Server Error',
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Put('exercisedb/:exercisedbId/update-gif')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'PERSONAL')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Atualizar GIF de um exercício existente do ExerciseDB (ADMIN/PERSONAL)' })
  @ApiResponse({ status: 200, description: 'GIF atualizado com sucesso' })
  @ApiResponse({ status: 404, description: 'Exercício não encontrado' })
  async updateExerciseGif(@Param('exercisedbId') exercisedbId: string) {
    try {
      // Buscar exercício existente
      const existing = await this.exercisesService.findByExercisedbId(exercisedbId);
      if (!existing) {
        throw new HttpException(
          {
            statusCode: HttpStatus.NOT_FOUND,
            message: 'Exercício não encontrado no banco de dados',
            error: 'Not Found',
          },
          HttpStatus.NOT_FOUND,
        );
      }

      // Buscar exercício do ExerciseDB para obter o GIF
      const exercise = await this.exerciseDBService.getExerciseById(exercisedbId);
      const converted = await this.exerciseDBService.convertExerciseDBToOurFormat(exercise);

      // Atualizar apenas o GIF
      const updated = await this.exercisesService.update(existing.id, {
        videoUrl: converted.videoUrl,
        images: converted.images,
      });

      return {
        message: 'GIF atualizado com sucesso',
        exercise: updated,
      };
    } catch (error: any) {
      console.error('[ExercisesController] Erro ao atualizar GIF:', error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        {
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
          message: error.message || 'Erro ao atualizar GIF do exercício',
          error: 'Internal Server Error',
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('exercisedb/:exercisedbId/gif')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'PERSONAL', 'ALUNO')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Obter GIF de um exercício do ExerciseDB (proxy)' })
  @ApiQuery({ name: 'resolution', required: false, enum: ['180', '360', '720', '1080'], description: 'Resolução do GIF' })
  @ApiResponse({ status: 200, description: 'GIF do exercício', content: { 'image/gif': {} } })
  @ApiResponse({ status: 404, description: 'GIF não encontrado' })
  async getExerciseDBGif(
    @Param('exercisedbId') exercisedbId: string,
    @Query('resolution') resolution: '180' | '360' | '720' | '1080' = '360',
    @Res() res: Response,
  ) {
    try {
      const gifBuffer = await this.exerciseDBService.getExerciseGifBuffer(exercisedbId, resolution);

      if (gifBuffer) {
        res.setHeader('Content-Type', 'image/gif');
        res.setHeader('Cache-Control', 'public, max-age=31536000'); // Cache por 1 ano
        res.send(gifBuffer);
      } else {
        throw new HttpException(
          {
            statusCode: HttpStatus.NOT_FOUND,
            message: 'GIF não encontrado para este exercício',
            error: 'Not Found',
          },
          HttpStatus.NOT_FOUND,
        );
      }
    } catch (error: any) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        {
          statusCode: HttpStatus.NOT_FOUND,
          message: 'GIF não encontrado para este exercício',
          error: 'Not Found',
        },
        HttpStatus.NOT_FOUND,
      );
    }
  }

  @Get('exercisedb/bodyParts')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'PERSONAL', 'ALUNO')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Listar partes do corpo disponíveis no ExerciseDB (todos os usuários)' })
  @ApiResponse({ status: 200, description: 'Lista de partes do corpo' })
  async getExerciseDBBodyParts(): Promise<string[]> {
    return this.exerciseDBService.getBodyParts();
  }

  @Get('exercisedb/equipment')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'PERSONAL', 'ALUNO')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Listar equipamentos disponíveis no ExerciseDB (todos os usuários)' })
  @ApiResponse({ status: 200, description: 'Lista de equipamentos' })
  async getExerciseDBEquipment(): Promise<string[]> {
    return this.exerciseDBService.getEquipmentList();
  }

  @Get('exercisedb/targetMuscles')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'PERSONAL', 'ALUNO')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Listar músculos alvo disponíveis no ExerciseDB (todos os usuários)' })
  @ApiResponse({ status: 200, description: 'Lista de músculos alvo' })
  async getExerciseDBTargetMuscles(): Promise<string[]> {
    return this.exerciseDBService.getTargetMuscles();
  }
}

