# Backend - Sistema de Gestão de Treinos

API REST completa desenvolvida com NestJS para gestão de treinos, dietas, evolução física e comunicação entre personal trainers e alunos.

## 🚀 Stack Tecnológica

- **NestJS** 10.x - Framework Node.js
- **TypeScript** - Linguagem principal
- **Prisma ORM** - ORM para MySQL
- **MySQL 8.0+** - Banco de dados
- **JWT** - Autenticação (Access Token + Refresh Token)
- **Bcrypt** - Hash de senhas
- **Swagger/OpenAPI** - Documentação da API
- **Socket.io** - WebSocket para comunicação em tempo real
- **@nestjs/schedule** - Cron jobs para notificações automáticas
- **class-validator** - Validação de DTOs
- **class-transformer** - Transformação de dados

## 📋 Pré-requisitos

- Node.js 18+ e npm
- MySQL 8.0+ (ou Docker)
- Variáveis de ambiente configuradas

## 🛠️ Instalação

### 1. Instalar Dependências

```bash
npm install
```

### 2. Configurar Variáveis de Ambiente

Copie `.env.example` para `.env` e configure:

```env
# Database
DATABASE_URL="mysql://gestor_user:gestor_password@localhost:3306/gestor_treino"

# JWT
JWT_SECRET="your-super-secret-key-change-in-production"
JWT_REFRESH_SECRET="your-super-secret-refresh-key-change-in-production"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="7d"

# Server
PORT=3001
CORS_ORIGIN="http://localhost:3000"

# External APIs (opcional)
EXERCISEDB_API_KEY="your-exercisedb-api-key"
USDA_API_KEY="your-usda-api-key"
```

### 3. Configurar Banco de Dados

```bash
# Gerar Prisma Client
npx prisma generate

# Aplicar migrations ou criar schema
npx prisma db push

# (Opcional) Abrir Prisma Studio para visualizar dados
npx prisma studio
```

### 4. Criar Primeiro Usuário Admin

```bash
# Opção 1: Script automático
node scripts/setup-admin-auto.js

# Opção 2: Script interativo
node scripts/setup-admin.js

# Opção 3: Via endpoint (apenas se não houver usuários)
# POST /auth/register (apenas funciona se não houver usuários)
```

## 🚀 Executar

### Desenvolvimento

```bash
npm run start:dev
```

O servidor iniciará em `http://localhost:3001`

### Produção

```bash
# Build
npm run build

# Iniciar
npm run start:prod
```

## 📁 Estrutura do Projeto

```
backend/
├── src/
│   ├── auth/              # Módulo de autenticação
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── strategies/    # JWT strategies
│   │   └── dto/           # DTOs de autenticação
│   ├── users/             # Módulo de usuários
│   ├── students/           # Módulo de perfis de alunos
│   ├── exercises/         # Módulo de exercícios
│   ├── workouts/          # Módulo de treinos
│   ├── foods/             # Módulo de alimentos
│   ├── nutrition/          # Módulo nutricional
│   ├── evolution/         # Módulo de evolução física
│   ├── messages/          # Módulo de mensagens (chat)
│   ├── comments/          # Módulo de comentários
│   ├── notifications/      # Módulo de notificações
│   ├── common/            # Código compartilhado
│   │   ├── guards/        # Guards (JWT, Roles)
│   │   ├── decorators/   # Decorators customizados
│   │   ├── filters/      # Exception filters
│   │   └── interceptors/ # Interceptors
│   ├── prisma/            # Prisma service
│   ├── app.module.ts      # Módulo raiz
│   └── main.ts            # Entry point
├── prisma/
│   ├── schema.prisma      # Schema do banco de dados
│   └── migrations/        # Migrations
├── scripts/                # Scripts utilitários
├── uploads/               # Arquivos uploadados
│   ├── videos/            # Vídeos de exercícios
│   └── evolution-photos/  # Fotos de evolução
└── package.json
```

## 🏗️ Arquitetura

O backend segue **arquitetura em camadas**:

### Camadas

1. **Controllers** (`*.controller.ts`)
   - Recebem requisições HTTP
   - Validam entrada (DTOs)
   - Chamam services
   - Retornam respostas

2. **Services** (`*.service.ts`)
   - Lógica de negócio
   - Validações complexas
   - Orquestração de operações
   - Integração com repositories

