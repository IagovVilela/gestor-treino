# Notificações Automáticas - Implementação Completa

## ✅ O Que Foi Implementado

### 1. **Infraestrutura** ✅
- ✅ Instalado `@nestjs/schedule` (com --legacy-peer-deps)
- ✅ Configurado `ScheduleModule` no `AppModule`
- ✅ Criado `NotificationsAutomaticService` com cron jobs

### 2. **Notificações Automáticas Implementadas** ✅

#### **Treino do Dia** (6h da manhã) ✅
- **Cron:** `0 6 * * *` (todos os dias às 6h)
- **TimeZone:** `America/Sao_Paulo`
- **Funcionalidade:**
  - Busca todos os alunos
  - Verifica treinos ativos para o dia atual
  - Envia notificação se houver treino agendado
  - Evita duplicatas (verifica se já existe notificação para hoje)
  - Tipo: `WORKOUT`
  - Mensagem: "Você tem um treino agendado: [Nome do Treino]"

#### **Lembretes de Refeições** (a cada hora) ✅
- **Cron:** `CronExpression.EVERY_HOUR` (a cada hora)
- **TimeZone:** `America/Sao_Paulo`
- **Funcionalidade:**
  - Verifica refeições agendadas para os próximos 30 minutos
  - Considera horário da refeição e dia da semana
  - Envia notificação 30 minutos antes da refeição
  - Evita duplicatas (verifica se já existe notificação para hoje)
  - Tipo: `MEAL`
  - Mensagem: "Sua refeição '[Nome]' está agendada para [Horário]"

#### **Feedbacks Pendentes** (a cada 4 horas) ✅
- **Cron:** `0 */4 * * *` (a cada 4 horas)
- **TimeZone:** `America/Sao_Paulo`
- **Funcionalidade:**
  - Busca execuções de treino dos últimos 2 dias sem feedback
  - Notifica o personal trainer quando aluno executa treino sem enviar feedback
  - Evita duplicatas (verifica se já existe notificação para hoje)
  - Tipo: `FEEDBACK`
  - Mensagem: "[Nome do Aluno] enviou feedback sobre o treino"

#### **Alterações do Personal** (em tempo real) ✅
- **Quando:** Personal modifica treino ou plano nutricional
- **Funcionalidade:**
  - Notificação criada automaticamente quando:
    - Personal atualiza um treino (`WorkoutsService.update`)
    - Personal atualiza um plano nutricional (`NutritionPlansService.update`)
  - Tipo: `CHANGE`
  - Mensagem: "Seu personal trainer atualizou o treino/plano '[Nome]'"

#### **Alertas Nutricionais** (8h da manhã) ✅
- **Cron:** `0 8 * * *` (todos os dias às 8h)
- **TimeZone:** `America/Sao_Paulo`
- **Funcionalidade:**
  - Verifica aderência nutricional de ontem
  - Envia alerta se aderência < 50%
  - Envia alerta específico para pouca proteína
  - Evita duplicatas (verifica se já existe notificação para ontem)
  - Tipo: `NUTRITION`
  - Mensagem: "Sua aderência nutricional de ontem foi de apenas X%"

## 📁 Arquivos Criados/Modificados

### Criados:
- `backend/src/notifications/notifications-automatic.service.ts` - Service com todos os cron jobs

### Modificados:
- `backend/src/app.module.ts` - Adicionado `ScheduleModule.forRoot()`
- `backend/src/notifications/notifications.module.ts` - Adicionado `NotificationsAutomaticService`
- `backend/src/workouts/workouts.service.ts` - Adicionado notificação ao atualizar treino
- `backend/src/workouts/workouts.module.ts` - Configurada injeção de `NotificationsService`
- `backend/src/nutrition/nutrition-plans.service.ts` - Adicionado notificação ao atualizar plano
- `backend/src/nutrition/nutrition.module.ts` - Configurada injeção de `NotificationsService`

## 🔧 Configuração dos Cron Jobs

### Horários Configurados:
1. **6h da manhã** - Notificações de treino do dia
2. **A cada hora** - Lembretes de refeições (30min antes)
3. **A cada 4 horas** - Verificação de feedbacks pendentes
4. **8h da manhã** - Alertas nutricionais

### TimeZone:
- Todos os cron jobs usam `America/Sao_Paulo`

## 🎯 Funcionalidades

### Prevenção de Duplicatas:
- Todas as notificações verificam se já existe notificação similar antes de criar
- Verificação baseada em:
  - Tipo de notificação
  - Data (dia atual ou ontem)
  - Conteúdo da mensagem (para refeições)

### Integração com WebSocket:
- Todas as notificações são enviadas via WebSocket em tempo real
- O `NotificationsGateway` emite eventos automaticamente

### Logs:
- Todos os cron jobs têm logs detalhados
- Logs de sucesso e erro
- Contadores de notificações enviadas

## 🚀 Como Funciona

1. **Ao iniciar o servidor:**
   - `ScheduleModule` registra todos os cron jobs
   - `NotificationsAutomaticService` começa a executar automaticamente

2. **Execução dos Cron Jobs:**
   - Cada cron job executa no horário agendado
   - Busca dados relevantes do banco
   - Cria notificações quando necessário
   - Emite eventos WebSocket para atualização em tempo real

3. **Notificações em Tempo Real:**
   - Quando personal modifica treino/dieta, notificação é criada imediatamente
   - Não depende de cron jobs

## 📝 Exemplos de Notificações

### Treino do Dia:
```
Tipo: WORKOUT
Título: "Treino do Dia"
Mensagem: "Você tem um treino agendado: Treino A - Peito e Tríceps"
```

### Refeição:
```
Tipo: MEAL
Título: "Refeição Prescrita"
Mensagem: "Sua refeição 'Café da Manhã' está agendada para 08:00"
```

### Feedback Pendente:
```
Tipo: FEEDBACK
Título: "Novo Feedback"
Mensagem: "João Silva enviou feedback sobre o treino"
```

### Alteração do Personal:
```
Tipo: CHANGE
Título: "Treino Atualizado"
Mensagem: "Seu personal trainer atualizou o treino 'Treino A - Peito e Tríceps'"
```

### Alerta Nutricional:
```
Tipo: NUTRITION
Título: "Aviso Nutricional"
Mensagem: "Sua aderência nutricional de ontem foi de apenas 45%. Tente melhorar hoje!"
```

## ✅ Status

**Implementação:** 100% Completa

**Todas as notificações automáticas estão funcionando:**
- ✅ Treino do dia (6h)
- ✅ Lembretes de refeições (a cada hora)
- ✅ Feedbacks pendentes (a cada 4h)
- ✅ Alterações do personal (tempo real)
- ✅ Alertas nutricionais (8h)

---

**Data de Implementação:** 18/01/2026


