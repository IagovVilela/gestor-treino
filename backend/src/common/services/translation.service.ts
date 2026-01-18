import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

/**
 * Interface para providers de tradução
 */
interface TranslationProvider {
  name: string;
  translate(text: string): Promise<string>;
  isAvailable(): boolean;
}

@Injectable()
export class TranslationService {
  private providers: TranslationProvider[] = [];

  constructor(private configService: ConfigService) {
    // Inicializar providers na ordem de preferência
    this.providers = [
      new MyMemoryProvider(),
      new LibreTranslateProvider(),
      new GoogleTranslateProvider(),
    ];
    
    console.log(`[TranslationService] Inicializado com ${this.providers.length} providers de tradução`);
    this.providers.forEach((provider, index) => {
      console.log(`[TranslationService] Provider ${index + 1}: ${provider.name}`);
    });
  }

  /**
   * Traduzir texto de inglês para português usando múltiplas APIs com fallback automático
   */
  async translateToPortuguese(text: string): Promise<string> {
    if (!text || text.trim().length === 0) {
      console.log('[TranslationService] Texto vazio, retornando original');
      return text;
    }

    console.log('[TranslationService] ===== INICIANDO TRADUÇÃO =====');
    console.log('[TranslationService] Tamanho do texto:', text.length, 'caracteres');
    console.log('[TranslationService] Primeiros 100 caracteres:', text.substring(0, 100) + '...');

    // Se o texto for muito longo, dividir em partes
    if (text.length > 450) {
      console.log('[TranslationService] Texto muito longo, dividindo em partes...');
      return await this.translateLongText(text);
    }

    // Tentar cada provider até que um funcione
    let lastError: any = null;
    
    for (let i = 0; i < this.providers.length; i++) {
      const provider = this.providers[i];
      
      if (!provider.isAvailable()) {
        console.log(`[TranslationService] Provider ${provider.name} não disponível, pulando...`);
        continue;
      }

      try {
        console.log(`[TranslationService] Tentando traduzir com ${provider.name}...`);
        const translated = await provider.translate(text);
        
        // Verificar se a tradução funcionou
        if (translated && translated !== text && translated.trim().length > 0) {
          const portugueseWords = ['com', 'para', 'seus', 'suas', 'mantendo', 'flexionando', 'estendendo', 'levantando', 'abaixando', 'comece', 'fique', 'segure', 'empurre'];
          const hasPortugueseWords = portugueseWords.some(word => translated.toLowerCase().includes(word));
          
          if (hasPortugueseWords || translated.length > text.length * 0.5) {
            console.log(`[TranslationService] ✅ Tradução bem-sucedida com ${provider.name}!`);
            console.log('[TranslationService] Original:', text.substring(0, 80) + '...');
            console.log('[TranslationService] Traduzido:', translated.substring(0, 80) + '...');
            console.log('[TranslationService] ===== TRADUÇÃO FINALIZADA =====');
            return translated;
          } else {
            console.warn(`[TranslationService] ⚠️ ${provider.name} retornou tradução inadequada, tentando próximo provider...`);
            lastError = new Error('Tradução inadequada');
            continue;
          }
        } else {
          console.warn(`[TranslationService] ⚠️ ${provider.name} não traduziu o texto, tentando próximo provider...`);
          lastError = new Error('Texto não traduzido');
          continue;
        }
      } catch (error: any) {
        console.error(`[TranslationService] ❌ Erro ao usar ${provider.name}:`, error.message);
        
        // Se for erro 429 (limite excedido), continuar para próximo provider
        if (error.response?.status === 429) {
          console.warn(`[TranslationService] ⚠️ ${provider.name} atingiu limite (429), tentando próximo provider...`);
          lastError = error;
          continue;
        }
        
        // Se for erro de DNS (ENOTFOUND), também continuar para próximo provider
        if (error.code === 'ENOTFOUND' || error.message?.includes('ENOTFOUND')) {
          console.warn(`[TranslationService] ⚠️ ${provider.name} não está acessível (DNS), tentando próximo provider...`);
          lastError = error;
          continue;
        }
        
        // Para outros erros, também tentar próximo provider
        lastError = error;
        continue;
      }
    }

    // Se todos os providers falharam
    console.error('[TranslationService] ❌ Todos os providers falharam. Retornando texto original.');
    if (lastError) {
      console.error('[TranslationService] Último erro:', lastError.message);
    }
    console.log('[TranslationService] ===== TRADUÇÃO FINALIZADA =====');
    return text;
  }