3. **Repositories** (`*.repository.ts`)
   - Acesso direto ao banco de dados
   - Queries Prisma
   - Abstração de persistência

4. **DTOs** (`dto/*.dto.ts`)
   - Validação de dados de entrada
   - Transformação de dados
   - Documentação Swagger

### Módulos

Cada módulo é auto-contido:
- Controller
- Service
- Repository (quando necessário)
- DTOs
- Module (configuração)

## 🔐 Autenticação e Autorização

### JWT Authentication

- **Access Token**: Válido por 15 minutos
- **Refresh Token**: Válido por 7 dias
- Tokens armazenados no cliente (localStorage/cookies)

### Guards

- **JwtAuthGuard**: Verifica token JWT
- **RolesGuard**: Verifica permissões por role

### Roles

- **ADMIN**: Acesso total
- **PERSONAL**: Gerencia alunos, cria treinos/dietas
- **ALUNO**: Acesso aos próprios dados

## 📚 Documentação da API

### Swagger UI

Acesse: `http://localhost:3001/api`

A documentação Swagger inclui:
- Todos os endpoints
- DTOs e schemas
- Exemplos de requisições/respostas
- Autenticação JWT
- Testes interativos

### Endpoints Principais

#### Autenticação
- `POST /auth/login` - Login
- `POST /auth/refresh` - Renovar token
- `POST /auth/logout` - Logout

#### Usuários
- `GET /users/profile` - Perfil do usuário logado
- `PUT /users/profile` - Atualizar perfil
- `GET /users/activities` - Atividades recentes
- `GET /users/dashboard/stats` - Estatísticas do dashboard (aluno)
- `GET /users/dashboard/personal/stats` - Estatísticas do dashboard (personal)
- `GET /users/stats` - Estatísticas do sistema (admin)

#### Exercícios
- `GET /exercises` - Listar exercícios (com filtros)
- `GET /exercises/:id` - Detalhes do exercício
- `POST /exercises` - Criar exercício (PERSONAL/ADMIN)
- `GET /exercises/:id/similar` - Exercícios similares
- `GET /exercises/:id/substitutions` - Substituições
- `GET /exercises/exercisedb/search` - Buscar na biblioteca ExerciseDB

#### Treinos
- `GET /workouts` - Listar treinos
- `GET /workouts/:id` - Detalhes do treino
- `POST /workouts` - Criar treino (PERSONAL)
- `PUT /workouts/:id` - Atualizar treino (PERSONAL)
- `GET /workouts/weekly` - Treinos semanais (aluno)
- `POST /workouts/:id/execute` - Registrar execução (aluno)
- `POST /workouts/:id/feedback` - Enviar feedback (aluno)

#### Nutrição
- `GET /foods` - Listar alimentos
- `GET /nutrition-plans` - Listar planos nutricionais
- `POST /nutrition-plans` - Criar plano (PERSONAL)
- `GET /nutrition-plans/day` - Plano do dia (aluno)
- `POST /food-consumption` - Registrar consumo (aluno)
- `GET /food-consumption/daily` - Consumo diário
- `GET /nutrition-plans/:id/adherence` - Aderência nutricional

#### Evolução Física
- `GET /evolution` - Histórico de evolução
- `POST /evolution` - Registrar evolução (aluno)
- `GET /evolution/:id/history` - Histórico completo
- `GET /evolution/:id/charts` - Dados para gráficos
- `POST /evolution/load` - Registrar carga

#### Comunicação
- `GET /messages/conversations` - Lista de conversas
- `GET /messages/:userId` - Mensagens com usuário
- `POST /messages` - Enviar mensagem
- `GET /messages/available-users` - Usuários disponíveis para chat
- `POST /comments` - Criar comentário

#### Notificações
- `GET /notifications` - Listar notificações
- `GET /notifications/unread/count` - Contador de não lidas
- `PUT /notifications/:id/read` - Marcar como lida
- `PUT /notifications/read-all` - Marcar todas como lidas

## 🔄 Notificações Automáticas

O sistema possui notificações automáticas via cron jobs:

- **6h da manhã**: Notificação de "Treino do Dia"
- **A cada hora**: Lembretes de refeições (30min antes)
- **A cada 4 horas**: Verificação de feedbacks pendentes
- **8h da manhã**: Alertas nutricionais

Ver `src/notifications/notifications-automatic.service.ts` para detalhes.

