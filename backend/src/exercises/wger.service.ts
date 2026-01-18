import { Injectable } from '@nestjs/common';
import axios from 'axios';

interface WgerExercise {
  id: number;
  name: string;
  description: string;
  category: number;
  muscles: number[];
  muscles_secondary: number[];
  equipment: number[];
  images: Array<{
    id: number;
    image: string;
    is_main: boolean;
  }>;
  comments: Array<{
    id: number;
    comment: string;
  }>;
}

interface WgerMuscle {
  id: number;
  name: string;
  name_en: string;
  is_front: boolean;
}

interface WgerEquipment {
  id: number;
  name: string;
}

interface WgerCategory {
  id: number;
  name: string;
}

@Injectable()
export class WgerService {
  private readonly baseUrl = 'https://wger.de/api/v2';
  private readonly httpService = axios.create({
    baseURL: this.baseUrl,
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
    },
  });

  /**
   * Buscar exercícios da API wger
   */
  async searchExercises(params?: {
    language?: number; // 2 = Portuguese
    category?: number;
    equipment?: number;
    muscles?: number;
    search?: string;
    limit?: number;
    offset?: number;
  }) {
    try {
      const requestParams: any = {
        limit: params?.limit || 20,
        offset: params?.offset || 0,
      };

      // Adicionar parâmetros apenas se fornecidos (removendo language que pode causar erro)
      if (params?.category) requestParams.category = params.category;
      if (params?.equipment) requestParams.equipment = params.equipment;
      if (params?.muscles) requestParams.muscles = params.muscles;
      if (params?.search) requestParams.search = params.search;

      console.log('[WgerService] Buscando exercícios com params:', requestParams);
      
      // Buscar exercícios com todas as informações incluídas
      const response = await this.httpService.get('/exercise', {
        params: {
          ...requestParams,
          // Incluir imagens e outras informações relacionadas
        },
        timeout: 10000, // 10 segundos de timeout
      });

      console.log('[WgerService] Resposta recebida, count:', response.data?.count);

      if (!response.data) {
        throw new Error('Resposta vazia da API wger');
      }

      return {
        count: response.data.count || 0,
        next: response.data.next || null,
        previous: response.data.previous || null,
        results: (response.data.results || []) as WgerExercise[],
      };
    } catch (error: any) {
      console.error('Erro ao buscar exercícios do wger:', error.message);
      if (error.response) {
        console.error('Status:', error.response.status);
        console.error('Data:', error.response.data);
      }
      throw new Error(`Erro ao buscar exercícios do wger: ${error.message}`);
    }
  }

  /**
   * Buscar detalhes de um exercício específico
   */
  async getExerciseById(id: number) {
    try {
      // Buscar com todos os detalhes incluindo imagens
      const response = await this.httpService.get(`/exercise/${id}`, {
        params: {
          language: 2, // Português se disponível
        },
      });
      return response.data as WgerExercise;
    } catch (error: any) {
      console.error(`Erro ao buscar exercício ${id} do wger:`, error.message);
      if (error.response) {
        console.error('Status:', error.response.status);
        console.error('Data:', error.response.data);
      }
      throw new Error(`Erro ao buscar exercício do wger: ${error.message}`);
    }
  }

  /**
   * Buscar músculos disponíveis
   */
  async getMuscles(): Promise<WgerMuscle[]> {
    try {
      const response = await this.httpService.get('/muscle');
      return response.data.results as WgerMuscle[];
    } catch (error) {
      console.error('Erro ao buscar músculos do wger:', error);
      throw error;
    }
  }

  /**
   * Buscar equipamentos disponíveis
   */
  async getEquipment(): Promise<WgerEquipment[]> {
    try {
      const response = await this.httpService.get('/equipment');
      return response.data.results as WgerEquipment[];
    } catch (error) {
      console.error('Erro ao buscar equipamentos do wger:', error);
      throw error;
    }
  }

  /**
   * Buscar categorias de exercícios
   */
  async getCategories(): Promise<WgerCategory[]> {
    try {
      const response = await this.httpService.get('/exercisecategory');
      return response.data.results as WgerCategory[];
    } catch (error) {
      console.error('Erro ao buscar categorias do wger:', error);
      throw error;
    }
  }

  /**
   * Converter exercício do wger para formato do nosso sistema
   */
  convertWgerExerciseToOurFormat(
    wgerExercise: WgerExercise,
    muscles: WgerMuscle[],
    equipment: WgerEquipment[],
  ) {
    // Mapear músculos (com fallback seguro e tradução)
    const targetMuscles = (wgerExercise.muscles || []).map((muscleId) => {
      const muscle = muscles.find((m) => m.id === muscleId);
      // Priorizar nome em português, depois inglês, depois ID
      const muscleName = muscle?.name || muscle?.name_en || `Músculo ${muscleId}`;
      
      // Traduzir nomes comuns de músculos do inglês para português
      const translations: Record<string, string> = {
        'Gluteus maximus': 'Glúteo máximo',
        'Gluteus medius': 'Glúteo médio',
        'Gluteus minimus': 'Glúteo mínimo',
        'Quadriceps': 'Quadríceps',
        'Hamstrings': 'Isquiotibiais',
        'Biceps brachii': 'Bíceps braquial',
        'Triceps brachii': 'Tríceps braquial',
        'Pectoralis major': 'Peitoral maior',
        'Pectoralis minor': 'Peitoral menor',
        'Latissimus dorsi': 'Latíssimo do dorso',
        'Trapezius': 'Trapézio',
        'Deltoid': 'Deltóide',
        'Rectus abdominis': 'Reto abdominal',
        'Obliques': 'Oblíquos',
        'Erector spinae': 'Eretor da espinha',
        'Calves': 'Panturrilhas',
        'Gastrocnemius': 'Gastrocnêmio',
        'Soleus': 'Sóleo',
        'Forearms': 'Antebraços',
        'Rhomboids': 'Romboides',
        'Seratus anterior': 'Serrátil anterior',
        'Infraspinatus': 'Infraespinhal',
        'Supraspinatus': 'Supraespinhal',
        'Teres major': 'Redondo maior',
        'Teres minor': 'Redondo menor',
      };
      
      // Verificar se precisa traduzir
      if (translations[muscleName]) {
        return translations[muscleName];
      }
      
      return muscleName;
    });

    // Mapear equipamento (com fallback seguro e tradução)
    let equipmentName = 'Sem equipamento';
    if (wgerExercise.equipment && wgerExercise.equipment.length > 0) {
      const equipmentItem = equipment.find((e) => e.id === wgerExercise.equipment[0]);
      if (equipmentItem?.name) {
        // Traduzir nomes comuns de equipamentos
        const equipmentTranslations: Record<string, string> = {
          'Barbell': 'Barra',
          'Dumbbell': 'Halteres',
          'Kettlebell': 'Kettlebell',
          'Cable': 'Cabo',
          'Machine': 'Máquina',
          'Body weight': 'Peso corporal',
          'Resistance band': 'Faixa elástica',
          'Medicine ball': 'Medicine ball',
          'Pull-up bar': 'Barra de flexão',
          'Bench': 'Banco',
        };
        
        equipmentName = equipmentTranslations[equipmentItem.name] || equipmentItem.name;
      }
    }

    // Determinar nível (baseado na categoria ou padrão)
    let level = 'iniciante';
    if (wgerExercise.category === 10) { // Cardio
      level = 'iniciante';
    } else if (wgerExercise.category === 8) { // Força
      level = 'intermediario';
    }

    // Buscar URL de vídeo (se houver nos comentários)
    let videoUrl: string | undefined;
    if (wgerExercise.comments && wgerExercise.comments.length > 0) {
      const videoComment = wgerExercise.comments.find((c) =>
        c.comment?.toLowerCase().includes('youtube') ||
        c.comment?.toLowerCase().includes('video')
      );
      if (videoComment) {
        // Extrair URL do comentário (simplificado)
        const urlMatch = videoComment.comment.match(/https?:\/\/[^\s]+/);
        if (urlMatch) {
          videoUrl = urlMatch[0];
        }
      }
    }

    // Traduzir nome do exercício se estiver em inglês (buscas comuns)
    let exerciseName = wgerExercise.name || 'Exercício sem nome';
    
    // Se o nome estiver vazio ou for muito genérico, tentar melhorar
    if (!wgerExercise.name || wgerExercise.name.trim() === '') {
      exerciseName = 'Exercício sem nome';
    }
    
    return {
      name: exerciseName,
      description: wgerExercise.description || '',
      targetMuscles: targetMuscles.length > 0 ? targetMuscles : ['Não especificado'],
      equipment: equipmentName,
      level,
      videoUrl,
      // Imagens do wger - construir URLs completas
      images: (wgerExercise.images || []).map((img) => {
        if (!img || !img.image) return null;
        const imagePath = img.image;
        
        // Se já é URL completa, usar como está
        if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
          return imagePath;
        }
        
        // Se começa com /media/, adicionar domínio do wger
        if (imagePath.startsWith('/media/')) {
          return `https://wger.de${imagePath}`;
        }
        
        // Se começa com /, adicionar domínio do wger
        if (imagePath.startsWith('/')) {
          return `https://wger.de${imagePath}`;
        }
        
        // Caso contrário, construir URL completa
        return `https://wger.de/media/exercise-images/${imagePath}`;
      }).filter((url): url is string => url !== null && url !== undefined),
    };
  }
}

