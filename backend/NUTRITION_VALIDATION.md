# Sistema de Validação de Dados Nutricionais

## Problema Identificado

A API USDA FoodData Central retorna dados de diferentes fontes:
- **Foundation Foods**: Dados analíticos confiáveis de alimentos genéricos
- **SR Legacy**: Dados históricos padronizados
- **Branded Foods**: Dados de produtos comerciais (podem ter erros)
- **Restaurant Foods**: Dados de restaurantes (preparações específicas, podem ter valores incorretos)

Alguns alimentos, especialmente os de restaurantes, podem ter valores nutricionais incorretos (ex: arroz com gordura muito alta).

## Solução Implementada

### 1. Serviço de Validação (`NutritionValidatorService`)

Criado um serviço que valida valores nutricionais baseado em:

#### Validações Gerais
- Verifica se calorias são positivas
- Compara calorias reportadas vs calculadas (carbs×4 + proteins×4 + fats×9)
- Identifica alimentos com gordura suspeitamente alta (>40% das calorias)

#### Validações Específicas por Tipo de Alimento

**Arroz:**
- Gordura: máximo 3g/100g (arroz puro tem ~0.3g, preparado até 2g)
- Carboidratos: 20-35g/100g (esperado 25-30g)
- Calorias: máximo 200kcal/100g (esperado 120-160kcal)

**Frutas:**
- Gordura: máximo 1g/100g

**Carnes:**
- Proteína: mínimo 20g/100g para peito de frango

### 2. Score de Confiabilidade

Cada alimento recebe um score de 0 a 1 baseado em:

- **+0.3**: Foundation Foods (mais confiável)
- **+0.2**: SR Legacy
- **+0.1**: Branded Foods
- **+0.1**: Alimentos sem marca (genéricos)
- **+0.1**: Valores nutricionais válidos
- **-0.2**: Valores nutricionais suspeitos

### 3. Filtragem e Ordenação

O sistema agora:
1. Busca mais resultados (3x o limite solicitado)
2. Valida cada alimento
3. Rejeita alimentos com valores incorretos
4. Ordena por score de confiabilidade
5. Retorna apenas os melhores resultados

## Como Funciona

### No `searchFoods`:
```typescript
// 1. Busca alimentos da API
// 2. Para cada alimento:
//    - Extrai valores nutricionais
//    - Valida valores
//    - Rejeita se inválido
//    - Calcula score de confiabilidade
// 3. Filtra nulls
// 4. Ordena por score (maior primeiro)
// 5. Retorna top N resultados
```

### No `getFoodById`:
```typescript
// 1. Busca alimento específico
// 2. Valida valores nutricionais
// 3. Retorna null se inválido
```

## Logs

O sistema registra warnings quando rejeita alimentos:
```
[ExternalFoodsService] Alimento "ARROZ CASERO, ARROZ" rejeitado: Gordura muito alta para arroz (4.4g/100g). Arroz preparado normalmente tem 0.3-2g/100g
```

## Resultado

- ✅ Alimentos com valores incorretos são automaticamente rejeitados
- ✅ Alimentos genéricos (Foundation Foods) são priorizados
- ✅ Alimentos de restaurantes com dados suspeitos são filtrados
- ✅ Usuário recebe apenas resultados confiáveis

## Melhorias Futuras

1. **Base de dados local de referência**: Adicionar valores nutricionais de referência (TACO, IBGE) para comparação
2. **Aprendizado de máquina**: Treinar modelo para identificar padrões de erros
3. **Feedback do usuário**: Permitir que usuários reportem valores incorretos
4. **Cache de validações**: Armazenar validações para evitar reprocessamento