## 🔌 WebSocket

### Endpoints WebSocket

- `/messages` - Chat em tempo real
- `/notifications` - Notificações em tempo real

### Autenticação WebSocket

Os clientes devem enviar o JWT token no handshake:
```javascript
socket.connect({
  auth: {
    token: 'your-jwt-token'
  }
});
```

## 🧪 Scripts Úteis

### Banco de Dados

```bash
# Verificar conexão
node scripts/verify-connection.js

# Listar usuários
node scripts/list-users.js

# Criar usuário de teste
node scripts/create-test-user.js

# Resetar senha
node scripts/reset-user-password.js

# Limpar banco (CUIDADO!)
node scripts/clear-db.js
```

### Prisma

```bash
# Gerar Prisma Client
npx prisma generate

# Aplicar migrations
npx prisma migrate dev

# Criar migration
npx prisma migrate dev --name migration-name

# Visualizar dados
npx prisma studio

# Resetar banco (CUIDADO!)
npx prisma migrate reset
```

## 📦 Dependências Principais

```json
{
  "@nestjs/common": "^10.3.0",
  "@nestjs/core": "^10.3.0",
  "@nestjs/platform-express": "^10.3.0",
  "@nestjs/swagger": "^7.1.0",
  "@nestjs/jwt": "^10.2.0",
  "@nestjs/schedule": "^6.1.0",
  "@nestjs/websockets": "^11.1.12",
  "@nestjs/platform-socket.io": "^11.1.12",
  "@prisma/client": "^5.0.0",
  "prisma": "^5.0.0",
  "bcrypt": "^5.1.0",
  "class-validator": "^0.14.0",
  "class-transformer": "^0.5.1",
  "socket.io": "^4.7.0"
}
```

## 🐛 Debugging

### Logs

O sistema possui interceptors de logging:
- `LoggingInterceptor`: Loga todas as requisições HTTP
- Logs incluem: método, URL, status, tempo de resposta

### Erros

- `HttpExceptionFilter`: Tratamento centralizado de erros
- Erros retornam formato padronizado:
```json
{
  "statusCode": 400,
  "message": "Error message",
  "timestamp": "2024-01-18T10:00:00.000Z"
}
```

## 🔒 Segurança

- ✅ Validação de entrada (class-validator)
- ✅ Hash de senhas (bcrypt)
- ✅ JWT com expiração
- ✅ CORS configurado
- ✅ Guards de autenticação e autorização
- ✅ Sanitização de dados

## 📝 Variáveis de Ambiente

| Variável | Descrição | Obrigatório |
|----------|-----------|-------------|
| `DATABASE_URL` | URL de conexão MySQL | Sim |
| `JWT_SECRET` | Chave secreta para JWT | Sim |
| `JWT_REFRESH_SECRET` | Chave secreta para refresh token | Sim |
| `PORT` | Porta do servidor | Não (padrão: 3001) |
| `CORS_ORIGIN` | Origem permitida para CORS | Não |
| `EXERCISEDB_API_KEY` | Chave da API ExerciseDB | Não |
| `USDA_API_KEY` | Chave da API USDA | Não |

## 🚀 Deploy

### Build para Produção

```bash
npm run build
npm run start:prod
```

### Variáveis de Ambiente em Produção

Certifique-se de configurar:
- `DATABASE_URL` com URL de produção
- `JWT_SECRET` e `JWT_REFRESH_SECRET` fortes e únicos
- `CORS_ORIGIN` com URL do frontend de produção
- `PORT` se necessário

### Upload de Arquivos

Por padrão, arquivos são salvos localmente em `uploads/`. Para produção, considere:
- AWS S3
- Google Cloud Storage
- Azure Blob Storage

## 📚 Recursos Adicionais

- [NestJS Documentation](https://docs.nestjs.com/)
- [Prisma Documentation](https://www.prisma.io/docs)
- [Swagger/OpenAPI](https://swagger.io/specification/)
- [Socket.io Documentation](https://socket.io/docs/)

## 🤝 Contribuindo

1. Siga a arquitetura em camadas
2. Use DTOs para validação
3. Documente endpoints com Swagger
4. Adicione logs apropriados
5. Teste antes de commitar

## 📄 Licença

Este projeto é privado e proprietário.

---

**Última Atualização:** 18/01/2026


