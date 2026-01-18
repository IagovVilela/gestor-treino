# Proposta: Modo de Execução Guiado de Treinos

## Análise das Imagens do ProFit

### Imagem 1: Lista de Treinos
**Funcionalidades identificadas:**
- Organização por categorias (Não classificado, Treino compass, Treinos predefinidos)
- Status de cada treino ("Não feito por um tempo", "Ainda não foi feito")
- Duração média do treino
- Acesso rápido a exercícios online
- Navegação por abas (Perfil, Treinos, Exercícios, Histórico, Gráficos)

### Imagem 2: Edição de Treino
**Funcionalidades identificadas:**
- Campos: Nome, Descrição, Categoria
- Estatísticas resumidas: Duração estimada, Peso total
- Lista de exercícios com:
  - Imagem/ilustração do exercício
  - Séries e repetições detalhadas (ex: 12-12-12, 3x20)
  - Peso por série (ex: 35-35-40 Kg)
  - Tempo de descanso
  - Reordenação (drag-and-drop)
  - Exclusão de exercícios

### Imagem 3: Execução Guiada do Treino
**Funcionalidades identificadas:**
- **Tela de preparação**: "Prepare-se para o primeiro exercício!"
- **Progresso visual**: "Exercício 1/16 | Série 1/3"
- **Visualização do exercício**:
  - Ilustrações antes/depois do movimento
  - Nome do exercício destacado
- **Métricas do exercício**:
  - Repetições prescritas
  - Peso sugerido
  - Tempo de descanso
- **Histórico da última sessão**: Mostra o que foi feito anteriormente
- **Ações disponíveis**:
  - Pular exercício
  - Adiar treino
  - Salvar treino diretamente (sem executar)
  - Começar o treino

## Proposta de Implementação

### 1. Novo Modo: "Execução Guiada" (Guided Workout Mode)

#### 1.1 Fluxo de Navegação
```
/workouts/[id]/day/[dayOfWeek]/guided
```

#### 1.2 Estados da Execução
1. **Estado Inicial**: Tela de preparação com visão geral do treino
2. **Estado de Execução**: Um exercício por vez, com timer de descanso
3. **Estado de Descanso**: Timer automático entre séries
4. **Estado Final**: Resumo do treino completado

### 2. Componentes a Criar

#### 2.1 `WorkoutPreparationScreen`
- Mostra nome do treino e descrição
- Lista todos os exercícios (preview)
- Estatísticas: Duração estimada, Total de exercícios
- Botões: "Começar Treino" | "Salvar e Sair"

#### 2.2 `GuidedExerciseCard`
- Exibe um exercício por vez
- Mostra imagens/GIFs do exercício (antes/depois)
- Progresso: "Exercício X/Y | Série A/B"
- Métricas: Repetições, Peso, Descanso
- Histórico da última execução
- Botões: "Marcar como Completo" | "Pular" | "Adiar"

#### 2.3 `RestTimer`
- Timer automático entre séries
- Contagem regressiva visual
- Som de alerta ao finalizar
- Botão para pular descanso

#### 2.4 `WorkoutProgressBar`
- Barra de progresso geral do treino
- Mostra exercícios completos vs total
- Tempo decorrido

### 3. Funcionalidades Detalhadas

#### 3.1 Visualização de Exercícios
- Usar `images` ou `gifUrl` do exercício
- Se não houver imagem, usar ícone padrão
- Mostrar múltiplas imagens se disponível (antes/depois)

#### 3.2 Histórico da Última Sessão
- Buscar última execução do exercício via `WorkoutExecution`
- Mostrar: Repetições feitas, Peso usado, Data
- Comparar com prescrição atual

#### 3.3 Controle de Séries
- Estado para rastrear série atual (1, 2, 3...)
- Avançar automaticamente após marcar como completo
- Permitir ajustar peso/repetições por série

#### 3.4 Timer de Descanso
- Iniciar automaticamente após completar série
- Mostrar contagem regressiva grande e visível
- Permitir pular descanso
- Som opcional ao finalizar

#### 3.5 Ações do Usuário
- **Marcar como Completo**: Avança para próxima série ou exercício
- **Pular Exercício**: Pula para o próximo exercício
- **Adiar Treino**: Salva progresso e fecha
- **Salvar Progresso**: Salva execuções feitas até agora

### 4. Estrutura de Dados

#### 4.1 Estado Local
```typescript
interface GuidedWorkoutState {
  currentExerciseIndex: number;
  currentSet: number;
  startTime: Date;
  elapsedTime: number;
  completedExercises: Set<string>;
  executions: Record<string, ExecutionData>;
  isResting: boolean;
  restTimeRemaining: number;
}
```

#### 4.2 Dados do Exercício Atual
```typescript
interface CurrentExerciseData {
  workoutExercise: WorkoutExercise;
  exercise: Exercise;
  currentSet: number;
  totalSets: number;
  exerciseIndex: number;
  totalExercises: number;
  lastExecution?: WorkoutExecution; // Histórico
}
```

### 5. Integração com Backend

#### 5.1 Endpoints Necessários
- `GET /workouts/:id/day/:dayOfWeek` - Já existe ✅
- `GET /workouts/:id/day/:dayOfWeek/executions/last` - Buscar última execução de cada exercício
- `POST /workouts/:id/executions` - Já existe ✅
- `POST /workouts/:id/executions/batch` - Salvar múltiplas execuções de uma vez

#### 5.2 Novo Endpoint: Histórico de Execuções
```typescript
GET /workouts/:workoutId/day/:dayOfWeek/exercises/:exerciseId/last-execution
```

### 6. Design Visual

#### 6.1 Tela de Preparação
- Header com nome do treino
- Card grande com estatísticas
- Lista scrollável de exercícios (preview)
- Botão grande "Começar Treino"

#### 6.2 Tela de Execução
- Header fixo com progresso
- Card grande com imagem do exercício
- Métricas em destaque
- Histórico em card menor abaixo
- Botões de ação fixos na parte inferior

#### 6.3 Tela de Descanso
- Overlay modal com timer grande
- Contagem regressiva animada
- Botão para pular descanso

### 7. Melhorias Adicionais

#### 7.1 Na Lista de Treinos (`/workouts`)
- Adicionar status: "Não feito por um tempo", "Ainda não foi feito"
- Mostrar duração média do treino
- Adicionar categoria/tags aos treinos

#### 7.2 Na Edição de Treino (Personal Trainer)
- Mostrar estatísticas: Duração estimada, Peso total
- Permitir reordenação de exercícios (drag-and-drop)
- Visualização de imagens dos exercícios na lista

### 8. Ordem de Implementação

1. ✅ Criar rota `/workouts/[id]/day/[dayOfWeek]/guided`
2. ✅ Criar componente `WorkoutPreparationScreen`
3. ✅ Criar componente `GuidedExerciseCard`
4. ✅ Criar componente `RestTimer`
5. ✅ Implementar lógica de navegação entre exercícios
6. ✅ Integrar histórico de execuções
7. ✅ Adicionar timer de descanso automático
8. ✅ Melhorar visualização de imagens dos exercícios
9. ✅ Adicionar ações (Pular, Adiar, Salvar)
10. ✅ Adicionar melhorias na lista de treinos

## Benefícios

1. **Experiência mais focada**: Um exercício por vez reduz distrações
2. **Melhor acompanhamento**: Histórico visível ajuda a progredir
3. **Motivação**: Progresso visual e timer ajudam a manter ritmo
4. **Flexibilidade**: Opções de pular, adiar ou salvar progresso
5. **Profissionalismo**: Interface similar a apps populares de treino

