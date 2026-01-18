import { Injectable, Optional, Inject, forwardRef } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { TranslationService } from '../common/services/translation.service';

interface ExerciseDBExercise {
  id: string;
  name: string;
  bodyPart?: string;
  equipment?: string;
  gifUrl?: string;
  target?: string;
  secondaryMuscles?: string[];
  instructions?: string[];
  instructions_pt?: string[];
  description?: string;
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
  category?: 'strength' | 'cardio' | 'mobility' | 'balance' | 'stretching' | 'plyometrics' | 'rehabilitation';
}

@Injectable()
export class ExerciseDBService {
  private readonly baseUrl = 'https://exercisedb.p.rapidapi.com';
  private readonly apiKey: string;
  private readonly httpService: any;

  constructor(
    private configService: ConfigService,
    @Optional() @Inject(forwardRef(() => TranslationService)) private translationService?: TranslationService,
  ) {
    this.apiKey = this.configService.get<string>('EXERCISEDB_API_KEY') || '';
    
    if (!this.apiKey) {
      console.warn('[ExerciseDBService] EXERCISEDB_API_KEY não configurado. A integração com ExerciseDB pode falhar.');
    } else {
      console.log('[ExerciseDBService] Chave da API configurada:', this.apiKey.substring(0, 10) + '...');
    }

    this.httpService = axios.create({
      baseURL: this.baseUrl,
      headers: {
        'X-RapidAPI-Key': this.apiKey,
        'X-RapidAPI-Host': 'exercisedb.p.rapidapi.com',
        'Accept': 'application/json',
      },
      timeout: 15000, // 15 segundos de timeout
    });
  }

  /**
   * Buscar TODOS os exercícios (sem filtros)
   */
  async getAllExercises(limit?: number) {
    try {
      const queryParams: any = {};
      if (limit) {
        queryParams.limit = limit;
      }

      const response = await this.httpService.get('/exercises', {
        params: queryParams,
      });

      const exercises = Array.isArray(response.data) ? response.data : [];

      return {
        count: exercises.length,
        results: exercises as ExerciseDBExercise[],
      };
    } catch (error: any) {
      console.error('[ExerciseDBService] Erro ao buscar todos os exercícios:', error.message);
      throw new Error(`Erro ao buscar exercícios do ExerciseDB: ${error.message}`);
    }
  }

  /**
   * Buscar exercícios por nome
   * Traduz termos em português para inglês antes de buscar na API
   */
  async searchExercisesByName(name: string, limit?: number) {
    try {
      // Dicionário de traduções comuns (português -> inglês)
      const ptToEnTranslations: Record<string, string> = {
        'supino': 'bench press',
        'agachamento': 'squat',
        'levantamento terra': 'deadlift',
        'barra fixa': 'pull-up',
        'flexão': 'push-up',
        'paralelas': 'dips',
        'rosca bíceps': 'bicep curl',
        'extensão de tríceps': 'tricep extension',
        'desenvolvimento': 'shoulder press',
        'elevação lateral': 'lateral raise',
        'remada': 'row',
        'puxada': 'pulldown',
        'leg press': 'leg press',
        'elevação de panturrilha': 'calf raise',
        'abdominal': 'crunch',
        'prancha': 'plank',
        'avanço': 'lunge',
        'elevação pélvica': 'hip thrust',
        'ponte de glúteo': 'glute bridge',
        'peito': 'chest',
        'costas': 'back',
        'ombros': 'shoulders',
        'braços': 'arms',
        'pernas': 'legs',
        'abdômen': 'abs',
        'glúteos': 'glutes',
        'panturrilha': 'calf',
        'bíceps': 'biceps',
        'tríceps': 'triceps',
        'quadríceps': 'quadriceps',
        'isquiotibiais': 'hamstrings',
      };

      let searchTerm = name.toLowerCase().trim();
      
      // Verificar se o termo está em português e traduzir
      if (ptToEnTranslations[searchTerm]) {
        console.log(`[ExerciseDBService] Traduzindo busca "${searchTerm}" para "${ptToEnTranslations[searchTerm]}"`);
        searchTerm = ptToEnTranslations[searchTerm];
      } else if (this.translationService) {
        // Se não encontrou no dicionário, tentar traduzir usando API
        // Mas primeiro verificar se parece português
        const portugueseWords = ['supino', 'agachamento', 'levantamento', 'barra', 'flexão', 'paralelas', 'rosca', 'extensão', 'desenvolvimento', 'elevação', 'remada', 'puxada', 'abdominal', 'prancha', 'avanço', 'peito', 'costas', 'ombros', 'braços', 'pernas', 'abdômen', 'glúteos', 'panturrilha', 'bíceps', 'tríceps'];
        const seemsPortuguese = portugueseWords.some(word => searchTerm.includes(word));
        
        if (seemsPortuguese) {
          try {
            console.log(`[ExerciseDBService] Traduzindo termo de busca "${searchTerm}" para inglês...`);
            const translated = await this.translationService.translateToPortuguese(searchTerm);
            // A API traduz de EN para PT, então precisamos fazer o inverso
            // Por enquanto, vamos tentar usar o dicionário reverso ou buscar termos comuns
            // Se a tradução retornou algo diferente, pode ser que já estava em inglês
            if (translated !== searchTerm && translated.length > 0) {
              // Se traduziu, significa que estava em inglês, então usar o original
              // Se não traduziu, tentar buscar diretamente
              searchTerm = name; // Manter original se a API não ajudou
            }
          } catch (error) {
            console.warn('[ExerciseDBService] Erro ao tentar traduzir termo de busca, usando original');
          }
        }
      }

      const queryParams: any = {};
      if (limit) {
        queryParams.limit = limit;
      }

      console.log(`[ExerciseDBService] Buscando exercícios com termo: "${searchTerm}"`);
      const response = await this.httpService.get(`/exercises/name/${encodeURIComponent(searchTerm)}`, {
        params: queryParams,
      });

      const exercises = Array.isArray(response.data) ? response.data : [];

      return {
        count: exercises.length,
        results: exercises as ExerciseDBExercise[],
      };
    } catch (error: any) {
      console.error('[ExerciseDBService] Erro ao buscar exercícios por nome:', error.message);
      throw new Error(`Erro ao buscar exercícios do ExerciseDB: ${error.message}`);
    }
  }

  /**
   * Buscar exercícios por parte do corpo
   */
  async searchExercisesByBodyPart(bodyPart: string, limit?: number) {
    try {
      const queryParams: any = {};
      if (limit) {
        queryParams.limit = limit;
      }

      const response = await this.httpService.get(`/exercises/bodyPart/${encodeURIComponent(bodyPart)}`, {
        params: queryParams,
      });

      const exercises = Array.isArray(response.data) ? response.data : [];

      return {
        count: exercises.length,
        results: exercises as ExerciseDBExercise[],
      };
    } catch (error: any) {
      console.error('[ExerciseDBService] Erro ao buscar exercícios por parte do corpo:', error.message);
      throw new Error(`Erro ao buscar exercícios do ExerciseDB: ${error.message}`);
    }
  }

  /**
   * Buscar exercícios por equipamento
   */
  async searchExercisesByEquipment(equipment: string, limit?: number) {
    try {
      const queryParams: any = {};
      if (limit) {
        queryParams.limit = limit;
      }

      const response = await this.httpService.get(`/exercises/equipment/${encodeURIComponent(equipment)}`, {
        params: queryParams,
      });

      const exercises = Array.isArray(response.data) ? response.data : [];

      return {
        count: exercises.length,
        results: exercises as ExerciseDBExercise[],
      };
    } catch (error: any) {
      console.error('[ExerciseDBService] Erro ao buscar exercícios por equipamento:', error.message);
      throw new Error(`Erro ao buscar exercícios do ExerciseDB: ${error.message}`);
    }
  }

