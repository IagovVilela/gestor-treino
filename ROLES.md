# 👥 Hierarquias de Usuários do Sistema

O sistema possui **3 níveis de hierarquia** de usuários, cada um com permissões e funcionalidades específicas.

## 📊 Estrutura de Roles

```typescript
enum Role {
  ADMIN      // Nível mais alto - Acesso total
  PERSONAL   // Nível médio - Gestão de alunos
  ALUNO      // Nível básico - Acesso próprio (padrão)
}
```

---

## 🔴 ADMIN (Administrador)

**Nível:** Máximo  
**Descrição:** Dono/administrador do sistema com acesso total.

### Permissões:
- ✅ **Gestão completa de usuários**
  - Criar, editar e deletar qualquer usuário
  - Alterar roles de outros usuários
  - Gerenciar perfis de Personal Trainers e Alunos

- ✅ **Gestão de conteúdo**
  - Biblioteca completa de exercícios
  - Criar, editar e deletar exercícios
  - Gerenciar categorias e filtros

- ✅ **Acesso a todos os dados**
  - Ver todos os treinos do sistema
  - Ver todas as dietas
  - Ver todas as evoluções físicas
  - Acessar relatórios gerais

- ✅ **Configurações do sistema**
  - Configurações gerais
  - Gerenciar notificações do sistema
  - Acessar logs e auditoria

### Dashboard:
- `/dashboard/admin` - Painel administrativo completo

### Relacionamentos:
- Não possui relacionamento direto com PersonalTrainer ou Student
- Acesso a todos os dados do sistema

---

## 🟡 PERSONAL (Personal Trainer)

**Nível:** Médio  
**Descrição:** Profissional que gerencia alunos e cria treinos/dietas.

### Permissões:
- ✅ **Gestão de seus alunos**
  - Ver lista de alunos vinculados
  - Criar e editar treinos para alunos
  - Criar e editar planos nutricionais
  - Ver evolução física dos alunos
  - Receber feedback dos treinos

- ✅ **Biblioteca de exercícios**
  - Visualizar todos os exercícios
  - Sugerir novos exercícios (pendente aprovação do ADMIN)
  - Usar filtros inteligentes (grupo muscular, equipamento, nível)

- ✅ **Comunicação**
  - Enviar mensagens para alunos
  - Comentar em treinos e dietas
  - Receber notificações de feedback

- ✅ **Análise e relatórios**
  - Ver aderência à dieta dos alunos
  - Analisar progresso físico
  - Gerar relatórios de treino

### Limitações:
- ❌ Não pode criar/editar outros Personal Trainers
- ❌ Não pode alterar roles de usuários
- ❌ Não pode acessar dados de alunos de outros personais
- ❌ Não pode deletar usuários

### Dashboard:
- `/dashboard/personal` - Painel do personal trainer

### Relacionamentos:
- Possui relacionamento `PersonalTrainer` vinculado ao `User`
- Pode ter múltiplos `Student` vinculados
- Cria `Workout` e `NutritionPlan` para seus alunos

---

## 🟢 ALUNO (Cliente/Aluno)

**Nível:** Básico  
**Descrição:** Cliente que recebe treinos e dietas do personal trainer.

### Permissões:
- ✅ **Visualizar seus dados**
  - Ver treinos atribuídos
  - Ver plano nutricional prescrito
  - Ver sua evolução física
  - Ver histórico de treinos executados

- ✅ **Executar treinos**
  - Marcar treinos como executados
  - Registrar carga, séries e repetições
  - Enviar feedback pós-treino
  - Ver histórico de execuções

- ✅ **Sistema nutricional dinâmico**
  - Visualizar dieta prescrita
  - Marcar refeições como consumidas
  - Ajustar quantidades (com registro)
  - Simular alimentos (modo livre)
  - Ver aderência diária/semanal
  - Ver alertas de déficit/excesso

- ✅ **Evolução física**
  - Registrar peso
  - Registrar medidas corporais
  - Adicionar fotos de evolução (com privacidade)
  - Ver gráficos de progresso

- ✅ **Comunicação**
  - Enviar mensagens para personal trainer
  - Comentar em treinos e dietas
  - Receber notificações

### Limitações:
- ❌ Não pode criar/editar treinos
- ❌ Não pode criar/editar dietas
- ❌ Não pode ver dados de outros alunos
- ❌ Não pode acessar biblioteca completa de exercícios
- ❌ Não pode alterar configurações

### Dashboard:
- `/dashboard` - Painel do aluno

### Relacionamentos:
- Possui relacionamento `Student` vinculado ao `User`
- Pode estar vinculado a um `PersonalTrainer`
- Executa `WorkoutExecution`
- Registra `FoodConsumption`
- Registra `PhysicalEvolution`

---

## 🔐 Criação de Usuários

