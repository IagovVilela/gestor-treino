# Arquitetura do Sistema - Gestão de Treinos

## 📐 Visão Geral

Sistema web full-stack para gestão de treinos, dietas e evolução física, desenvolvido com arquitetura em camadas, separação de responsabilidades e comunicação em tempo real.

## 🏗️ Arquitetura Geral

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend                              │
│  Next.js 16+ (App Router) + React + TypeScript              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Pages      │  │  Components  │  │    Stores    │      │
│  │  (App Router)│  │  (shadcn/ui)│  │  (Zustand)   │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│         │                  │                  │            │
│         └───────────────────┴──────────────────┘            │
│                            │                                 │
│                    ┌───────▼────────┐                        │
│                    │  Axios Client   │                        │
│                    │  + Interceptors │                        │
│                    └───────┬────────┘                        │
└────────────────────────────┼─────────────────────────────────┘
                             │ HTTP/REST
                             │ WebSocket
┌────────────────────────────▼─────────────────────────────────┐
│                        Backend                                │
│  NestJS 10+ + TypeScript + Prisma ORM                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐        │
│  │ Controllers │──▶│  Services    │──▶│ Repositories│        │
│  │  (HTTP)     │  │  (Business)  │  │  (Database) │        │
│  └──────────────┘  └──────────────┘  └──────────────┘        │
│         │                  │                  │              │
│         └───────────────────┴──────────────────┘              │
│                            │                                 │
│                    ┌───────▼────────┐                        │
│                    │  Prisma ORM    │                        │
│                    └───────┬────────┘                        │
└────────────────────────────┼─────────────────────────────────┘
                             │
┌────────────────────────────▼─────────────────────────────────┐
│                    MySQL Database                            │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐     │
│  │  Users   │  │ Exercises│  │ Workouts │  │ Nutrition│     │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘     │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐     │
│  │ Evolution│  │ Messages │  │ Comments │  │Notifications│  │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘     │
└──────────────────────────────────────────────────────────────┘
```

## 🔄 Fluxo de Dados

### Requisição HTTP Típica

```
1. Frontend (Axios)
   ↓
2. Axios Interceptor (injeta JWT token)
   ↓
3. Backend Controller
   ↓
4. Guard (JwtAuthGuard + RolesGuard)
   ↓
5. Service (lógica de negócio)
   ↓
6. Repository (acesso ao banco)
   ↓
7. Prisma ORM
   ↓
8. MySQL Database
   ↓
9. Resposta (DTO transformado)
   ↓
10. Frontend (atualiza UI)
```

### Comunicação WebSocket

```
1. Frontend (Socket.io Client)
   ↓
2. WebSocket Gateway (autenticação JWT)
   ↓
3. Service (lógica de negócio)
   ↓
4. Emit evento para clientes conectados
   ↓
5. Frontend (atualiza UI em tempo real)
```

## 🏛️ Arquitetura em Camadas (Backend)

### 1. Controllers (Camada de Apresentação)

**Responsabilidade:**
- Receber requisições HTTP
- Validar entrada (DTOs)
- Chamar services
- Retornar respostas HTTP

**Exemplo:**
```typescript
@Controller('workouts')
@UseGuards(JwtAuthGuard, RolesGuard)
export class WorkoutsController {
  @Post()
  @Roles('PERSONAL', 'ADMIN')
  async create(@Body() dto: CreateWorkoutDto) {
    return this.workoutsService.create(dto);
  }
}
```

### 2. Services (Camada de Negócio)

**Responsabilidade:**
- Lógica de negócio
- Validações complexas
- Orquestração de operações
- Integração com repositories
- Emissão de eventos WebSocket

**Exemplo:**
```typescript
@Injectable()
export class WorkoutsService {
  async create(dto: CreateWorkoutDto) {
    // Validações de negócio
    // Chamar repository
    // Emitir notificações
    return workout;
  }
}
```

### 3. Repositories (Camada de Dados)

**Responsabilidade:**
- Acesso direto ao banco de dados
- Queries Prisma
- Abstração de persistência

**Exemplo:**
```typescript
@Injectable()
export class WorkoutsRepository {
  async create(data: any) {
    return this.prisma.workout.create({ data });
  }
}
```

### 4. DTOs (Data Transfer Objects)

**Responsabilidade:**
- Validação de dados de entrada
- Transformação de dados
- Documentação Swagger

**Exemplo:**
```typescript
export class CreateWorkoutDto {
  @IsString()
  @ApiProperty()
  name: string;
  