  /**
   * Traduzir texto longo dividindo em partes
   */
  private async translateLongText(text: string): Promise<string> {
    console.log('[TranslationService] Dividindo texto longo em partes...');
    console.log('[TranslationService] Tamanho total do texto:', text.length, 'caracteres');
    
    const sentences = text.split(/(?<=[.!?])\s+|(?<=\n\n)/);
    console.log('[TranslationService] Dividido em', sentences.length, 'sentenças');
    
    const translatedParts: string[] = [];
    let currentChunk = '';
    let chunkIndex = 0;

    for (let i = 0; i < sentences.length; i++) {
      const sentence = sentences[i];
      const potentialChunk = currentChunk + (currentChunk ? ' ' : '') + sentence;
      
      if (potentialChunk.length > 400 && currentChunk.length > 0) {
        chunkIndex++;
        console.log(`[TranslationService] Traduzindo chunk ${chunkIndex} (${currentChunk.length} caracteres)...`);
        const translated = await this.translateToPortuguese(currentChunk.trim());
        translatedParts.push(translated);
        currentChunk = sentence;
        await new Promise(resolve => setTimeout(resolve, 300));
      } else {
        currentChunk = potentialChunk;
      }
    }

    if (currentChunk.trim().length > 0) {
      chunkIndex++;
      console.log(`[TranslationService] Traduzindo chunk final ${chunkIndex} (${currentChunk.trim().length} caracteres)...`);
      const translated = await this.translateToPortuguese(currentChunk.trim());
      translatedParts.push(translated);
    }

    const result = translatedParts.join(' ');
    console.log('[TranslationService] Tradução completa:', result.length, 'caracteres');
    return result;
  }

  /**
   * Traduzir texto de português para inglês (para buscas na API USDA)
   */
  async translateToEnglish(text: string): Promise<string> {
    if (!text || text.trim().length === 0) {
      return text;
    }

    // Tentar cada provider até que um funcione
    let lastError: any = null;
    
    for (let i = 0; i < this.providers.length; i++) {
      const provider = this.providers[i];
      
      if (!provider.isAvailable()) {
        console.log(`[TranslationService] Provider ${provider.name} não disponível, pulando...`);
        continue;
      }

      try {
        console.log(`[TranslationService] Tentando traduzir "${text}" para inglês usando ${provider.name}...`);
        
        // Usar método genérico de tradução invertida
        const translated = await this.translateWithProvider(provider, text, 'pt', 'en');
        
        if (translated && translated.trim().length > 0 && translated !== text) {
          console.log(`[TranslationService] ✅ Tradução bem-sucedida com ${provider.name}: "${translated}"`);
          return translated.trim();
        }
      } catch (error: any) {
        console.log(`[TranslationService] ❌ Erro ao usar ${provider.name}: ${error.message}`);
        lastError = error;
        continue; // Tentar próximo provider
      }
    }

    // Se nenhum provider funcionou, retornar texto original
    console.log(`[TranslationService] ⚠️ Nenhum provider funcionou, retornando texto original`);
    return text;
  }

  /**
   * Método genérico para traduzir com um provider específico
   */
  private async translateWithProvider(
    provider: TranslationProvider,
    text: string,
    sourceLang: string,
    targetLang: string,
  ): Promise<string> {
    // Para MyMemory
    if (provider.name === 'MyMemory') {
      const response = await axios.get('https://api.mymemory.translated.net/get', {
        params: {
          q: text,
          langpair: `${sourceLang}|${targetLang}`,
        },
        timeout: 10000,
      });

      if (response.data?.responseData?.translatedText) {
        return response.data.responseData.translatedText;
      }
      throw new Error('MyMemory não retornou tradução');
    }

    // Para LibreTranslate
    if (provider.name === 'LibreTranslate') {
      const response = await axios.post(
        'https://libretranslate.de/translate',
        {
          q: text,
          source: sourceLang,
          target: targetLang,
          format: 'text',
        },
        {
          timeout: 15000,
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          },
        }
      );

      if (response.data?.translatedText) {
        return response.data.translatedText;
      }
      if (response.data?.translated) {
        return response.data.translated;
      }
      if (response.data?.text) {
        return response.data.text;
      }
      throw new Error('LibreTranslate não retornou tradução válida');
    }

    // Para Google Translate
    if (provider.name === 'GoogleTranslate (Proxy)') {
      const textToTranslate = text.length > 5000 ? text.substring(0, 5000) : text;
      const response = await axios.get(
        'https://translate.googleapis.com/translate_a/single',
        {
          params: {
            client: 'gtx',
            sl: sourceLang,
            tl: targetLang,
            dt: 't',
            q: textToTranslate,
          },
          timeout: 15000,
          headers: {
            'User-Agent': 'Mozilla/5.0',
          },
        }
      );

      if (response.data && Array.isArray(response.data) && response.data[0]) {
        const translatedParts = response.data[0]
          .map((item: any[]) => item && Array.isArray(item) && item[0] ? item[0] : '')
          .filter((text: string) => text && text.trim().length > 0)
          .join('');
        
        if (translatedParts && translatedParts.trim().length > 0) {
          return translatedParts.trim();
        }
      }
      throw new Error('GoogleTranslate não retornou tradução válida');
    }

