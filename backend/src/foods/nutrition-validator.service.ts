import { Injectable, Logger } from '@nestjs/common';

/**
 * Serviço para validar valores nutricionais baseado em faixas esperadas
 * Ajuda a identificar alimentos com dados incorretos ou suspeitos
 */
@Injectable()
export class NutritionValidatorService {
  private readonly logger = new Logger(NutritionValidatorService.name);

  /**
   * Verifica se uma palavra é similar a outra (para evitar falsos positivos)
   * Retorna true se as palavras são muito diferentes
   */
  private isWordSimilar(word1: string, word2: string): boolean {
    const w1 = word1.toLowerCase();
    const w2 = word2.toLowerCase();
    
    // Se são idênticas, são similares
    if (w1 === w2) return true;
    
    // Se uma contém a outra completamente, são similares
    if (w1.length >= 4 && w2.length >= 4) {
      if (w1.includes(w2) || w2.includes(w1)) {
        // Mas verificar se não é apenas uma parte pequena
        const minLength = Math.min(w1.length, w2.length);
        const maxLength = Math.max(w1.length, w2.length);
        if (minLength / maxLength >= 0.7) {
          return true;
        }
      }
    }
    
    return false;
  }

  /**
   * Verifica se um alimento é relevante para a busca
   * Retorna um score de relevância (0-1) onde 1 é mais relevante
   */
  calculateRelevanceScore(searchQuery: string, foodName: string): number {
    const queryLower = searchQuery.toLowerCase().trim();
    const nameLower = foodName.toLowerCase();

    // Se a busca está vazia, retornar score médio
    if (!queryLower) {
      return 0.5;
    }

    // Dividir a busca em palavras significativas (mínimo 3 caracteres)
    const queryWords = queryLower.split(/\s+/).filter(w => w.length >= 3);
    
    // Se não há palavras significativas, retornar score baixo
    if (queryWords.length === 0) {
      return 0.2;
    }

    // Verificar se TODAS as palavras da busca estão no nome (como palavras completas)
    let allWordsMatch = true;
    let exactWordMatches = 0;
    
    for (const word of queryWords) {
      // Verificar se a palavra está no nome como palavra completa (com boundaries)
      const wordBoundaryRegex = new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      if (wordBoundaryRegex.test(nameLower)) {
        exactWordMatches++;
      } else {
        allWordsMatch = false;
        // Verificar se é uma substring que pode ser falsa (ex: "fran" em "frango")
        // Se a palavra da busca é menor que a palavra no nome, pode ser falsa
        const wordsInName = nameLower.split(/\s+/);
        let foundAsSubstring = false;
        for (const nameWord of wordsInName) {
          if (nameWord.includes(word) && nameWord.length > word.length) {
            // Verificar se é realmente similar ou apenas coincidência
            if (!this.isWordSimilar(word, nameWord)) {
              foundAsSubstring = true;
              break;
            }
          }
        }
        if (!foundAsSubstring) {
          allWordsMatch = false;
        }
      }
    }

    // Se todas as palavras correspondem como palavras completas, score máximo
    if (allWordsMatch && exactWordMatches === queryWords.length) {
      return 1.0;
    }

    // Se a maioria das palavras corresponde, score alto
    if (exactWordMatches >= queryWords.length * 0.7) {
      return 0.8;
    }

    // Se pelo menos uma palavra corresponde, score médio
    if (exactWordMatches > 0) {
      const matchRatio = exactWordMatches / queryWords.length;
      return 0.4 + matchRatio * 0.3; // Entre 0.4 e 0.7
    }

    // Verificar se a busca completa está no nome (mas não como palavra completa)
    if (nameLower.includes(queryLower)) {
      // Verificar se não é apenas uma coincidência parcial
      // Ex: "frango" não deve corresponder a "fran"
      if (queryLower.length >= 5) {
        // Busca longa, pode ser relevante mesmo se não for palavra completa
        return 0.5;
      }
      // Busca curta, pode ser falsa
      return 0.2;
    }

    // Nenhuma correspondência significativa
    return 0.1;
  }

  /**
   * Verifica se um alimento deve ser rejeitado por falta de relevância
   */
  isRelevant(searchQuery: string, foodName: string, minScore: number = 0.4): boolean {
    const score = this.calculateRelevanceScore(searchQuery, foodName);
    return score >= minScore;
  }