  @IsString()
  @IsOptional()
  @ApiPropertyOptional()
  description?: string;
}
```

## 🔐 Autenticação e Autorização

### Fluxo de Autenticação

```
1. POST /auth/login
   ↓
2. AuthService valida credenciais
   ↓
3. Gera JWT tokens (access + refresh)
   ↓
4. Retorna tokens para cliente
   ↓
5. Cliente armazena tokens
   ↓
6. Cliente envia accessToken em requisições
   ↓
7. JwtAuthGuard valida token
   ↓
8. RolesGuard verifica permissões
   ↓
9. Request processada
```

### Estrutura de Tokens

```typescript
// Access Token (15min)
{
  id: string;
  email: string;
  role: 'ADMIN' | 'PERSONAL' | 'ALUNO';
  iat: number;
  exp: number;
}

// Refresh Token (7 dias)
{
  id: string;
  tokenId: string;
  iat: number;
  exp: number;
}
```

## 📊 Banco de Dados

### Modelos Principais

```
User
├── PersonalTrainer (1:1)
├── Student (1:1)
├── Messages (1:N)
├── Comments (1:N)
└── Notifications (1:N)

Student
├── Workouts (1:N)
├── WorkoutExecutions (1:N)
├── WorkoutFeedbacks (1:N)
├── NutritionPlans (1:N)
├── FoodConsumptions (1:N)
├── PhysicalEvolutions (1:N)
└── ExerciseLoadHistories (1:N)

Workout
├── WorkoutDays (1:N)
│   └── WorkoutExercises (1:N)
│       └── Exercise (N:1)
└── WorkoutFeedbacks (1:N)

NutritionPlan
├── NutritionPlanDays (1:N)
└── Meals (1:N)
    └── MealFoods (1:N)
        └── Food (N:1)
```

### Relacionamentos Principais

- **User ↔ PersonalTrainer**: 1:1
- **User ↔ Student**: 1:1
- **PersonalTrainer ↔ Student**: 1:N
- **Student ↔ Workout**: 1:N
- **Workout ↔ WorkoutDay**: 1:N
- **WorkoutDay ↔ WorkoutExercise**: 1:N
- **WorkoutExercise ↔ Exercise**: N:1
- **Student ↔ NutritionPlan**: 1:N
- **NutritionPlan ↔ Meal**: 1:N
- **Meal ↔ MealFood**: 1:N
- **MealFood ↔ Food**: N:1

## 🔄 Notificações Automáticas

### Arquitetura de Cron Jobs

```
ScheduleModule
    ↓
NotificationsAutomaticService
    ↓
┌─────────────────────────────────────┐
│  Cron Jobs:                         │
│  - Daily Workout (6h)              │
│  - Meal Reminders (hourly)          │
│  - Pending Feedback (4h)           │
│  - Nutrition Alerts (8h)            │
└─────────────────────────────────────┘
    ↓
NotificationsService.create()
    ↓
NotificationsGateway.emitNewNotification()
    ↓
WebSocket → Frontend (tempo real)
```

## 🌐 WebSocket

### Arquitetura

```
Frontend (Socket.io Client)
    ↓
WebSocket Gateway (autenticação JWT)
    ↓
┌─────────────────────────────────────┐
│  Namespaces:                        │
│  - /messages                        │
│  - /notifications                   │
└─────────────────────────────────────┘
    ↓
