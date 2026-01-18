import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

export interface YouTubeVideo {
  videoId: string;
  title: string;
  description: string;
  thumbnail: string;
  viewCount: number;
  publishedAt: string;
  channelTitle: string;
  url: string;
}

@Injectable()
export class YouTubeService {
  private readonly apiKey: string;
  private readonly baseUrl = 'https://www.googleapis.com/youtube/v3';

  constructor(private configService: ConfigService) {
    this.apiKey = this.configService.get<string>('YOUTUBE_API_KEY') || '';

    if (!this.apiKey) {
      console.warn('[YouTubeService] YOUTUBE_API_KEY não configurado. A busca de vídeos do YouTube não funcionará.');
    } else {
      console.log('[YouTubeService] Chave da API configurada:', this.apiKey.substring(0, 10) + '...');
    }
  }

  /**
   * Busca o vídeo mais popular do YouTube para um exercício
   * Prioriza vídeos relevantes com mais visualizações
   */
  async searchExerciseVideo(exerciseName: string, targetMuscles?: string[], equipment?: string): Promise<YouTubeVideo | null> {
    if (!this.apiKey) {
      throw new Error('YOUTUBE_API_KEY não configurado');
    }

    try {
      // Construir query de busca focada no nome EXATO do exercício
      // Limpar e normalizar o nome do exercício
      const cleanExerciseName = exerciseName.trim();
      
      // Primeiro, tentar buscar com o nome exato entre aspas para máxima precisão
      // Isso força o YouTube a buscar a frase exata
      let searchQuery = `"${cleanExerciseName}" tutorial`;

      // Adicionar equipamento se disponível para refinar a busca
      if (equipment) {
        const equipmentMap: Record<string, string> = {
          'barbell': 'barra',
          'dumbbell': 'halteres',
          'cable': 'cabo',
          'machine': 'máquina',
          'body weight': 'peso corporal',
          'bodyweight': 'peso corporal',
        };
        const ptEquipment = equipmentMap[equipment.toLowerCase()] || equipment;
        searchQuery += ` ${ptEquipment}`;
      }

      console.log(`[YouTubeService] Buscando vídeo para: "${exerciseName}" - Query: "${searchQuery}"`);

      // Primeiro, buscar por relevância para ter resultados mais precisos
      const relevanceResponse = await axios.get(`${this.baseUrl}/search`, {
        params: {
          part: 'snippet',
          q: searchQuery,
          type: 'video',
          maxResults: 20, // Buscar mais vídeos para ter opções
          order: 'relevance', // Primeiro por relevância
          videoDefinition: 'high', // Priorizar vídeos em alta definição
          videoDuration: 'medium', // Duração média (4-20 minutos) - tutoriais geralmente são médios
          relevanceLanguage: 'pt', // Priorizar conteúdo em português
          regionCode: 'BR', // Priorizar conteúdo do Brasil
          key: this.apiKey,
        },
        timeout: 10000,
      });

      if (!relevanceResponse.data.items || relevanceResponse.data.items.length === 0) {
        console.log(`[YouTubeService] Nenhum vídeo encontrado para: ${searchQuery}`);
        return null;
      }

      // Buscar estatísticas de todos os vídeos relevantes
      const videoIds = relevanceResponse.data.items.map((item: any) => item.id.videoId).join(',');
      const statsResponse = await axios.get(`${this.baseUrl}/videos`, {
        params: {
          part: 'statistics,snippet',
          id: videoIds,
          key: this.apiKey,
        },
        timeout: 10000,
      });

      if (!statsResponse.data.items || statsResponse.data.items.length === 0) {
        return null;
      }

      // Combinar dados de busca com estatísticas e ordenar por visualizações
      const videosWithStats = relevanceResponse.data.items.map((item: any) => {
        const stats = statsResponse.data.items.find((v: any) => v.id === item.id.videoId);
        return {
          ...item,
          viewCount: stats ? parseInt(stats.statistics.viewCount || '0', 10) : 0,
        };
      });

      // Filtrar vídeos que realmente mencionam o exercício EXATO no título
      // Priorizar vídeos que têm o nome completo do exercício no título
      const exerciseNameLower = cleanExerciseName.toLowerCase();
      const exerciseWords = exerciseNameLower.split(/\s+/).filter((word: string) => word.length > 2);
      
      // Score de relevância: vídeos com nome completo no título têm prioridade máxima
      const videosWithRelevanceScore = videosWithStats.map((v: any) => {
        const title = (v.snippet.title || '').toLowerCase();
        const description = (v.snippet.description || '').toLowerCase();
        
        let relevanceScore = 0;
        
        // MÁXIMA RELEVÂNCIA: nome completo do exercício EXATO no título (prioridade absoluta)
        if (title.includes(exerciseNameLower)) {
          relevanceScore += 10000; // Pontuação muito alta para garantir prioridade
        }
        
        // ALTA RELEVÂNCIA: nome completo na descrição
        if (description.includes(exerciseNameLower)) {
          relevanceScore += 2000;
        }
        
        // MÉDIA-ALTA RELEVÂNCIA: todas as palavras principais no título (na ordem correta)
        const allWordsInTitle = exerciseWords.every((word: string) => title.includes(word));
        if (allWordsInTitle) {
          // Bonus se as palavras estão próximas (indicando que é o exercício específico)
          const titleWords = title.split(/\s+/);
          const exerciseWordIndices = exerciseWords.map((word: string) => 
            titleWords.findIndex((tw: string) => tw.includes(word))
          ).filter((idx: number) => idx !== -1);
          
          // Se todas as palavras estão presentes e próximas (diferença de índices pequena)
          if (exerciseWordIndices.length === exerciseWords.length) {
            const maxIndex = Math.max(...exerciseWordIndices);
            const minIndex = Math.min(...exerciseWordIndices);
            const wordSpread = maxIndex - minIndex;
            
            // Se as palavras estão próximas (spread pequeno), é mais relevante
            if (wordSpread <= exerciseWords.length + 2) {
              relevanceScore += 1000;
            } else {
              relevanceScore += 500;
            }
          } else {
            relevanceScore += 300;
          }
        }
        
        // BAIXA RELEVÂNCIA: algumas palavras no título (mas não todas)
        const someWordsInTitle = exerciseWords.filter((word: string) => title.includes(word)).length;
        if (someWordsInTitle > 0 && someWordsInTitle < exerciseWords.length) {
          relevanceScore += someWordsInTitle * 30; // Menos pontos para palavras parciais
        }
        
        return {
          ...v,
          relevanceScore,
        };
      });

      // Ordenar primeiro por relevância (maior score primeiro), depois por visualizações
      videosWithRelevanceScore.sort((a, b) => {
        if (b.relevanceScore !== a.relevanceScore) {
          return b.relevanceScore - a.relevanceScore;
        }
        return b.viewCount - a.viewCount;
      });

      // Filtrar apenas vídeos com relevância mínima significativa
      // Priorizar vídeos que têm pelo menos metade das palavras principais OU o nome completo
      const minRelevanceScore = Math.max(
        exerciseWords.length * 50, // Mínimo: pelo menos 50 pontos por palavra
        200 // Mínimo absoluto de 200 pontos
      );
      
      const relevantVideos = videosWithRelevanceScore.filter((v: any) => 
        v.relevanceScore >= minRelevanceScore || 
        v.relevanceScore >= 1000 // Aceitar vídeos com nome completo mesmo se não atingir o mínimo
      );

      // Se não encontrou vídeos com relevância mínima, usar apenas o top 1 mais relevante
      // Isso garante que sempre retornamos o vídeo mais próximo do exercício específico
      const videosToUse = relevantVideos.length > 0 
        ? relevantVideos 
        : videosWithRelevanceScore.slice(0, 1); // Apenas o mais relevante se não houver filtrados

      // Pegar o vídeo mais relevante (já está ordenado por relevância + visualizações)
      const video = videosToUse[0];
      const videoId = video.id.videoId;
      const viewCount = video.viewCount;

      const finalVideo = {
        videoId,
        title: video.snippet.title,
        description: video.snippet.description || '',
        thumbnail: video.snippet.thumbnails.high?.url || video.snippet.thumbnails.default?.url || '',
        viewCount,
        publishedAt: video.snippet.publishedAt,
        channelTitle: video.snippet.channelTitle,
        url: `https://www.youtube.com/watch?v=${videoId}`,
      };

      console.log(`[YouTubeService] Vídeo encontrado: "${finalVideo.title}" - ${finalVideo.viewCount.toLocaleString('pt-BR')} visualizações`);
      
      return finalVideo;
    } catch (error: any) {
      console.error('[YouTubeService] Erro ao buscar vídeo do YouTube:', error.message);
      if (error.response) {
        console.error('[YouTubeService] Status:', error.response.status);
        console.error('[YouTubeService] Data:', error.response.data);
      }
      throw new Error(`Erro ao buscar vídeo do YouTube: ${error.message}`);
    }
  }

