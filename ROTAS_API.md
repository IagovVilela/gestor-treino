# Rotas da API - Sistema de Gestão de Treinos

## 🔐 Autenticação (`/auth`)

| Método | Rota | Descrição | Acesso |
|--------|------|-----------|--------|
| `POST` | `/auth/register` | Registrar novo usuário (apenas setup inicial) | Público |
| `POST` | `/auth/login` | Login de usuário | Público |
| `POST` | `/auth/refresh` | Renovar access token | Público |
| `POST` | `/auth/logout` | Logout de usuário | Autenticado |

---

## 👥 Usuários (`/users`)

| Método | Rota | Descrição | Acesso |
|--------|------|-----------|--------|
| `GET` | `/users/profile` | Obter perfil do usuário logado | Autenticado |
| `PUT` | `/users/profile` | Atualizar perfil do usuário logado | Autenticado |
| `GET` | `/users` | Listar usuários | ADMIN |
| `GET` | `/users/:id` | Obter usuário por ID | ADMIN |
| `POST` | `/users` | Criar usuário | ADMIN |
| `PUT` | `/users/:id` | Atualizar usuário | ADMIN |
| `DELETE` | `/users/:id` | Deletar usuário | ADMIN |
| `POST` | `/users/students` | Criar aluno (PERSONAL) | PERSONAL |

---

## 🎓 Alunos (`/students`)

| Método | Rota | Descrição | Acesso |
|--------|------|-----------|--------|
| `GET` | `/students/profile` | Obter perfil do aluno logado | ALUNO |
| `GET` | `/students` | Listar alunos | PERSONAL, ADMIN |
| `GET` | `/students/:id/profile` | Obter perfil de um aluno | PERSONAL, ADMIN |
| `PUT` | `/students/:id/profile` | Atualizar perfil do aluno | PERSONAL, ADMIN |
| `GET` | `/students/:id/injuries` | Listar lesões do aluno | PERSONAL, ADMIN |
| `POST` | `/students/:id/injuries` | Criar lesão | PERSONAL, ADMIN |
| `PUT` | `/students/:id/injuries/:injuryId` | Atualizar lesão | PERSONAL, ADMIN |
| `DELETE` | `/students/:id/injuries/:injuryId` | Deletar lesão | PERSONAL, ADMIN |
| `PUT` | `/students/:id/objective` | Atualizar objetivo | PERSONAL, ADMIN |
| `PUT` | `/students/:id/dietary-restrictions` | Atualizar restrições alimentares | PERSONAL, ADMIN |
| `PUT` | `/students/:id/preferences` | Atualizar preferências alimentares | PERSONAL, ADMIN |

---

## 💪 Exercícios (`/exercises`)

| Método | Rota | Descrição | Acesso |
|--------|------|-----------|--------|
| `GET` | `/exercises` | Listar exercícios (com filtros) | Público |
| `GET` | `/exercises/:id` | Obter exercício por ID | Público |
| `GET` | `/exercises/:id/similar` | Obter exercícios similares | Público |
| `GET` | `/exercises/:id/substitutions` | Obter substituições | Público |
| `GET` | `/exercises/:id/contraindications` | Verificar contraindicações | Autenticado |
| `GET` | `/exercises/for-student/:studentId` | Exercícios seguros para aluno | Autenticado |
| `POST` | `/exercises` | Criar exercício | ADMIN, PERSONAL |
| `PUT` | `/exercises/:id` | Atualizar exercício | ADMIN, PERSONAL |
| `DELETE` | `/exercises/:id` | Deletar exercício | ADMIN |

**Filtros disponíveis:**
- `?search=nome` - Buscar por nome ou descrição
- `?equipment=barra` - Filtrar por equipamento
- `?level=iniciante` - Filtrar por nível
- `?muscleGroup=peito` - Filtrar por grupo muscular
- `?page=1&limit=10` - Paginação

---

## 🏋️ Treinos (`/workouts`)

| Método | Rota | Descrição | Acesso |
|--------|------|-----------|--------|
| `GET` | `/workouts` | Listar treinos | Autenticado |
| `GET` | `/workouts/:id` | Obter treino por ID | Autenticado |
| `GET` | `/workouts/:id/day/:dayOfWeek` | Obter treino de um dia específico | Autenticado |
| `POST` | `/workouts` | Criar treino | PERSONAL, ADMIN |
| `PUT` | `/workouts/:id` | Atualizar treino | PERSONAL, ADMIN |
| `DELETE` | `/workouts/:id` | Deletar treino | PERSONAL, ADMIN |
| `POST` | `/workouts/executions` | Registrar execução de exercício | ALUNO |
| `GET` | `/workouts/:id/history` | Obter histórico de execuções | ALUNO |

