# Fluxo de Atualização dos Dados Nutricionais

## 📋 Visão Geral

Este documento explica como os dados nutricionais são atualizados no sistema, desde o registro de consumo até a exibição no dashboard.

## 🔄 Fluxo Completo de Atualização

### 1. **Registro de Consumo** (`POST /food-consumption`)

Quando o usuário registra um consumo de alimento:

```
Frontend → Backend → Banco de Dados → Cálculo de Aderência → Frontend
```

**Passos:**
1. Usuário registra consumo na página `/nutrition/log`
2. Frontend envia `POST /food-consumption` com:
   - `foodId`: ID do alimento
   - `quantityInGrams`: Quantidade em gramas
   - `mealId`: ID da refeição (opcional)
   - `consumedAt`: Data/hora do consumo
3. Backend (`FoodConsumptionService.create`):
   - Valida se o alimento existe
   - Valida se o aluno existe
   - Valida se a refeição pertence ao aluno (se `mealId` fornecido)
   - Cria registro em `FoodConsumption`
   - **Chama `updateAdherence()` automaticamente**

### 2. **Cálculo Automático de Aderência** (`updateAdherence`)

Após criar o consumo, o sistema **automaticamente** calcula e atualiza a aderência:

**Processo:**
1. Busca todos os consumos do dia (`getDailyConsumption`)
2. Calcula totais:
   - Soma todas as calorias consumidas
   - Soma todos os carboidratos consumidos
   - Soma todas as proteínas consumidas
   - Soma todas as gorduras consumidas
3. Busca o plano nutricional ativo do aluno
4. Identifica o dia da semana e busca as metas do dia
5. Calcula aderência para cada macro:
   - `caloriesAdherence = (consumido / meta) * 100`
   - `carbsAdherence = (consumido / meta) * 100`
   - `proteinsAdherence = (consumido / meta) * 100`
   - `fatsAdherence = (consumido / meta) * 100`
6. Calcula aderência média: `(calories + carbs + proteins + fats) / 4`
7. Gera alertas (se necessário):
   - "Pouca proteína no dia" (se < 80% da meta)
   - "Caloria muito baixa" (se < 70% da meta)
   - "Gordura muito alta" (se > 120% da meta)
8. Salva/atualiza em `NutritionAdherence` (tabela de aderência diária)

### 3. **Atualização da Página** (`GET /nutrition-adherence/daily/:userId`)

A página do dashboard busca os dados atualizados:

**Frontend (`/nutrition/page.tsx`):**
1. Chama `GET /nutrition-plans/active/:userId` → Busca plano ativo
2. Chama `GET /nutrition-adherence/daily/:userId?date=2026-01-17` → Busca aderência do dia
3. Backend retorna:
   ```json
   {
     "date": "2026-01-17",
     "adherence": 45.5,
     "calories": {
       "consumed": 900,
       "target": 2000
     },
     "macros": {
       "protein": { "consumed": 60, "target": 150 },
       "carbs": { "consumed": 100, "target": 200 },
       "fats": { "consumed": 30, "target": 65 }
     },
     "alerts": ["Pouca proteína no dia"]
   }
   ```
4. Frontend atualiza a interface com os novos valores

## 🔔 Mecanismos de Atualização Automática

### 1. **Evento Customizado** (`nutrition-data-updated`)

Quando um consumo é registrado ou removido:
- Frontend dispara evento: `window.dispatchEvent(new CustomEvent('nutrition-data-updated'))`
- Dashboard escuta o evento e recarrega os dados automaticamente

**Onde é disparado:**
- `/nutrition/log` → Após registrar consumo
- `/nutrition/log` → Após remover consumo
- `/nutrition/simulate` → Após adicionar ao consumo

### 2. **Evento de Foco** (`window.focus`)

Quando o usuário volta para a aba/página:
- Dashboard detecta que a página recebeu foco
- Recarrega os dados automaticamente

### 3. **Evento de Visibilidade** (`visibilitychange`)