  /**
   * Valida se os valores nutricionais de um alimento fazem sentido
   * Retorna true se os valores parecem corretos, false se suspeitos
   */
  validateNutritionalValues(
    name: string,
    caloriesPer100g: number,
    carbsPer100g: number,
    proteinsPer100g: number,
    fatsPer100g: number,
  ): { isValid: boolean; reason?: string } {
    // Validações básicas
    if (caloriesPer100g <= 0) {
      return { isValid: false, reason: 'Calorias zeradas ou negativas' };
    }

    // Verificar se a soma dos macros faz sentido
    // 1g de carboidrato = 4 kcal, 1g de proteína = 4 kcal, 1g de gordura = 9 kcal
    const calculatedCalories = (carbsPer100g * 4) + (proteinsPer100g * 4) + (fatsPer100g * 9);
    const caloriesDiff = Math.abs(caloriesPer100g - calculatedCalories);

    // Permitir diferença de até 20% (devido a fibras, álcool, etc.)
    if (caloriesDiff > caloriesPer100g * 0.2 && caloriesPer100g > 50) {
      this.logger.warn(
        `Alimento "${name}": Diferença grande entre calorias reportadas (${caloriesPer100g}) e calculadas (${calculatedCalories.toFixed(1)})`,
      );
    }

    // Validações específicas por tipo de alimento (baseado no nome)
    const nameLower = name.toLowerCase();

    // Arroz e grãos
    if (nameLower.includes('arroz') || nameLower.includes('rice')) {
      // Arroz cozido/preparado geralmente tem:
      // - 120-160 kcal/100g
      // - 25-30g carbs/100g
      // - 2-3g proteínas/100g
      // - 0.2-2g gorduras/100g (arroz puro tem ~0.3g, preparado pode ter até 2g)
      
      if (fatsPer100g > 3) {
        return {
          isValid: false,
          reason: `Gordura muito alta para arroz (${fatsPer100g}g/100g). Arroz preparado normalmente tem 0.3-2g/100g`,
        };
      }

      if (carbsPer100g < 20 || carbsPer100g > 35) {
        return {
          isValid: false,
          reason: `Carboidratos fora da faixa esperada para arroz (${carbsPer100g}g/100g). Esperado: 25-30g/100g`,
        };
      }

      if (caloriesPer100g > 200) {
        return {
          isValid: false,
          reason: `Calorias muito altas para arroz (${caloriesPer100g}kcal/100g). Esperado: 120-160kcal/100g`,
        };
      }
    }

    // Frutas
    if (
      nameLower.includes('banana') ||
      nameLower.includes('maçã') ||
      nameLower.includes('apple') ||
      nameLower.includes('laranja') ||
      nameLower.includes('orange')
    ) {
      // Frutas geralmente têm baixa gordura
      if (fatsPer100g > 1) {
        return {
          isValid: false,
          reason: `Gordura muito alta para fruta (${fatsPer100g}g/100g)`,
        };
      }
    }

    // Carnes
    if (
      nameLower.includes('frango') ||
      nameLower.includes('chicken') ||
      nameLower.includes('peito') ||
      nameLower.includes('breast')
    ) {
      // Peito de frango tem alta proteína e baixa gordura
      if (proteinsPer100g < 20 && nameLower.includes('peito')) {
        return {
          isValid: false,
          reason: `Proteína muito baixa para peito de frango (${proteinsPer100g}g/100g). Esperado: 25-30g/100g`,
        };
      }
    }

    // Validação geral: gordura muito alta pode indicar erro
    // Se gordura > 30% das calorias totais e o alimento não é tipicamente gorduroso
    const fatCalories = fatsPer100g * 9;
    const fatPercentage = (fatCalories / caloriesPer100g) * 100;

    if (
      fatPercentage > 40 &&
      !nameLower.includes('óleo') &&
      !nameLower.includes('oil') &&
      !nameLower.includes('azeite') &&
      !nameLower.includes('manteiga') &&
      !nameLower.includes('butter') &&
      !nameLower.includes('abacate') &&
      !nameLower.includes('avocado')
    ) {
      return {
        isValid: false,
        reason: `Gordura representa ${fatPercentage.toFixed(1)}% das calorias, o que é suspeito para este tipo de alimento`,
      };
    }

    return { isValid: true };
  }

  /**
   * Calcula um score de confiabilidade baseado em vários fatores
   * Retorna um valor de 0 a 1, onde 1 é mais confiável
   */
  calculateReliabilityScore(
    dataType: string | undefined,
    brandOwner: string | undefined,
    name: string,
    caloriesPer100g: number,
    carbsPer100g: number,
    proteinsPer100g: number,
    fatsPer100g: number,
  ): number {
    let score = 0.5; // Base

    // Foundation Foods são mais confiáveis
    if (dataType === 'Foundation') {
      score += 0.3;
    } else if (dataType === 'SR Legacy') {
      score += 0.2;
    } else if (dataType === 'Branded') {
      score += 0.1; // Menos confiável
    }

    // Alimentos sem marca são geralmente mais genéricos e confiáveis
    if (!brandOwner) {
      score += 0.1;
    }

    // Validar valores nutricionais
    const validation = this.validateNutritionalValues(
      name,
      caloriesPer100g,
      carbsPer100g,
      proteinsPer100g,
      fatsPer100g,
    );

    if (validation.isValid) {
      score += 0.1;
    } else {
      score -= 0.2; // Penalizar valores suspeitos
    }

    return Math.max(0, Math.min(1, score)); // Garantir entre 0 e 1
  }
}