    throw new Error(`Provider ${provider.name} não suporta tradução genérica`);
  }

  /**
   * Traduzir array de textos
   */
  async translateArray(texts: string[]): Promise<string[]> {
    if (texts.length === 0) {
      return texts;
    }

    try {
      const translatedTexts: string[] = [];

      for (const text of texts) {
        if (text && text.trim().length > 0) {
          const translated = await this.translateToPortuguese(text);
          translatedTexts.push(translated);
          await new Promise(resolve => setTimeout(resolve, 300));
        } else {
          translatedTexts.push(text);
        }
      }

      return translatedTexts;
    } catch (error: any) {
      console.error('[TranslationService] Erro ao traduzir array:', error.message);
      return texts;
    }
  }
}

/**
 * Provider MyMemory (100 traduções/dia gratuitas)
 */
class MyMemoryProvider implements TranslationProvider {
  name = 'MyMemory';
  private readonly baseUrl = 'https://api.mymemory.translated.net/get';

  isAvailable(): boolean {
    return true; // Sempre disponível
  }

  async translate(text: string): Promise<string> {
    const encodedText = encodeURIComponent(text);
    
    const response = await axios.get(
      `${this.baseUrl}?q=${encodedText}&langpair=en|pt-BR`,
      {
        timeout: 15000,
        headers: {
          'User-Agent': 'Mozilla/5.0',
        },
      }
    );

    if (response.data?.responseData?.translatedText) {
      return response.data.responseData.translatedText;
    }

    throw new Error('MyMemory não retornou tradução');
  }
}

/**
 * Provider LibreTranslate (gratuito, mas com limites)
 */
class LibreTranslateProvider implements TranslationProvider {
  name = 'LibreTranslate';
  // Usar instância pública oficial do LibreTranslate
  private readonly baseUrl = 'https://libretranslate.de/translate';

  isAvailable(): boolean {
    return true; // Sempre disponível
  }

  async translate(text: string): Promise<string> {
    try {
      const response = await axios.post(
        this.baseUrl,
        {
          q: text,
          source: 'en',
          target: 'pt',
          format: 'text',
        },
        {
          timeout: 15000,
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          },
        }
      );

      // LibreTranslate pode retornar tradução em diferentes formatos
      if (response.data?.translatedText) {
        return response.data.translatedText;
      }
      
      // Verificar se retornou tradução diretamente no campo 'translated'
      if (response.data?.translated) {
        return response.data.translated;
      }
      
      // Verificar se retornou no campo 'text'
      if (response.data?.text) {
        return response.data.text;
      }
      
      // Se não encontrou tradução válida, lançar erro
      throw new Error('LibreTranslate não retornou tradução válida');
    } catch (error: any) {
      // Se for erro 429, 400 ou erro de DNS, repassar para tentar próximo provider
      if (error.response?.status === 429 || error.response?.status === 400) {
        throw error;
      }
      // Se for erro de DNS (ENOTFOUND), também repassar
      if (error.code === 'ENOTFOUND' || error.message?.includes('ENOTFOUND')) {
        throw error;
      }
      throw new Error(`LibreTranslate error: ${error.message}`);
    }
  }
}

/**
 * Provider Google Translate (via API não oficial, gratuita)
 * Usa uma API proxy que não requer chave
 */
class GoogleTranslateProvider implements TranslationProvider {
  name = 'GoogleTranslate (Proxy)';
  private readonly baseUrl = 'https://translate.googleapis.com/translate_a/single';

  isAvailable(): boolean {
    return true;
  }

  async translate(text: string): Promise<string> {
    try {
      // Limitar tamanho do texto para evitar problemas
      const textToTranslate = text.length > 5000 ? text.substring(0, 5000) : text;
      
      const response = await axios.get(
        this.baseUrl,
        {
          params: {
            client: 'gtx',
            sl: 'en',
            tl: 'pt',
            dt: 't',
            q: textToTranslate,
          },
          timeout: 15000,
          headers: {
            'User-Agent': 'Mozilla/5.0',
          },
        }
      );

      // Google Translate retorna um array complexo
      if (response.data && Array.isArray(response.data) && response.data[0]) {
        const translatedParts = response.data[0]
          .map((item: any[]) => item && Array.isArray(item) && item[0] ? item[0] : '')
          .filter((text: string) => text && text.trim().length > 0)
          .join('');
        
        if (translatedParts && translatedParts.trim().length > 0) {
          return translatedParts.trim();
        }
      }

      throw new Error('GoogleTranslate não retornou tradução válida');
    } catch (error: any) {
      if (error.response?.status === 429) {
        throw error;
      }
      throw new Error(`GoogleTranslate error: ${error.message}`);
    }
  }
}