**Filtros disponíveis:**
- `?studentId=uuid` - Filtrar por aluno
- `?isActive=true` - Filtrar por status

---

## 🍎 Alimentos (`/foods`)

| Método | Rota | Descrição | Acesso |
|--------|------|-----------|--------|
| `GET` | `/foods` | Listar alimentos | Público |
| `GET` | `/foods/search?q=arroz` | Buscar alimentos | Público |
| `GET` | `/foods/:id` | Obter alimento por ID | Público |
| `POST` | `/foods` | Criar alimento | ADMIN, PERSONAL |
| `PUT` | `/foods/:id` | Atualizar alimento | ADMIN, PERSONAL |
| `DELETE` | `/foods/:id` | Deletar alimento | ADMIN |
| `POST` | `/foods/calculate` | Calcular macros (motor nutricional) | Público |
| `POST` | `/foods/simulate` | Simular consumo de múltiplos alimentos | Público |

**Filtros disponíveis:**
- `?search=nome` - Buscar por nome
- `?page=1&limit=10` - Paginação

---

## 📋 Planos Nutricionais (`/nutrition-plans`)

| Método | Rota | Descrição | Acesso |
|--------|------|-----------|--------|
| `GET` | `/nutrition-plans` | Listar planos nutricionais | Autenticado |
| `GET` | `/nutrition-plans/:id` | Obter plano por ID | Autenticado |
| `GET` | `/nutrition-plans/active/:studentId` | Obter plano ativo de um aluno | Autenticado |
| `GET` | `/nutrition-plans/day` | Obter plano do dia atual | Autenticado |
| `POST` | `/nutrition-plans` | Criar plano nutricional | PERSONAL, ADMIN |
| `PUT` | `/nutrition-plans/:id` | Atualizar plano | PERSONAL, ADMIN |
| `DELETE` | `/nutrition-plans/:id` | Deletar plano | PERSONAL, ADMIN |

**Filtros disponíveis:**
- `?studentId=uuid` - Filtrar por aluno
- `?isActive=true` - Filtrar por status
- `?date=2024-01-15` - Data específica (para `/day`)

---

## 🍽️ Consumo de Alimentos (`/food-consumption`)

| Método | Rota | Descrição | Acesso |
|--------|------|-----------|--------|
| `POST` | `/food-consumption` | Registrar consumo de alimento | ALUNO |
| `GET` | `/food-consumption/daily` | Obter consumo diário | ALUNO |
| `GET` | `/food-consumption/weekly` | Obter consumo semanal | ALUNO |

**Query params:**
- `?date=2024-01-15` - Data específica (para `/daily`)
- `?startDate=2024-01-15` - Data de início (para `/weekly`)

---

## 📊 Aderência Nutricional (`/nutrition-adherence`)

| Método | Rota | Descrição | Acesso |
|--------|------|-----------|--------|
| `GET` | `/nutrition-adherence/daily/:studentId` | Obter aderência diária | Autenticado |
| `GET` | `/nutrition-adherence/weekly/:studentId` | Obter aderência semanal | Autenticado |
| `GET` | `/nutrition-adherence/analysis/:studentId` | Obter análise completa | PERSONAL, ADMIN |

**Query params:**
- `?date=2024-01-15` - Data específica (para `/daily`)
- `?startDate=2024-01-15` - Data de início (para `/weekly`)

---

## 📝 Notas Importantes

### Autenticação
- Todas as rotas (exceto as marcadas como "Público") requerem autenticação via JWT
- O token deve ser enviado no header: `Authorization: Bearer <token>`
- O sistema faz refresh automático do token quando expira

### Validação de Acesso
- **ALUNO**: Só acessa seus próprios dados
- **PERSONAL**: Acessa dados de seus alunos vinculados
- **ADMIN**: Acesso total ao sistema

### Estrutura de Resposta
Todas as respostas seguem o padrão:
```json
{
  "statusCode": 200,
  "data": { ... },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

### Erros
Erros seguem o padrão:
```json
{
  "statusCode": 400,
  "message": "Mensagem de erro",
  "error": "Error type",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

---

## 🎯 Resumo por Módulo

- **Autenticação**: 4 rotas
- **Usuários**: 7 rotas
- **Alunos**: 10 rotas
- **Exercícios**: 9 rotas
- **Treinos**: 7 rotas
- **Alimentos**: 7 rotas
- **Planos Nutricionais**: 7 rotas
- **Consumo de Alimentos**: 3 rotas
- **Aderência Nutricional**: 3 rotas

**Total: 57 rotas implementadas**