  /**
   * Busca múltiplos vídeos relacionados a um exercício
   */
  async searchExerciseVideos(
    exerciseName: string,
    targetMuscles?: string[],
    equipment?: string,
    maxResults: number = 5,
  ): Promise<YouTubeVideo[]> {
    if (!this.apiKey) {
      throw new Error('YOUTUBE_API_KEY não configurado');
    }

    try {
      let searchQuery = exerciseName;
      const portugueseTerms = ['tutorial', 'como fazer', 'execução'];
      searchQuery += ` ${portugueseTerms[0]}`;

      if (equipment) {
        const equipmentMap: Record<string, string> = {
          'barbell': 'barra',
          'dumbbell': 'halteres',
          'cable': 'cabo',
          'machine': 'máquina',
          'body weight': 'peso corporal',
        };
        const ptEquipment = equipmentMap[equipment.toLowerCase()] || equipment;
        searchQuery += ` ${ptEquipment}`;
      }

      const response = await axios.get(`${this.baseUrl}/search`, {
        params: {
          part: 'snippet',
          q: searchQuery,
          type: 'video',
          maxResults,
          order: 'viewCount',
          videoDefinition: 'high',
          videoDuration: 'medium',
          relevanceLanguage: 'pt',
          regionCode: 'BR',
          key: this.apiKey,
        },
        timeout: 10000,
      });

      if (!response.data.items || response.data.items.length === 0) {
        return [];
      }

      // Buscar estatísticas para todos os vídeos
      const videoIds = response.data.items.map((item: any) => item.id.videoId).join(',');
      const statsResponse = await axios.get(`${this.baseUrl}/videos`, {
        params: {
          part: 'statistics,snippet',
          id: videoIds,
          key: this.apiKey,
        },
        timeout: 10000,
      });

      const videos: YouTubeVideo[] = response.data.items.map((item: any, index: number) => {
        const videoId = item.id.videoId;
        const stats = statsResponse.data.items.find((v: any) => v.id === videoId);
        const viewCount = stats ? parseInt(stats.statistics.viewCount || '0', 10) : 0;

        return {
          videoId,
          title: item.snippet.title,
          description: item.snippet.description,
          thumbnail: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.default?.url || '',
          viewCount,
          publishedAt: item.snippet.publishedAt,
          channelTitle: item.snippet.channelTitle,
          url: `https://www.youtube.com/watch?v=${videoId}`,
        };
      });

      // Ordenar por visualizações (maior primeiro)
      return videos.sort((a, b) => b.viewCount - a.viewCount);
    } catch (error: any) {
      console.error('[YouTubeService] Erro ao buscar vídeos do YouTube:', error.message);
      throw new Error(`Erro ao buscar vídeos do YouTube: ${error.message}`);
    }
  }
}