  /**
   * Buscar exercícios por músculo alvo
   */
  async searchExercisesByTarget(target: string, limit?: number) {
    try {
      const queryParams: any = {};
      if (limit) {
        queryParams.limit = limit;
      }

      const response = await this.httpService.get(`/exercises/target/${encodeURIComponent(target)}`, {
        params: queryParams,
      });

      const exercises = Array.isArray(response.data) ? response.data : [];

      return {
        count: exercises.length,
        results: exercises as ExerciseDBExercise[],
      };
    } catch (error: any) {
      console.error('[ExerciseDBService] Erro ao buscar exercícios por músculo alvo:', error.message);
      throw new Error(`Erro ao buscar exercícios do ExerciseDB: ${error.message}`);
    }
  }

  /**
   * Buscar exercícios (método unificado com múltiplos filtros)
   */
  async searchExercises(params?: {
    name?: string;
    bodyPart?: string;
    equipment?: string;
    target?: string;
    limit?: number;
  }) {
    try {
      // Prioridade: name > bodyPart > equipment > target > all
      if (params?.name) {
        return this.searchExercisesByName(params.name, params.limit);
      } else if (params?.bodyPart) {
        return this.searchExercisesByBodyPart(params.bodyPart, params.limit);
      } else if (params?.equipment) {
        return this.searchExercisesByEquipment(params.equipment, params.limit);
      } else if (params?.target) {
        return this.searchExercisesByTarget(params.target, params.limit);
      } else {
        return this.getAllExercises(params?.limit);
      }
    } catch (error: any) {
      console.error('[ExerciseDBService] Erro ao buscar exercícios:', error.message);
      throw error;
    }
  }

  /**
   * Buscar URL do GIF de um exercício
   * A API do ExerciseDB tem um endpoint separado para imagens
   * Retorna a URL que pode ser usada no backend para fazer proxy do GIF
   */
  async getExerciseGifUrl(exerciseId: string, resolution: '180' | '360' | '720' | '1080' = '360'): Promise<string | null> {
    try {
      // Verificar se o GIF existe fazendo uma requisição HEAD
      try {
        const testResponse = await this.httpService.head(`/image`, {
          params: {
            exerciseId: exerciseId,
            resolution: resolution,
          },
          validateStatus: (status) => status < 500,
        });
        
        // Se retornou 200, o GIF existe
        // Retornar a URL que será usada pelo endpoint de proxy no backend
        return `/exercises/exercisedb/${exerciseId}/gif?resolution=${resolution}`;
      } catch (headError: any) {
        // Se HEAD falhar, tentar GET para verificar
        try {
          const getResponse = await this.httpService.get(`/image`, {
            params: {
              exerciseId: exerciseId,
              resolution: resolution,
            },
            validateStatus: (status) => status < 500,
            responseType: 'arraybuffer',
            maxContentLength: 100, // Limitar tamanho para não baixar tudo, só verificar
          });
          
          if (getResponse.status === 200) {
            return `/exercises/exercisedb/${exerciseId}/gif?resolution=${resolution}`;
          }
        } catch (getError: any) {
          if (process.env.NODE_ENV === 'development') {
            console.log(`[ExerciseDBService] GIF não encontrado para exercício ${exerciseId} (resolução ${resolution})`);
          }
        }
      }
      
      return null;
    } catch (error: any) {
      if (process.env.NODE_ENV === 'development') {
        console.error(`[ExerciseDBService] Erro ao buscar GIF do exercício ${exerciseId}:`, error.message);
      }
      return null;
    }
  }

  /**
   * Buscar GIF de um exercício (retorna o buffer do GIF)
   */
  async getExerciseGifBuffer(exerciseId: string, resolution: '180' | '360' | '720' | '1080' = '360'): Promise<Buffer | null> {
    try {
      const response = await this.httpService.get('/image', {
        params: {
          exerciseId: exerciseId,
          resolution: resolution,
        },
        responseType: 'arraybuffer',
        validateStatus: (status) => status < 500,
      });

      if (response.status === 200) {
        return Buffer.from(response.data, 'binary');
      }
      
      return null;
    } catch (error: any) {
      if (process.env.NODE_ENV === 'development') {
        console.error(`[ExerciseDBService] Erro ao buscar GIF do exercício ${exerciseId}:`, error.message);
      }
      return null;
    }
  }

  /**
   * Buscar exercício por ID
   */
  async getExerciseById(id: string): Promise<ExerciseDBExercise & { gifUrl?: string }> {
    try {
      const response = await this.httpService.get(`/exercises/exercise/${id}`);
      const exercise = response.data as ExerciseDBExercise;
      
      if (!exercise || !exercise.id) {
        throw new Error(`Exercício com ID ${id} não encontrado na biblioteca ExerciseDB`);
      }
      
      // Buscar o GIF em um endpoint separado
      const gifUrl = await this.getExerciseGifUrl(id, '360');
      
      if (gifUrl) {
        exercise.gifUrl = gifUrl;
        if (process.env.NODE_ENV === 'development') {
          console.log(`[ExerciseDBService] GIF encontrado para exercício ${id}: ${gifUrl}`);
        }
      } else {
        if (process.env.NODE_ENV === 'development') {
          console.log(`[ExerciseDBService] GIF não encontrado para exercício ${id}`);
        }
      }
      
      return exercise;
    } catch (error: any) {
      console.error(`[ExerciseDBService] Erro ao buscar exercício ${id}:`, error.message);
      if (error.response) {
        console.error(`[ExerciseDBService] Status:`, error.response.status);
        console.error(`[ExerciseDBService] Data:`, error.response.data);
        
        if (error.response.status === 404) {
          throw new Error(`Exercício com ID ${id} não encontrado na biblioteca ExerciseDB`);
        }
      }
      
      // Se já é um erro com mensagem, re-lançar
      if (error.message && error.message.includes('não encontrado')) {
        throw error;
      }
      
      throw new Error(`Erro ao buscar exercício do ExerciseDB: ${error.message || 'Erro desconhecido'}`);
    }
  }

  /**
   * Listar partes do corpo disponíveis
   */
  async getBodyParts(): Promise<string[]> {
    try {
      const response = await this.httpService.get('/exercises/bodyPartList');
      return response.data as string[];
    } catch (error: any) {
      console.error('[ExerciseDBService] Erro ao buscar partes do corpo:', error.message);
      return [];
    }
  }

  /**
   * Listar equipamentos disponíveis
   */
  async getEquipmentList(): Promise<string[]> {
    try {
      const response = await this.httpService.get('/exercises/equipmentList');
      return response.data as string[];
    } catch (error: any) {
      console.error('[ExerciseDBService] Erro ao buscar equipamentos:', error.message);
      return [];
    }
  }

  /**
   * Listar músculos alvo disponíveis
   */
  async getTargetMuscles(): Promise<string[]> {
    try {
      const response = await this.httpService.get('/exercises/targetList');
      return response.data as string[];
    } catch (error: any) {
      console.error('[ExerciseDBService] Erro ao buscar músculos alvo:', error.message);
      return [];
    }
  }