Quando a aba se torna visível novamente:
- Dashboard detecta mudança de visibilidade
- Recarrega os dados automaticamente

### 4. **Botão Manual** (`Atualizar`)

Usuário pode clicar no botão "Atualizar" para forçar atualização:
- Chama `fetchData()` manualmente
- Mostra loading durante atualização

## 📊 Estrutura de Dados

### Tabela `FoodConsumption`
Armazena cada registro de consumo:
```sql
- id: UUID
- studentId: UUID (referencia Student.id)
- foodId: UUID (referencia Food.id)
- quantityInGrams: Float
- mealId: UUID? (opcional, referencia Meal.id)
- consumedAt: DateTime
- isExtra: Boolean
- isFreeMeal: Boolean
- replacedFoodId: UUID? (opcional)
```

### Tabela `NutritionAdherence`
Armazena aderência calculada por dia:
```sql
- id: UUID
- studentId: UUID (referencia Student.id)
- date: Date
- caloriesConsumed: Float
- carbsConsumed: Float
- proteinsConsumed: Float
- fatsConsumed: Float
- adherencePercentage: Float (0-100)
- alerts: JSON? (array de strings)
```

## ⚙️ O Que Precisa Ser Feito no Sistema

### ✅ Já Implementado (Automático)

1. **Registro de Consumo** → Cria `FoodConsumption`
2. **Cálculo de Aderência** → Atualiza `NutritionAdherence` automaticamente
3. **Busca de Dados** → Endpoints prontos para buscar aderência
4. **Atualização Automática** → Eventos e listeners configurados

### 🔧 O Que Acontece Automaticamente

1. **Ao registrar consumo:**
   - ✅ Cria registro em `FoodConsumption`
   - ✅ Calcula totais do dia
   - ✅ Atualiza `NutritionAdherence`
   - ✅ Dispara evento `nutrition-data-updated`
   - ✅ Dashboard atualiza automaticamente

2. **Ao remover consumo:**
   - ✅ Remove registro de `FoodConsumption`
   - ✅ Recalcula totais do dia
   - ✅ Atualiza `NutritionAdherence`
   - ✅ Dispara evento `nutrition-data-updated`
   - ✅ Dashboard atualiza automaticamente

3. **Ao voltar para a página:**
   - ✅ Detecta foco/visibilidade
   - ✅ Busca dados atualizados
   - ✅ Atualiza interface

## 🎯 Resumo: Como Funciona

```
1. Usuário registra consumo
   ↓
2. Backend cria FoodConsumption
   ↓
3. Backend calcula aderência (updateAdherence)
   ↓
4. Backend salva em NutritionAdherence
   ↓
5. Frontend dispara evento 'nutrition-data-updated'
   ↓
6. Dashboard escuta evento
   ↓
7. Dashboard busca dados atualizados (GET /nutrition-adherence/daily)
   ↓
8. Dashboard exibe valores atualizados
```

## 🔍 Verificação de Funcionamento

Para verificar se está funcionando:

1. **Registre um consumo** na página `/nutrition/log`
2. **Verifique o console do navegador:**
   - Deve aparecer: `[Nutrition Dashboard] Aderência recebida: {...}`
3. **Verifique os valores:**
   - Calorias consumidas devem aumentar
   - Proteínas consumidas devem aumentar
   - Carboidratos consumidos devem aumentar
   - Aderência geral deve aumentar

## 🐛 Troubleshooting

Se os dados não atualizarem:

1. **Verifique se o evento está sendo disparado:**
   - Abra o console do navegador
   - Registre um consumo
   - Deve aparecer o evento sendo disparado

2. **Verifique se a aderência está sendo calculada:**
   - Verifique os logs do backend
   - Deve aparecer: `updateAdherence` sendo chamado

3. **Verifique se os dados estão no banco:**
   - Verifique a tabela `FoodConsumption`
   - Verifique a tabela `NutritionAdherence`

4. **Force atualização manual:**
   - Clique no botão "Atualizar"
   - Ou recarregue a página (F5)