Services (lógica de negócio)
    ↓
Gateway.emit() → Clientes conectados
```

### Eventos

**Messages:**
- `newMessage` - Nova mensagem
- `conversationUpdated` - Conversa atualizada
- `messageRead` - Mensagem lida

**Notifications:**
- `newNotification` - Nova notificação
- `unreadCountUpdate` - Contador atualizado

## 📦 Módulos do Sistema

### Backend Modules

1. **AuthModule** - Autenticação JWT
2. **UsersModule** - Gestão de usuários
3. **StudentsModule** - Perfis de alunos
4. **ExercisesModule** - Biblioteca de exercícios
5. **WorkoutsModule** - Gestão de treinos
6. **FoodsModule** - Alimentos
7. **NutritionModule** - Sistema nutricional
8. **EvolutionModule** - Evolução física
9. **MessagesModule** - Chat
10. **CommentsModule** - Comentários
11. **NotificationsModule** - Notificações

### Frontend Pages

1. **Auth** - Login/Registro
2. **Dashboard** - Dashboards por perfil
3. **Workouts** - Treinos
4. **Exercises** - Exercícios
5. **Nutrition** - Nutrição
6. **Evolution** - Evolução
7. **Chat** - Chat
8. **Notifications** - Notificações
9. **Profile** - Perfil

## 🔒 Segurança

### Camadas de Segurança

1. **Validação de Entrada** (class-validator)
2. **Autenticação JWT** (JwtAuthGuard)
3. **Autorização por Role** (RolesGuard)
4. **Hash de Senhas** (bcrypt)
5. **CORS** (configurado)
6. **Sanitização** (transformação de dados)

### Fluxo de Segurança

```
Request
  ↓
CORS Check
  ↓
Validation Pipe (DTOs)
  ↓
JwtAuthGuard (token válido?)
  ↓
RolesGuard (role permitido?)
  ↓
Service (lógica de negócio)
  ↓
Response
```

## 📈 Performance

### Otimizações Backend

- **Prisma Query Optimization**: Selects específicos
- **Indexes**: Índices em campos frequentes
- **Caching**: Quando necessário
- **Pagination**: Listas grandes

### Otimizações Frontend

- **Code Splitting**: Next.js automático
- **Lazy Loading**: Componentes e imagens
- **Memoization**: useMemo, useCallback
- **Skeleton Loaders**: Estados de carregamento

## 🔄 Integrações Externas

### ExerciseDB API

- Busca de exercícios
- Detalhes de exercícios
- Filtros avançados

### USDA API

- Busca de alimentos
- Informações nutricionais

### Fallback

- Base de dados local brasileira
- Sistema de tradução múltiplo

## 📝 Decisões Técnicas

### Por que NestJS?

- Arquitetura modular
- TypeScript nativo
- Decorators para metadados
- Injeção de dependências
- Suporte a WebSocket

### Por que Next.js App Router?

- Server Components
- Melhor performance
- Roteamento moderno
- SEO otimizado

### Por que Prisma?

- Type-safe queries
- Migrations automáticas
- Prisma Studio
- Boa performance

### Por que Zustand?

- Simples e leve
- TypeScript friendly
- Sem boilerplate
- Boa performance

## 🚀 Deploy

### Backend

- Node.js 18+
- MySQL 8.0+
- Variáveis de ambiente
- Process manager (PM2)

### Frontend

- Node.js 18+
- Build estático (Next.js)
- CDN para assets
- Variáveis de ambiente

## 📚 Documentação Adicional

- [README.md](./README.md) - Documentação principal
- [backend/README.md](./backend/README.md) - Documentação do backend
- [frontend/README.md](./frontend/README.md) - Documentação do frontend
- [ROLES.md](./ROLES.md) - Permissões e roles
- [Swagger UI](http://localhost:3001/api) - Documentação da API

---

**Última Atualização:** 18/01/2026
