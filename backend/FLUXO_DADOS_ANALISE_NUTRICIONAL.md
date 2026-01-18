# Fluxo de Dados - Análise Nutricional

## 📊 Origem dos Dados

Os dados exibidos na análise nutricional vêm de **duas tabelas principais**:

### 1. **Tabela `FoodConsumption`** (Registros de Consumo)
- **O que armazena**: Cada alimento consumido pelo aluno
- **Quando é criado**: Quando o aluno registra um consumo (via `/nutrition/log` ou `/nutrition/simulate`)
- **Campos principais**:
  - `foodId`: ID do alimento consumido
  - `quantityInGrams`: Quantidade em gramas
  - `consumedAt`: Data e hora do consumo
  - `mealId`: ID da refeição (se foi parte de uma refeição prescrita)
  - `isExtra`: Se é um alimento extra (fora do plano)
  - `isFreeMeal`: Se é uma refeição livre

### 2. **Tabela `NutritionAdherence`** (Aderência Diária)
- **O que armazena**: Totais diários calculados e percentual de aderência
- **Quando é criado/atualizado**: Automaticamente quando o aluno registra ou remove um consumo
- **Campos principais**:
  - `caloriesConsumed`: Total de calorias consumidas no dia
  - `carbsConsumed`: Total de carboidratos consumidos
  - `proteinsConsumed`: Total de proteínas consumidas
  - `fatsConsumed`: Total de gorduras consumidas
  - `adherencePercentage`: Percentual médio de aderência ao plano
  - `alerts`: Array de alertas (ex: "Pouca proteína no dia")

## 🔄 Fluxo Completo

### Passo 1: Aluno Registra Consumo
```
Aluno registra alimento → POST /food-consumption
  ↓
FoodConsumptionService.create()
  ↓
Registro salvo na tabela FoodConsumption
```

### Passo 2: Cálculo Automático de Aderência
```
Após salvar consumo → FoodConsumptionService.updateAdherence()
  ↓
1. Busca todos os consumos do dia (FoodConsumption)
2. Soma os valores nutricionais de cada alimento:
   - calories = Σ (food.caloriesPer100g × quantityInGrams / 100)
   - proteins = Σ (food.proteinsPer100g × quantityInGrams / 100)
   - carbs = Σ (food.carbsPer100g × quantityInGrams / 100)
   - fats = Σ (food.fatsPer100g × quantityInGrams / 100)
3. Busca as metas do dia (NutritionPlan → PlanDay)
4. Calcula percentual de aderência:
   - adherence = média de (calories%, carbs%, proteins%, fats%)
5. Gera alertas (ex: "Pouca proteína no dia")
  ↓
Salva/atualiza na tabela NutritionAdherence
```

### Passo 3: Análise para Personal Trainer
```
Personal acessa análise → GET /nutrition-adherence/analysis/:studentId
  ↓
NutritionAdherenceService.getAnalysis()
  ↓
1. Busca plano ativo do aluno (NutritionPlan)
2. Busca aderências dos últimos 30 dias (NutritionAdherence)
3. Calcula médias:
   - avgCalories = média de caloriesConsumed
   - avgProteins = média de proteinsConsumed
   - avgAdherence = média de adherencePercentage
4. Conta dias dentro/fora da meta (≥80% = dentro)
5. Retorna estrutura completa com:
   - plan: Plano nutricional ativo
   - period: Período de análise (últimos 30 dias)
   - averages: Médias calculadas
   - performance: Dias dentro/fora da meta
   - dailyData: Array com dados de cada dia
```

### Passo 4: Exibição no Frontend
```
Frontend recebe dados → frontend/app/nutrition/students/[id]/page.tsx
  ↓
1. Exibe cards de resumo (médias)
2. Gera gráficos (Recharts) com dados diários
3. Calcula insights e recomendações
4. Busca alimentos consumidos (GET /food-consumption/daily) para cada dia
5. Agrupa alimentos por refeição
6. Exibe histórico detalhado
```

## 📍 Endpoints Envolvidos

### Backend
- **`POST /food-consumption`**: Registra consumo → atualiza `NutritionAdherence`
- **`GET /food-consumption/daily`**: Busca alimentos consumidos em um dia específico
- **`GET /nutrition-adherence/analysis/:studentId`**: Retorna análise completa (últimos 30 dias)

### Frontend
- **`/nutrition/students/[id]`**: Página de análise nutricional do personal trainer

## 🔍 Cálculo de Aderência

A aderência é calculada da seguinte forma:

```typescript
// Para cada macro
caloriesAdherence = (consumido / meta) × 100 (máximo 100%)
carbsAdherence = (consumido / meta) × 100 (máximo 100%)
proteinsAdherence = (consumido / meta) × 100 (máximo 100%)
fatsAdherence = (consumido / meta) × 100 (máximo 100%)

// Aderência geral é a média dos 4
adherencePercentage = (caloriesAdherence + carbsAdherence + proteinsAdherence + fatsAdherence) / 4
```

## ⚠️ Alertas Gerados

Os alertas são gerados automaticamente quando:
- **Pouca proteína**: `proteinsConsumed < meta × 0.8`
- **Caloria muito baixa**: `caloriesConsumed < meta × 0.7`
- **Gordura muito alta**: `fatsConsumed > meta × 1.2`

## 📅 Período de Análise

A análise sempre mostra os **últimos 30 dias** de dados:
- `startDate`: 30 dias atrás
- `endDate`: Hoje
- `totalDays`: Número de dias com registros de aderência

## 🔗 Relacionamentos

```
Student (aluno)
  ↓
  ├─→ NutritionPlan (plano nutricional ativo)
  │     └─→ PlanDay (metas por dia da semana)
  │
  ├─→ FoodConsumption (alimentos consumidos)
  │     └─→ Food (dados nutricionais do alimento)
  │     └─→ Meal (refeição prescrita, se aplicável)
  │
  └─→ NutritionAdherence (aderência diária calculada)
```

## 💡 Observações Importantes

1. **Dados em tempo real**: A aderência é recalculada automaticamente sempre que um consumo é adicionado ou removido
2. **Um registro por dia**: A tabela `NutritionAdherence` tem um registro único por aluno por dia (chave composta `studentId + date`)
3. **Metas por dia da semana**: O sistema busca as metas específicas do dia da semana (ex: segunda-feira tem metas diferentes de domingo)
4. **Fallback**: Se não houver metas específicas para o dia, usa as metas gerais do plano