**IMPORTANTE:** O registro público está desabilitado. Apenas:
- **ADMIN** pode criar todos os tipos de usuários (ADMIN, PERSONAL, ALUNO) através de `/dashboard/admin/users/create`
- **PERSONAL** pode criar apenas ALUNO (seus alunos) através de `/dashboard/personal/students/create`
- O endpoint `/auth/register` está disponível apenas para criar o primeiro ADMIN do sistema (quando não há usuários)

### Endpoints Backend:
- `POST /users` - Criar usuário (apenas ADMIN)
- `POST /students` - Criar aluno (PERSONAL ou ADMIN)

---

## 🔐 Sistema de Autorização

### Guards Implementados:
- **JwtAuthGuard**: Verifica se o usuário está autenticado
- **RolesGuard**: Verifica se o usuário tem o role necessário

### Uso no Backend:
```typescript
// Exemplo: Rota apenas para ADMIN
@Roles('ADMIN')
@UseGuards(JwtAuthGuard, RolesGuard)
@Get('admin-only')
async adminOnly() {
  // ...
}

// Exemplo: Rota para ADMIN ou PERSONAL
@Roles('ADMIN', 'PERSONAL')
@UseGuards(JwtAuthGuard, RolesGuard)
@Get('trainers')
async trainers() {
  // ...
}
```

### Redirecionamento no Frontend:
```typescript
// Após login, redireciona baseado no role
if (user.role === 'ADMIN') {
  router.push('/dashboard/admin');
} else if (user.role === 'PERSONAL') {
  router.push('/dashboard/personal');
} else {
  router.push('/dashboard'); // ALUNO
}
```

---

## 📋 Resumo Comparativo

| Funcionalidade | ADMIN | PERSONAL | ALUNO |
|----------------|-------|----------|-------|
| Criar usuários | ✅ | ❌ | ❌ |
| Gerenciar exercícios | ✅ | ⚠️ (sugerir) | ❌ |
| Criar treinos | ✅ | ✅ (seus alunos) | ❌ |
| Executar treinos | ✅ | ✅ | ✅ |
| Criar dietas | ✅ | ✅ (seus alunos) | ❌ |
| Ver evolução física | ✅ (todos) | ✅ (seus alunos) | ✅ (própria) |
| Ver relatórios | ✅ (todos) | ✅ (seus alunos) | ✅ (próprio) |
| Configurações sistema | ✅ | ❌ | ❌ |

---

## 🎯 Hierarquia Visual

```
┌─────────────────────────────────────┐
│           ADMIN                     │
│    (Acesso Total ao Sistema)         │
└─────────────────────────────────────┘
              │
              │ Gerencia
              ▼
┌─────────────────────────────────────┐
│         PERSONAL                     │
│   (Gerencia seus Alunos)             │
└─────────────────────────────────────┘
              │
              │ Atende
              ▼
┌─────────────────────────────────────┐
│           ALUNO                      │
│    (Acesso aos Próprios Dados)       │
└─────────────────────────────────────┘
```

---

## 📝 Notas Importantes

1. **Role padrão**: Ao criar um usuário sem especificar role, o padrão é `ALUNO`
2. **Relacionamentos**: 
   - Um `User` pode ter `PersonalTrainer` OU `Student`, não ambos
   - Um `Student` pode estar vinculado a um `PersonalTrainer`
3. **Segurança**: Todas as rotas protegidas verificam autenticação e autorização
4. **Escalabilidade**: O sistema permite adicionar novos roles no futuro se necessário

---

## 🔧 Como Criar Usuários com Diferentes Roles

### Via Script (Setup Inicial):
```powershell
cd backend
node scripts/setup-admin-auto.js
# Cria um ADMIN com email: admin@gestor.com e senha: admin123
```

### Via Frontend (Recomendado):
1. **ADMIN criando usuário:**
   - Acesse `/dashboard/admin/users`
   - Clique em "Criar Usuário"
   - Preencha o formulário e escolha o tipo (ADMIN, PERSONAL ou ALUNO)

2. **PERSONAL criando aluno:**
   - Acesse `/dashboard/personal`
   - Clique em "Criar Aluno"
   - Preencha o formulário (nome, email, senha)
   - O aluno será automaticamente vinculado ao personal trainer

### Via API (Apenas ADMIN):
```http
POST /users
Authorization: Bearer <token>
{
  "name": "Nome",
  "email": "email@example.com",
  "password": "senha123",
  "role": "ADMIN" | "PERSONAL" | "ALUNO"
}
```

### Via API (PERSONAL criando aluno):
```http
POST /students
Authorization: Bearer <token>
{
  "name": "Nome do Aluno",
  "email": "aluno@example.com",
  "password": "senha123"
}
```

---

**Última atualização:** Janeiro 2026