  /**
   * Traduzir nome de exercício comum para português
   */
  /**
   * Traduzir nome do exercício usando dicionário ou API
   */
  private async translateExerciseName(name: string): Promise<string> {
    const exerciseNameTranslations: Record<string, string> = {
      'bench press': 'Supino',
      'barbell bench press': 'Supino com Barra',
      'dumbbell bench press': 'Supino com Halteres',
      'incline bench press': 'Supino Inclinado',
      'decline bench press': 'Supino Declinado',
      'squat': 'Agachamento',
      'barbell squat': 'Agachamento com Barra',
      'front squat': 'Agachamento Frontal',
      'back squat': 'Agachamento Tradicional',
      'sumo squat': 'Agachamento Sumô',
      'deadlift': 'Levantamento Terra',
      'barbell deadlift': 'Levantamento Terra com Barra',
      'romanian deadlift': 'Levantamento Terra Romeno',
      'sumo deadlift': 'Levantamento Terra Sumô',
      'barbell sumo deadlift': 'Levantamento Terra Sumô com Barra',
      'barbell bench front squat': 'Agachamento Frontal no Banco com Barra',
      'pull-up': 'Barra Fixa',
      'chin-up': 'Barra Fixa com Pegada Supinada',
      'push-up': 'Flexão',
      'dips': 'Paralelas',
      'tricep dips': 'Paralelas para Tríceps',
      'bicep curl': 'Rosca Bíceps',
      'hammer curl': 'Rosca Martelo',
      'tricep extension': 'Extensão de Tríceps',
      'shoulder press': 'Desenvolvimento',
      'lateral raise': 'Elevação Lateral',
      'front raise': 'Elevação Frontal',
      'row': 'Remada',
      'barbell row': 'Remada com Barra',
      'dumbbell row': 'Remada com Halteres',
      'lat pulldown': 'Puxada Frontal',
      'leg press': 'Leg Press',
      'leg curl': 'Flexão de Pernas',
      'leg extension': 'Extensão de Pernas',
      'calf raise': 'Elevação de Panturrilha',
      'crunch': 'Abdominal',
      'sit-up': 'Abdominal Completo',
      'plank': 'Prancha',
      'mountain climber': 'Escalador',
      'burpee': 'Burpee',
      'lunge': 'Avanço',
      'step-up': 'Subida no Banco',
      'hip thrust': 'Elevação Pélvica',
      'glute bridge': 'Ponte de Glúteo',
      'russian twist': 'Rotação Russa',
      'side plank': 'Prancha Lateral',
      'alternate heel touchers': 'Toque Alternado nos Calcanhares',
      'alternate lateral pulldown': 'Puxada Lateral Alternada',
      'assisted chest dip (kneeling)': 'Paralelas Assistidas (Ajoelhado)',
      'assisted lying leg raise': 'Elevação de Pernas Deitado Assistida',
      'assisted lying leg raise with lateral row down': 'Elevação de Pernas Deitado Assistida com Remada Lateral para Baixo',
      'assisted lying leg raise with row down': 'Elevação de Pernas Deitado Assistida com Remada para Baixo',
      'assisted parallel close grip pull-up': 'Barra Fixa com Pegada Fechada Assistida',
      'assisted parallel close grip': 'Pegada Fechada Paralela Assistida',
      'assisted triceps dip (kneeling)': 'Paralelas de Tríceps Assistidas (Ajoelhado)',
      'assisted standing triceps extension (with towel)': 'Extensão de Tríceps em Pé Assistida (com Toalha)',
      'balance board': 'Prancha de Equilíbrio',
      'battling ropes': 'Cordas de Batalha',
      'cable supine reverse fly': 'Voo Reverso Deitado no Cabo',
    };

    const nameLower = name.toLowerCase().trim();
    
    // Verificar tradução exata primeiro
    if (exerciseNameTranslations[nameLower]) {
      console.log('[ExerciseDBService] Nome traduzido do dicionário:', exerciseNameTranslations[nameLower]);
      return exerciseNameTranslations[nameLower];
    }
    
    // Verificar traduções parciais (contém)
    for (const [key, translation] of Object.entries(exerciseNameTranslations)) {
      if (nameLower.includes(key)) {
        console.log('[ExerciseDBService] Nome traduzido parcialmente do dicionário:', translation);
        // Substituir a parte encontrada pela tradução (preservar capitalização original)
        const regex = new RegExp(key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
        return name.replace(regex, (match) => {
          // Preservar capitalização
          if (match[0] === match[0].toUpperCase()) {
            return translation.charAt(0).toUpperCase() + translation.slice(1);
          }
          return translation;
        });
      }
    }
    
    // Se não encontrou no dicionário, usar API de tradução
    if (this.translationService) {
      try {
        console.log('[ExerciseDBService] Traduzindo nome do exercício usando API:', name);
        const translated = await this.translationService.translateToPortuguese(name);
        
        // Verificar se a tradução funcionou (não é idêntica ao original)
        if (translated && translated !== name && translated.length > 0) {
          console.log('[ExerciseDBService] Nome traduzido pela API:', translated);
          return translated;
        }
      } catch (error: any) {
        // Se for erro 429 (limite excedido) ou outro erro, usar tradução manual
        if (error.response?.status === 429) {
          console.warn('[ExerciseDBService] API MyMemory atingiu limite diário (429), usando tradução manual para nome');
        } else {
          console.warn('[ExerciseDBService] Erro ao traduzir nome pela API:', error.message);
        }
        // Continuar para tradução manual abaixo
      }
    }
    
    // Se API não disponível ou falhou, tentar tradução manual do nome
    const manualTranslation = this.translateExerciseNameManually(name);
    if (manualTranslation !== name) {
      console.log('[ExerciseDBService] Nome traduzido manualmente:', manualTranslation);
      return manualTranslation;
    }
    
    // Se tudo falhar, retornar original
    console.log('[ExerciseDBService] Nome não traduzido, mantendo original:', name);
    return name;
  }

  /**
   * Converter exercício do ExerciseDB para formato do nosso sistema
   */
  async convertExerciseDBToOurFormat(exercise: ExerciseDBExercise) {
    // Mapear nível baseado na dificuldade do ExerciseDB ou inferir
    let level = 'iniciante';
    if (exercise.difficulty) {
      const difficultyMap: Record<string, string> = {
        'beginner': 'iniciante',
        'intermediate': 'intermediario',
        'advanced': 'avancado',
      };
      level = difficultyMap[exercise.difficulty] || 'iniciante';
    } else {
      // Inferir nível se não tiver difficulty
      if (exercise.equipment && exercise.equipment.toLowerCase() !== 'body weight') {
        level = 'intermediario';
      }
      if (exercise.target && ['abs', 'core'].some(t => exercise.target?.toLowerCase().includes(t))) {
        level = 'intermediario';
      }
    }

    // Traduzir partes do corpo e músculos para português
    const bodyPartTranslations: Record<string, string> = {
      'chest': 'Peitoral',
      'back': 'Costas',
      'shoulders': 'Ombros',
      'arms': 'Braços',
      'legs': 'Pernas',
      'cardio': 'Cardio',
      'waist': 'Cintura',
      'neck': 'Pescoço',
    };

    const muscleTranslations: Record<string, string> = {
      'pectorals': 'Peitoral',
      'anterior deltoid': 'Deltóide anterior',
      'posterior deltoid': 'Deltóide posterior',
      'lateral deltoid': 'Deltóide lateral',
      'deltoids': 'Deltóides',
      'biceps': 'Bíceps',
      'triceps': 'Tríceps',
      'lats': 'Latíssimo do dorso',
      'latissimus dorsi': 'Latíssimo do dorso',
      'traps': 'Trapézio',
      'trapezius': 'Trapézio',
      'quads': 'Quadríceps',
      'quadriceps': 'Quadríceps',
      'hamstrings': 'Isquiotibiais',
      'glutes': 'Glúteos',
      'gluteus maximus': 'Glúteo máximo',
      'gluteus medius': 'Glúteo médio',
      'calves': 'Panturrilhas',
      'gastrocnemius': 'Gastrocnêmio',
      'soleus': 'Sóleo',
      'abs': 'Abdominais',
      'abdominals': 'Abdominais',
      'core': 'Core',
      'forearms': 'Antebraços',
      'hip flexors': 'Flexores do quadril',
      'lower back': 'Lombar',
      'upper back': 'Parte superior das costas',
      'middle back': 'Meio das costas',
      'obliques': 'Oblíquos',
      'serratus anterior': 'Serrátil anterior',
      'levator scapulae': 'Levantador da escápula',
      'spinal erectors': 'Eretores da espinha',
      'adductors': 'Adutores',
      'abductors': 'Abdutores',
      'hip abductors': 'Abdutores do quadril',
      'hip adductors': 'Adutores do quadril',
      'pectorals major': 'Peitoral maior',
      'pectorals minor': 'Peitoral menor',
      'rhomboids': 'Romboides',
      'teres major': 'Redondo maior',
      'teres minor': 'Redondo menor',
      'infraspinatus': 'Infraespinhal',
      'supraspinatus': 'Supraespinhal',
      'rotator cuff': 'Manguito rotador',
    };

    const targetMuscles = exercise.target
      ? [muscleTranslations[exercise.target.toLowerCase()] || exercise.target]
      : exercise.bodyPart
      ? [bodyPartTranslations[exercise.bodyPart.toLowerCase()] || exercise.bodyPart]
      : ['Não especificado'];

    // Adicionar músculos secundários
    if (exercise.secondaryMuscles && exercise.secondaryMuscles.length > 0) {
      exercise.secondaryMuscles.forEach((muscle) => {
        const translated = muscleTranslations[muscle.toLowerCase()] || muscle;
        if (!targetMuscles.includes(translated)) {
          targetMuscles.push(translated);
        }
      });
    }

    // Traduzir equipamento
    const equipmentTranslations: Record<string, string> = {
      'body weight': 'Peso corporal',
      'dumbbell': 'Halteres',
      'dumbbells': 'Halteres',
      'barbell': 'Barra',
      'cable': 'Cabo',
      'machine': 'Máquina',
      'kettlebell': 'Kettlebell',
      'kettlebells': 'Kettlebell',
      'resistance band': 'Faixa de resistência',
      'resistance bands': 'Faixas de resistência',
      'medicine ball': 'Bola medicinal',
      'ez barbell': 'Barra EZ',
      'none': 'Sem equipamento',
      'bench': 'Banco',
      'box': 'Caixa',
      'plate': 'Anilha',
      'plates': 'Anilhas',
      'smith machine': 'Máquina Smith',
      'trap bar': 'Barra hexagonal',
      'tire': 'Pneu',
      'sled': 'Trenó',
      'stability ball': 'Bola de estabilidade',
      'bosu ball': 'Bola Bosu',
      'foam roll': 'Rolo de espuma',
      'ab roller': 'Roda abdominal',
      'pull-up bar': 'Barra de pull-up',
      'rope': 'Corda',
      'hammer': 'Martelo',
      'leverage machine': 'Máquina de alavanca',
      'assisted': 'Assistido',
    };

    const equipment = exercise.equipment
      ? equipmentTranslations[exercise.equipment.toLowerCase()] || exercise.equipment
      : 'Peso corporal';

    // Traduzir categoria do ExerciseDB
    const categoryTranslations: Record<string, string> = {
      'strength': 'força',
      'cardio': 'cardio',
      'mobility': 'mobilidade',
      'balance': 'equilíbrio',
      'stretching': 'alongamento',
      'plyometrics': 'pliometria',
      'rehabilitation': 'reabilitação',
    };

    const category = exercise.category
      ? categoryTranslations[exercise.category.toLowerCase()] || exercise.category
      : null;

    // Combinar instruções e traduzir completamente para português
    let description = '';
    if (exercise.instructions_pt && exercise.instructions_pt.length > 0) {
      console.log('[ExerciseDBService] Exercício já tem instruções em português, usando-as diretamente');
      description = exercise.instructions_pt.join('\n\n');
    } else if (exercise.instructions && exercise.instructions.length > 0) {
      const instructionsText = exercise.instructions.join('\n\n');
      console.log('[ExerciseDBService] ===== INICIANDO TRADUÇÃO =====');
      console.log('[ExerciseDBService] Exercício:', exercise.name);
      console.log('[ExerciseDBService] Instruções originais (primeiros 100 chars):', instructionsText.substring(0, 100) + '...');
      console.log('[ExerciseDBService] TranslationService disponível?', !!this.translationService);
      
      // SEMPRE usar tradução manual como base, pois as APIs estão falhando frequentemente
      // A tradução manual é mais confiável e garante que sempre teremos uma tradução
      console.log('[ExerciseDBService] Usando tradução manual aprimorada (garantida)...');
      description = this.translateInstructionsManually(exercise.instructions);
      console.log('[ExerciseDBService] Tradução manual concluída (primeiros 100 chars):', description.substring(0, 100) + '...');
      
      // Opcionalmente, tentar melhorar com API se disponível (mas não bloquear se falhar)
      if (this.translationService) {
        try {
          // Tentar melhorar a tradução manual com API (timeout curto para não bloquear)
          const timeoutPromise = new Promise<string>((_, reject) => 
            setTimeout(() => reject(new Error('Timeout')), 3000)
          );
          
          const apiPromise = this.translationService.translateToPortuguese(instructionsText);
          
          const apiTranslation = await Promise.race([apiPromise, timeoutPromise]) as string;
          
          // Verificar se a tradução da API é melhor que a manual
          if (apiTranslation && apiTranslation !== instructionsText) {
            const commonPortugueseWords = ['comece', 'fique', 'sente', 'deite', 'flexione', 'estenda', 'levante', 'abaixe', 'puxe', 'empurre', 'segure', 'repita', 'com', 'seus', 'suas', 'seu', 'sua', 'os', 'as', 'um', 'uma', 'para', 'até', 'através', 'barra', 'corpo', 'agachamento', 'posição', 'calcanhares', 'desejado', 'número', 'repetições', 'pernas', 'braços', 'mãos', 'pés', 'ombros', 'costas', 'peito', 'quadris'];
            const translatedLower = apiTranslation.toLowerCase();
            const portugueseWordCount = commonPortugueseWords.filter(word => translatedLower.includes(word)).length;
            const hasPortugueseWords = portugueseWordCount >= 3;
            const hasChanged = apiTranslation !== instructionsText && apiTranslation.length > instructionsText.length * 0.7;
            
            if (hasPortugueseWords && hasChanged) {
              console.log('[ExerciseDBService] ✅ API melhorou a tradução manual, usando tradução da API');
              description = apiTranslation;
            } else {
              console.log('[ExerciseDBService] Tradução manual mantida (API não melhorou significativamente)');
            }
          }
        } catch (error: any) {
          // Ignorar erros da API - já temos tradução manual garantida
          console.log('[ExerciseDBService] API não disponível ou falhou, mantendo tradução manual');
        }
      }
      console.log('[ExerciseDBService] ===== TRADUÇÃO CONCLUÍDA =====');
    } else {
      console.log('[ExerciseDBService] Exercício não tem instruções para traduzir');
    }

    // Obter GIF URL
    const gifUrl = exercise.gifUrl 
      || (exercise as any).gif 
      || (exercise as any).image 
      || (exercise as any).imageUrl
      || null;

    return {
      // Traduzir nome do exercício se possível (manter original se não houver tradução)
      name: await this.translateExerciseName(exercise.name),
      description,
      targetMuscles,
      equipment,
      level,
      category,
      videoUrl: gifUrl, // GIF animado pode ser usado como vídeo
      images: gifUrl ? [gifUrl] : [], // GIF como imagem
    };
  }

  /**
   * Tradução manual de nomes de exercícios (fallback quando API não está disponível)
   */
  private translateExerciseNameManually(name: string): string {
    const nameLower = name.toLowerCase().trim();
    
    // Dicionário de frases completas (ordem importa - maiores primeiro)
    const phraseTranslations: Record<string, string> = {
      'assisted lying leg raise with lateral row down': 'Elevação de Pernas Deitado Assistida com Remada Lateral para Baixo',
      'assisted lying leg raise with row down': 'Elevação de Pernas Deitado Assistida com Remada para Baixo',
      'assisted lying leg raise': 'Elevação de Pernas Deitado Assistida',
      'assisted parallel close grip pull-up': 'Barra Fixa com Pegada Fechada Assistida',
      'assisted parallel close grip': 'Pegada Fechada Paralela Assistida',
      'assisted standing triceps extension with towel': 'Extensão de Tríceps em Pé Assistida com Toalha',
      'assisted triceps dip kneeling': 'Paralelas de Tríceps Assistidas Ajoelhado',
      'close grip pull-up': 'Barra Fixa com Pegada Fechada',
      'parallel close grip': 'Pegada Fechada Paralela',
      'lying leg raise': 'Elevação de Pernas Deitado',
      'leg raise': 'Elevação de Pernas',
      'with lateral row down': 'com Remada Lateral para Baixo',
      'with row down': 'com Remada para Baixo',
      'with towel': 'com Toalha',
      'with lateral': 'com Lateral',
    };
    
    // Dicionário de palavras individuais
    const wordTranslations: Record<string, string> = {
      'alternate': 'alternado',
      'alternating': 'alternado',
      'assisted': 'assistido',
      'barbell': 'com barra',
      'dumbbell': 'com halteres',
      'cable': 'no cabo',
      'machine': 'na máquina',
      'lying': 'deitado',
      'standing': 'em pé',
      'sitting': 'sentado',
      'kneeling': 'ajoelhado',
      'seated': 'sentado',
      'front': 'frontal',
      'back': 'costas',
      'lateral': 'lateral',
      'close grip': 'pegada fechada',
      'wide grip': 'pegada aberta',
      'overhand': 'pronada',
      'underhand': 'supinada',
      'neutral': 'neutra',
      'grip': 'pegada',
      'raise': 'elevação',
      'raises': 'elevações',
      'pulldown': 'puxada',
      'pull-down': 'puxada',
      'row': 'remada',
      'press': 'pressão',
      'curl': 'rosca',
      'extension': 'extensão',
      'dip': 'paralelas',
      'dips': 'paralelas',
      'squat': 'agachamento',
      'deadlift': 'levantamento terra',
      'leg': 'perna',
      'legs': 'pernas',
      'arm': 'braço',
      'arms': 'braços',
      'chest': 'peitoral',
      'shoulder': 'ombro',
      'shoulders': 'ombros',
      'tricep': 'tríceps',
      'triceps': 'tríceps',
      'bicep': 'bíceps',
      'biceps': 'bíceps',
      'thigh': 'coxa',
      'thighs': 'coxas',
      'heel': 'calcanhar',
      'heels': 'calcanhares',
      'touchers': 'toques',
      'touching': 'tocando',
      'with': 'com',
      'and': 'e',
      'down': 'para baixo',
      'up': 'para cima',
      'board': 'prancha',
      'balance': 'equilíbrio',
      'parallel': 'paralela',
      'parallels': 'paralelas',
      'pull-up': 'barra fixa',
      'pullup': 'barra fixa',
      'pull': 'puxar',
      'th': '', // Remover "th" que aparece em erros de tradução
    };
    
    // Primeiro, traduzir frases completas (ordem importa - maiores primeiro)
    let translated = nameLower;
    const sortedPhrases = Object.keys(phraseTranslations).sort((a, b) => b.length - a.length);
    
    for (const phrase of sortedPhrases) {
      const regex = new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      if (regex.test(translated)) {
        translated = translated.replace(regex, phraseTranslations[phrase]);
        break; // Se encontrou uma frase, usar ela e parar
      }
    }
    
    // Se não encontrou frase completa, traduzir palavra por palavra
    if (translated === nameLower) {
      // Primeiro, tentar traduzir frases de 2 palavras comuns
      const twoWordPhrases = ['close grip', 'wide grip', 'pull-up', 'pull down', 'leg raise', 'arm raise', 'row down'];
      for (const phrase of twoWordPhrases) {
        if (translated.includes(phrase)) {
          const parts = phrase.split(' ');
          if (wordTranslations[parts[0]] && wordTranslations[parts[1]]) {
            translated = translated.replace(phrase, `${wordTranslations[parts[0]]} ${wordTranslations[parts[1]]}`);
          }
        }
      }
      
      // Depois, traduzir palavras individuais
      const words = translated.split(/\s+/);
      const translatedWords = words.map(word => {
        // Remover pontuação para matching
        let cleanWord = word.replace(/[(),]/g, '').toLowerCase();
        // Corrigir erro "thRemada" -> "remada"
        cleanWord = cleanWord.replace(/^th/, '');
        return wordTranslations[cleanWord] || word;
      });
      
      // Juntar as palavras traduzidas
      translated = translatedWords.join(' ');
      
      // Corrigir erros comuns de tradução parcial
      translated = translated
        .replace(/\bthremada\b/gi, 'remada')
        .replace(/\bth\s+remada\b/gi, 'remada')
        .replace(/\bremada\s+para\s+baixo\b/gi, 'remada para baixo')
        .replace(/\bparalela\s+barra\s+fixa\b/gi, 'Barra Fixa Paralela')
        .replace(/\bpegada\s+fechada\s+paralela\b/gi, 'Pegada Fechada Paralela')
        .replace(/\bassistido\s+paralela\b/gi, 'Paralela Assistida')
        .replace(/\bparalela\s+assistido\b/gi, 'Paralela Assistida')
        .replace(/\bbarra\s+fixa\s+assistido\b/gi, 'Barra Fixa Assistida')
        .replace(/\bassistido\s+barra\s+fixa\b/gi, 'Barra Fixa Assistida');
    }
    
    // Aplicar correções de capitalização e formatação
    translated = translated
      .replace(/\bcom\s+barra\b/gi, 'com Barra')
      .replace(/\bcom\shalteres\b/gi, 'com Halteres')
      .replace(/\bno\scabo\b/gi, 'no Cabo')
      .replace(/\bna\smáquina\b/gi, 'na Máquina')
      .replace(/\bpegada\s+fechada\b/gi, 'Pegada Fechada')
      .replace(/\bpegada\s+aberta\b/gi, 'Pegada Aberta')
      .replace(/\bpegada\s+pronada\b/gi, 'Pegada Pronada')
      .replace(/\bpegada\s+supinada\b/gi, 'Pegada Supinada')
      .replace(/\bpegada\s+neutra\b/gi, 'Pegada Neutra');
    
    // Capitalizar primeira letra de cada palavra importante
    translated = translated.split(' ').map((word, index) => {
      if (index === 0 || ['com', 'no', 'na', 'de', 'do', 'da', 'e'].includes(word.toLowerCase())) {
        return index === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word;
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    }).join(' ');
    
    return translated;
  }

  /**
   * Tradução manual de instruções (fallback quando API não está disponível)
   */
  private translateInstructionsManually(instructions: string[]): string {
    // Dicionário COMPLETO de tradução - TODAS as palavras comuns
    const translations: Record<string, string> = {
        // Verbos de ação (formas base e gerúndio)
        'start by': 'comece',
        'start': 'comece',
        'starting': 'começando',
        'begin': 'comece',
        'beginning': 'começando',
        'lie': 'deite-se',
        'lying': 'deitando',
        'lie down': 'deite-se',
        'stand': 'fique em pé',
        'standing': 'ficando em pé',
        'stand up': 'fique em pé',
        'sit': 'sente-se',
        'sitting': 'sentando',
        'sit down': 'sente-se',
        'kneel': 'ajoelhe-se',
        'kneeling': 'ajoelhando',
        'bend': 'flexione',
        'bending': 'flexionando',
        'bent': 'flexionado',
        'extend': 'estenda',
        'extending': 'estendendo',
        'extended': 'estendido',
        'raise': 'levante',
        'raising': 'levantando',
        'raised': 'levantado',
        'lift': 'levante',
        'lifting': 'levantando',
        'lower': 'abaixe',
        'lowering': 'abaixando',
        'lowered': 'abaixado',
        'pull': 'puxe',
        'pulling': 'puxando',
        'pulled': 'puxado',
        'push': 'empurre',
        'pushing': 'empurrando',
        'pushed': 'empurrado',
        'squeeze': 'contraia',
        'squeezing': 'contraindo',
        'hold': 'segure',
        'holding': 'segurando',
        'held': 'segurado',
        'grip (verb)': 'segure',
        'gripping': 'segurando',
        'gripped': 'segurado',
        'repeat': 'repita',
        'repeating': 'repetindo',
        'return': 'retorne',
        'returning': 'retornando',
        'returned': 'retornado',
        'pause': 'pause',
        'pausing': 'pausando',
        'paused': 'pausado',
        'keep': 'mantenha',
        'keeping': 'mantendo',
        'kept': 'manteve',
        'maintain': 'mantenha',
        'maintaining': 'mantendo',
        'maintained': 'mantido',
        'engage': 'contraia',
        'engaging': 'contraindo',
        'engaged': 'contraído',
        'contract': 'contraia',
        'contracting': 'contraindo',
        'contracted': 'contraído',
        'relax': 'relaxe',
        'relaxing': 'relaxando',
        'relaxed': 'relaxado',
        'breathe': 'respire',
        'breathing': 'respirando',
        'inhale': 'inspire',
        'inhaling': 'inspirando',
        'exhale': 'expire',
        'exhaling': 'expirando',
        
        // Partes do corpo
        'feet': 'pés',
        'foot': 'pé',
        'shoulders': 'ombros',
        'shoulder': 'ombro',
        'shoulder-width': 'largura dos ombros',
        'shoulder width': 'largura dos ombros',
        'arms': 'braços',
        'arm': 'braço',
        'upper arms': 'braços superiores',
        'upper arm': 'braço superior',
        'hands': 'mãos',
        'hand': 'mão',
        'knees': 'joelhos',
        'knee': 'joelho',
        'legs': 'pernas',
        'leg': 'perna',
        'back': 'costas',
        'spine': 'coluna',
        'chest': 'peito',
        'upper chest': 'peito superior',
        'core': 'core',
        'abs': 'abdômen',
        'abdominals': 'abdominais',
        'hips': 'quadris',
        'hip': 'quadril',
        'head': 'cabeça',
        'neck': 'pescoço',
        'elbows': 'cotovelos',
        'elbow': 'cotovelo',
        'wrists': 'pulsos',
        'wrist': 'pulso',
        'ankles': 'tornozelos',
        'ankle': 'tornozelo',
        'toes': 'dedos dos pés',
        'fingers': 'dedos',
        'heels': 'calcanhares',
        'heel': 'calcanhar',
        'body': 'corpo',
        
        // Adjetivos e advérbios
        'slowly': 'lentamente',
        'slow': 'lento',
        'quickly': 'rapidamente',
        'quick': 'rápido',
        'controlled': 'controlado',
        'smooth': 'suave',
        'steady': 'constante',
        'straight': 'reto',
        'upright': 'ereto',
        'parallel': 'paralelo',
        'perpendicular': 'perpendicular',
        'flat': 'plano',
        'firm': 'firme',
        'tight': 'apertado',
        'loose': 'solto',
        'upper': 'superior',
        'lower (adjective)': 'inferior', // Adjetivo (diferente do verbo 'lower')
        'just': 'logo',
        'desired': 'desejado',
        'number': 'número',
        'repetitions': 'repetições',
        'repetition': 'repetição',
        
        // Frases comuns
        'at shoulder width': 'na largura dos ombros',
        'shoulder-width apart': 'afastados na largura dos ombros',
        'apart': 'afastados',
        'together': 'juntos',
        'in front of': 'na frente de',
        'behind': 'atrás',
        'above': 'acima',
        'below': 'abaixo',
        'on top of': 'em cima de',
        'under': 'embaixo',
        'next to': 'ao lado de',
        'beside': 'ao lado',
        'against': 'contra',
        'towards': 'em direção a',
        'away from': 'longe de',
        
        // Frases de instrução comuns
        'resting on': 'apoiado em',
        'resting against': 'apoiado contra',
        'with your': 'com seus',
        'with the': 'com a',
        'keeping your': 'mantendo seus',
        'keeping the': 'mantendo a',
        'by bending': 'flexionando',
        'by extending': 'estendendo',
        'by raising': 'levantando',
        'by lowering': 'abaixando',
        'for a moment': 'por um momento',
        'for the desired': 'pelo número desejado',
        'number of repetitions': 'número de repetições',
        'desired number of repetitions': 'número desejado de repetições',
        'starting position': 'posição inicial',
        'end position': 'posição final',
        'top position': 'posição superior',
        'bottom position': 'posição inferior',
        'full range of motion': 'amplitude completa do movimento',
        'range of motion': 'amplitude do movimento',
        
        // Equipamentos
        'barbell': 'barra',
        'dumbbell': 'halter',
        'dumbbells': 'halteres',
        'cable': 'cabo',
        'machine': 'máquina',
        'bench': 'banco',
        'mat': 'esteira',
        'ball': 'bola',
        'band': 'faixa',
        'rope': 'corda',
        'bar': 'barra',
        
        // Preposições e conectores
        'with': 'com',
        'without': 'sem',
        'and': 'e',
        'or': 'ou',
        'then': 'então',
        'after': 'após',
        'before': 'antes',
        'during': 'durante',
        'while': 'enquanto',
        'until': 'até',
        'through': 'através',
        'using': 'usando',
        'by': 'por',
        'at': 'em',
        'on': 'em',
        'in': 'em',
        'into': 'até',
        'to': 'para',
        'for': 'para',
        'of': 'de',
        'from': 'de',
        'up': 'acima',
        'down': 'abaixo',
        
        // Artigos e pronomes
        'the': 'a',
        'a': 'um',
        'an': 'um',
        'your': 'seu',
        'you': 'você',
        
        // Substantivos comuns em exercícios
        'squat': 'agachamento',
        'position': 'posição',
        'grip': 'pegada',
        'overhand grip': 'pegada pronada',
        'underhand grip': 'pegada supinada',
        'neutral grip': 'pegada neutra',
        'overhand': 'pronada',
        'underhand': 'supinada',
        'neutral': 'neutra',
        'moment': 'momento',
        'bottom': 'fundo',
        'top': 'topo',
        'ground': 'chão',
        'floor': 'chão',
        'resting': 'apoiado',
        'collarbone': 'clavícula',
      };

    return instructions
      .map((instruction) => {
        let translated = instruction;
        
        // Primeiro, traduzir frases completas (ordem importa - frases maiores primeiro)
        // Usar case-insensitive para melhor matching
        const phraseTranslations: Record<string, string> = {
          // Frases de ação comuns (ordem importa - maiores primeiro)
          'grasp the handles': 'segure as alças',
          'grasp a handle': 'segure uma alça',
          'grasp the handle': 'segure a alça',
          'grasp a handles': 'segure as alças',
          'grasp um handles': 'segure as alças',
          'grasp um handle': 'segure a alça',
          'grasp the': 'segure a',
          'grasp a': 'segure uma',
          'grasp um': 'segure uma',
          'place the balance board': 'coloque a prancha de equilíbrio',
          'place the': 'coloque a',
          'place a': 'coloque uma',
          'place um': 'coloque uma',
          'adjust the machine': 'ajuste a máquina',
          'adjust a machine': 'ajuste uma máquina',
          'adjust um machine': 'ajuste a máquina',
          'adjust the': 'ajuste a',
          'adjust a': 'ajuste uma',
          'adjust um': 'ajuste a',
          'step onto': 'suba em',
          'step onto the': 'suba na',
          'step onto a': 'suba em uma',
          'step onto um': 'suba na',
          'ensuring it': 'garantindo que',
          'ensuring it is': 'garantindo que está',
          'lie face down on a bench with your hips at the edge and your legs extended straight behind you': 'deite-se de bruços em um banco com os quadris na borda e as pernas estendidas retas atrás de você',
          'lie face down on a bench': 'deite-se de bruços em um banco',
          'lie face down on': 'deite-se de bruços em',
          'with your hips at the edge': 'com os quadris na borda',
          'with your hips': 'com os quadris',
          'at the edge': 'na borda',
          'and your legs extended straight behind you': 'e as pernas estendidas retas atrás de você',
          'and your legs extended': 'e as pernas estendidas',
          'extended straight behind you': 'estendidas retas atrás de você',
          'extended straight behind': 'estendidas retas atrás',
          'straight behind you': 'retas atrás de você',
          'straight behind': 'retas atrás',
          'behind you': 'atrás de você',
          'lie flat on your back': 'deite-se de costas',
          'lie flat on': 'deite-se em',
          'sit on the cable machine': 'sente-se na máquina de cabo',
          'sit on a cable machine': 'sente-se em uma máquina de cabo',
          'sit on um cable machine': 'sente-se na máquina de cabo',
          'sit on the': 'sente-se no',
          'sit on a': 'sente-se em uma',
          'sit on um': 'sente-se no',
          'with your back straight': 'com as costas retas',
          'with your back': 'com as costas',
          'with your feet flat': 'com os pés planos',
          'with your feet': 'com os pés',
          'with your knees bent': 'com os joelhos flexionados',
          'with your knees': 'com os joelhos',
          'with your arms': 'com os braços',
          'with your legs': 'com as pernas',
          'with your hands': 'com as mãos',
          'with an overhand grip': 'com pegada pronada',
          'with an underhand grip': 'com pegada supinada',
          'with a neutral grip': 'com pegada neutra',
          'with a close grip': 'com pegada fechada',
          'with a wide grip': 'com pegada aberta',
          'on the floor': 'no chão',
          'on a floor': 'no chão',
          'on um floor': 'no chão',
          'on the ground': 'no chão',
          'on a ground': 'no chão',
          'on um ground': 'no chão',
          'on a flat surface': 'em uma superfície plana',
          'on um flat surface': 'em uma superfície plana',
          'on the flat surface': 'na superfície plana',
          'on a pad': 'em uma almofada',
          'on um pad': 'em uma almofada',
          'on the pad': 'na almofada',
          'to your desired': 'para o desejado',
          'to the desired': 'para o desejado',
          'to um desired': 'para o desejado',
          'desired height': 'altura desejada',
          'desired weight': 'peso desejado',
          'secure your knees': 'fixe seus joelhos',
          'secure the': 'fixe a',
          'secure a': 'fixe uma',
          'secure um': 'fixe a',
          'extend your arms': 'estenda os braços',
          'extend your legs': 'estenda as pernas',
          'extend your': 'estenda seus',
          'bend your knees': 'flexione os joelhos',
          'bend your': 'flexione seus',
          'raise your': 'levante seus',
          'lower your': 'abaixe seus',
          'pull the': 'puxe a',
          'push the': 'empurre a',
          'hold the': 'segure a',
          'keep your': 'mantenha seus',
          'keep the': 'mantenha a',
          'return to': 'retorne para',
          'return to the': 'retorne para a',
          'return to a': 'retorne para uma',
          'return to um': 'retorne para a',
          'starting position': 'posição inicial',
          'end position': 'posição final',
          'by your sides': 'ao lado do corpo',
          'by the sides': 'ao lado',
          'straight out': 'estendido para frente',
          'straight up': 'estendido para cima',
          'straight down': 'estendido para baixo',
          'at shoulder width': 'na largura dos ombros',
          'shoulder-width apart': 'afastados na largura dos ombros',
          'apart': 'afastados',
          'together': 'juntos',
          'one foot': 'um pé',
          'one leg': 'uma perna',
          'one arm': 'um braço',
          'one hand': 'uma mão',
          'both feet': 'ambos os pés',
          'both legs': 'ambas as pernas',
          'both arms': 'ambos os braços',
          'both hands': 'ambas as mãos',
          'for a moment': 'por um momento',
          'for the desired': 'pelo número desejado',
          'number of repetitions': 'número de repetições',
          'desired number of repetitions': 'número desejado de repetições',
          'full range of motion': 'amplitude completa do movimento',
          'range of motion': 'amplitude do movimento',
          // Correções de concordância
          'seus joelhos flexionado': 'seus joelhos flexionados',
          'seus joelhos bent': 'seus joelhos flexionados',
          'pés plano': 'pés planos',
          'pés flat': 'pés planos',
          'costas reto': 'costas retas',
          'costas straight': 'costas retas',
          'braços reto': 'braços retos',
          'braços straight': 'braços retos',
          'pernas reto': 'pernas retas',
          'pernas straight': 'pernas retas',
          'cabo máquina': 'máquina de cabo',
          'cable machine': 'máquina de cabo',
          'balance board': 'prancha de equilíbrio',
          'flat surface': 'superfície plana',
          'parallel bars': 'barras paralelas',
          'parallel bar': 'barra paralela',
          // Frases completas mais comuns (ordem importa - maiores primeiro)
          'start by standing with your feet shoulder-width apart': 'comece ficando em pé com os pés afastados na largura dos ombros',
          'start by standing with your': 'comece ficando em pé com seus',
          'start by standing': 'comece ficando em pé',
          'start by sitting': 'comece sentando-se',
          'start by lying': 'comece deitando-se',
          'stand with your feet': 'fique em pé com os pés',
          'stand with your': 'fique em pé com seus',
          'sit with your': 'sente-se com seus',
          'lie flat on your': 'deite-se de barriga para',
          'with your feet shoulder-width apart': 'com os pés afastados na largura dos ombros',
          'the barbell resting on your upper': 'a barra apoiada em seu',
          'resting on your upper': 'apoiado em seu',
          'just below your': 'logo abaixo do seu',
          'resting on your': 'apoiado em seus',
          'resting against your': 'apoiado contra seus',
          'keeping your back': 'mantendo suas costas',
          'keeping your chest': 'mantendo seu peito',
          'keeping your core': 'mantendo seu core',
          'keeping your': 'mantendo seus',
          'keeping the': 'mantendo a',
          'by bending at the': 'flexionando os',
          'by bending at your': 'flexionando seus',
          'by extending your': 'estendendo seus',
          'by raising your': 'levantando seus',
          'by lowering your': 'abaixando seus',
          'by lowering your body down': 'abaixando seu corpo',
          'down into a squat position': 'até a posição de agachamento',
          'return to the starting position': 'retorne à posição inicial',
          'through your heels': 'através dos calcanhares',
          'through your': 'através dos seus',
          'pause for a moment': 'pause por um momento',
          'repeat for the': 'repita pelo',
          'for the desired number of repetitions': 'pelo número desejado de repetições',
          'top position': 'posição superior',
          'bottom position': 'posição inferior',
          'engage your': 'contraia seu',
          'contract your': 'contraia seu',
          'in front of you': 'na sua frente',
          'above your': 'acima do seu',
          'below your': 'abaixo do seu',
          'on top of your': 'em cima do seu',
          'under your': 'embaixo do seu',
          'next to your': 'ao lado do seu',
          'against your': 'contra seu',
          'towards your': 'em direção ao seu',
          'away from your': 'longe do seu',
          'slowly and controlled': 'lentamente e de forma controlada',
          'slowly and': 'lentamente e',
          'in a controlled manner': 'de forma controlada',
          'in a smooth': 'de forma suave',
          'with control': 'com controle',
          'with a smooth': 'com um movimento suave',
          'breathe in': 'inspire',
          'breathe out': 'expire',
          'inhale as you': 'inspire enquanto você',
          'exhale as you': 'expire enquanto você',
          'inhale while': 'inspire enquanto',
          'exhale while': 'expire enquanto',
        };
          
          // Aplicar traduções de frases (ordem importa - maiores primeiro)
          // Converter para lowercase para matching case-insensitive
          let translatedLower = translated.toLowerCase();
          const sortedPhrases = Object.keys(phraseTranslations).sort((a, b) => b.length - a.length);
          
          for (const phrase of sortedPhrases) {
            const regex = new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
            if (regex.test(translatedLower)) {
              translated = translated.replace(regex, (match) => {
                // Preservar capitalização da primeira letra se necessário
                if (match[0] === match[0].toUpperCase()) {
                  return phraseTranslations[phrase].charAt(0).toUpperCase() + phraseTranslations[phrase].slice(1);
                }
                return phraseTranslations[phrase];
              });
              translatedLower = translated.toLowerCase();
            }
          }
          
          // Depois, traduzir TODAS as palavras individuais restantes
          // Dividir o texto em palavras e traduzir cada uma
          const sortedWords = Object.keys(translations).sort((a, b) => b.length - a.length);
          
          // Traduzir palavras uma por uma, garantindo que todas sejam traduzidas
          // Fazer múltiplas passadas para garantir que todas as palavras sejam traduzidas
          let previousTranslation = '';
          let iterations = 0;
          const maxIterations = 3; // Máximo de iterações para evitar loop infinito
          
          while (previousTranslation !== translated && iterations < maxIterations) {
            previousTranslation = translated;
            translatedLower = translated.toLowerCase();
            
            for (const key of sortedWords) {
              // Ignorar chaves com parênteses (são variações contextuais)
              if (key.includes('(')) continue;
              
              // Criar regex que busca a palavra como palavra completa (não parte de outra)
              const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
              const regex = new RegExp(`\\b${escapedKey}\\b`, 'gi');
              
              // Verificar se a palavra existe no texto e ainda não foi traduzida
              if (regex.test(translatedLower)) {
                // Verificar se a palavra ainda está em inglês (não foi traduzida)
                const matches = translatedLower.match(regex);
                if (matches && matches.length > 0) {
                  translated = translated.replace(regex, (match) => {
                    // Preservar capitalização
                    const translation = translations[key];
                    if (match[0] === match[0].toUpperCase()) {
                      return translation.charAt(0).toUpperCase() + translation.slice(1);
                    }
                    return translation;
                  });
                  // Atualizar versão lowercase para próximas iterações
                  translatedLower = translated.toLowerCase();
                }
              }
            }
            
            iterations++;
          }
          
          if (iterations > 0) {
            console.log('[ExerciseDBService] Tradução manual concluída após', iterations, 'iterações');
          }
          
          // Traduzir variações contextuais (com parênteses) se necessário
          for (const key of Object.keys(translations)) {
            if (key.includes('(')) {
              const baseKey = key.split('(')[0].trim();
              const escapedKey = baseKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
              const regex = new RegExp(`\\b${escapedKey}\\b`, 'gi');
              if (regex.test(translatedLower)) {
                // Verificar contexto antes de traduzir
                const contextMatch = translatedLower.match(new RegExp(`\\b${escapedKey}\\b.*`, 'i'));
                if (contextMatch) {
                  const context = contextMatch[0].substring(0, 20); // Primeiros 20 caracteres após a palavra
                  // Se o contexto sugere que é adjetivo/substantivo, usar tradução contextual
                  if (context.includes(' arm') || context.includes(' position') || context.includes(' part')) {
                    translated = translated.replace(regex, (match) => {
                      const translation = translations[key];
                      if (match[0] === match[0].toUpperCase()) {
                        return translation.charAt(0).toUpperCase() + translation.slice(1);
                      }
                      return translation;
                    });
                    translatedLower = translated.toLowerCase();
                  }
                }
              }
            }
          }
          
          // Correções de concordância (plural/singular, gênero)
          translated = translated
            .replace(/\bseus\s+joelhos\s+flexionado\b/gi, 'seus joelhos flexionados')
            .replace(/\bseus\s+joelhos\s+bent\b/gi, 'seus joelhos flexionados')
            .replace(/\bpés\s+plano\b/gi, 'pés planos')
            .replace(/\bpés\s+flat\b/gi, 'pés planos')
            .replace(/\bcostas\s+reto\b/gi, 'costas retas')
            .replace(/\bcostas\s+straight\b/gi, 'costas retas')
            .replace(/\bbraços\s+reto\b/gi, 'braços retos')
            .replace(/\bbraços\s+straight\b/gi, 'braços retos')
            .replace(/\bpernas\s+reto\b/gi, 'pernas retas')
            .replace(/\bpernas\s+straight\b/gi, 'pernas retas')
            .replace(/\bseus\s+joelhos\s+flexionado\b/gi, 'seus joelhos flexionados')
            .replace(/\bsuas\s+joelhos\b/gi, 'seus joelhos')
            .replace(/\bseus\s+costas\b/gi, 'suas costas')
            .replace(/\bseus\s+pernas\b/gi, 'suas pernas')
            .replace(/\bseus\s+mãos\b/gi, 'suas mãos')
            .replace(/\bum\s+handles\b/gi, 'as alças')
            .replace(/\bum\s+handle\b/gi, 'a alça')
            .replace(/\bum\s+machine\b/gi, 'a máquina')
            .replace(/\bum\s+floor\b/gi, 'o chão')
            .replace(/\bum\s+ground\b/gi, 'o chão')
            .replace(/\bum\s+pad\b/gi, 'a almofada')
            .replace(/\bum\s+surface\b/gi, 'a superfície')
            .replace(/\bum\s+board\b/gi, 'a prancha')
            .replace(/\bum\s+desired\b/gi, 'o desejado')
            .replace(/\bum\s+height\b/gi, 'a altura')
            .replace(/\bum\s+weight\b/gi, 'o peso')
            .replace(/\bcabo\s+máquina\b/gi, 'máquina de cabo')
            .replace(/\bcable\s+machine\b/gi, 'máquina de cabo')
            .replace(/\bcom\s+um\s+overhand\s+grip\b/gi, 'com pegada pronada')
            .replace(/\bcom\s+um\s+underhand\s+grip\b/gi, 'com pegada supinada')
            .replace(/\bcom\s+um\s+neutral\s+grip\b/gi, 'com pegada neutra');
          
          // Capitalizar primeira letra se necessário
          if (translated.length > 0 && translated[0] !== translated[0].toUpperCase()) {
            translated = translated.charAt(0).toUpperCase() + translated.slice(1);
          }
          
          return translated;
        })
        .join('\n\n');
  }
}

