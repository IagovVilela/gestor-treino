# Sistema de Gestão de Treinos

Sistema web profissional e completo para gestão de treinos, dietas, evolução física e comunicação entre personal trainers e alunos.

## 📋 Sobre o Sistema

Este é um sistema full-stack desenvolvido com as melhores práticas de desenvolvimento, arquitetura em camadas, comunicação em tempo real e interface moderna e responsiva.

### ✨ Funcionalidades Principais

- ✅ **Autenticação JWT** com refresh token rotativo
- ✅ **Gestão de Usuários** com 3 níveis de hierarquia (Admin, Personal Trainer, Aluno)
- ✅ **Biblioteca de Exercícios Inteligente** com similares, substituições e contraindicações
- ✅ **Sistema de Treinos** completo (criação, execução, feedback, histórico)
- ✅ **Sistema Nutricional Dinâmico** com motor por gramas, simulação livre e aderência
- ✅ **Evolução Física Visual** com peso, medidas, fotos, cargas e gráficos
- ✅ **Comunicação em Tempo Real** (chat e comentários via WebSocket)
- ✅ **Notificações Automáticas** via cron jobs
- ✅ **Dashboards Interativos** com dados reais e gráficos (Recharts)
- ✅ **Polimento Visual** com animações, skeleton loaders e micro-interações

## 🚀 Stack Tecnológica

### Frontend
- **Next.js 14+** (App Router)
- **React** com TypeScript
- **Tailwind CSS**
- **shadcn/ui**
- **Framer Motion** (animações)
- **Zustand** (estado global)
- **Axios** (requisições HTTP)
- **Recharts** (gráficos e dashboards)

### Backend
- **Node.js**
- **NestJS** com TypeScript
- **Prisma ORM**
- **MySQL 8.0+**
- **JWT** (Access Token + Refresh Token)
- **Bcrypt** (hash de senhas)
- **Swagger** (documentação da API)

## 📋 Pré-requisitos

- Node.js 18+ e npm/yarn
- MySQL 8.0+ instalado e rodando localmente
- Git
- (Opcional) Docker - apenas se quiser usar MySQL via Docker

## 🛠️ Instalação e Inicialização

### Opção 1: Script Automático (Recomendado)

Execute o script PowerShell na raiz do projeto:

```powershell
.\start.ps1
```

Este script irá:
- ✅ Verificar e iniciar Docker/MySQL
- ✅ Instalar dependências se necessário
- ✅ Gerar Prisma Client se necessário
- ✅ Configurar banco de dados
- ✅ Iniciar Backend e Frontend

**Para parar os servidores:**
```powershell
.\stop.ps1
```

### Opção 2: Script Simplificado (Janelas Separadas)

Para iniciar em janelas PowerShell separadas:

```powershell
.\start-simple.ps1
```

### Opção 3: Manual

#### 1. Clone o repositório

```bash
git clone <repository-url>
cd Gestor-treino
```

#### 2. Inicie o MySQL

```bash
docker-compose up -d
```

#### 3. Configure e inicie o Backend

```bash
cd backend
npm install
# Copie .env.example para .env e configure
npx prisma generate
npx prisma db push
npm run start:dev
```

#### 4. Configure e inicie o Frontend (em outro terminal)

```bash
cd frontend
npm install
# Copie .env.example para .env.local e configure
npm run dev
```

## 📁 Estrutura do Projeto

```
Gestor-treino/
├── backend/          # API NestJS
├── frontend/         # Aplicação Next.js
├── docker-compose.yml
└── README.md
```

## 🔐 Variáveis de Ambiente

### Backend (.env)
```
DATABASE_URL="mysql://gestor_user:gestor_password@localhost:3306/gestor_treino"
JWT_SECRET="your-secret-key"
JWT_REFRESH_SECRET="your-refresh-secret-key"
PORT=3001
```

### Frontend (.env.local)
```
NEXT_PUBLIC_API_URL=http://localhost:3001
```

## 🚀 Scripts Principais

### Backend
- `npm run start:dev` - Inicia em modo desenvolvimento
- `npm run build` - Build para produção
- `npm run start:prod` - Inicia em modo produção
- `npx prisma migrate dev` - Executa migrations
- `npx prisma studio` - Abre Prisma Studio

### Frontend
- `npm run dev` - Inicia em modo desenvolvimento
- `npm run build` - Build para produção
- `npm run start` - Inicia em modo produção

### Scripts de Banco de Dados (Backend)
- `node scripts/check-db.js` - Verifica usuários e dados no banco
- `node scripts/list-users.js` - Lista todos os usuários cadastrados com detalhes
- `node scripts/clear-db.js` - **CUIDADO**: Limpa todos os dados do banco (requer confirmação)
- `node scripts/reset-user-password.js` - Reseta a senha de um usuário
- `node scripts/create-test-user.js` - Cria um novo usuário de teste
- `scripts/show-users.sql` - Script SQL para consultar usuários diretamente no banco

## 📚 Documentação

### Acesso Local

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Swagger (API Docs)**: http://localhost:3001/api
- **MySQL**: localhost:3306

### Documentação Completa

- **[README.md](./README.md)** - Este arquivo (visão geral)
- **[backend/README.md](./backend/README.md)** - Documentação completa do backend
- **[frontend/README.md](./frontend/README.md)** - Documentação completa do frontend
- **[ARCHITECTURE.md](./ARCHITECTURE.md)** - Arquitetura do sistema
- **[ROLES.md](./ROLES.md)** - Permissões e roles
- **[Swagger UI](http://localhost:3001/api)** - Documentação interativa da API

## 🚀 Iniciando os Servidores

### Método Rápido (PowerShell)

Na raiz do projeto, execute:

```powershell
.\start.ps1
```

Isso iniciará automaticamente:
1. MySQL via Docker
2. Backend NestJS (porta 3001)
3. Frontend Next.js (porta 3000)

Para parar tudo:
```powershell
.\stop.ps1
```

### Verificar se está rodando

- Frontend: Abra http://localhost:3000 no navegador
- Backend: Abra http://localhost:3001/api (Swagger)
- MySQL: `docker ps` deve mostrar o container mysql

## 👥 Roles do Sistema

O sistema possui 3 níveis de hierarquia:

- **ADMIN**: Dono do sistema - Acesso total, gerencia todos os usuários e conteúdo
- **PERSONAL**: Personal trainer - Gerencia seus alunos, cria treinos e dietas
- **ALUNO**: Aluno/cliente - Acesso aos próprios dados, executa treinos e registra evolução

📖 **Documentação completa:** Veja [ROLES.md](./ROLES.md) para detalhes sobre permissões e funcionalidades de cada role.

## 📝 Funcionalidades Detalhadas

### 🔐 Autenticação e Segurança
- JWT com access token (15min) e refresh token (7 dias)
- Role-based access control (RBAC)
- Hash de senhas com bcrypt
- Proteção de rotas no frontend e backend

### 👥 Gestão de Usuários
- 3 níveis: Admin, Personal Trainer, Aluno
- Perfis físicos completos (lesões, restrições, preferências)
- Relacionamentos hierárquicos (admin → personal → aluno)
- Atividades recentes e dashboards personalizados

### 💪 Exercícios
- Biblioteca completa de exercícios
- Filtros avançados (grupo muscular, equipamento, nível)
- Exercícios similares (cálculo de similaridade)
- Substituições automáticas e manuais
- Sistema de contraindicações
- Integração com ExerciseDB API
- Upload de vídeos

### 🏋️ Treinos
- Criação de treinos por personal trainer
- Organização por dias da semana
- Execução de treinos pelo aluno
- Registro detalhado (séries, repetições, carga, RPE)
- Feedback pós-treino (RPE, dor, observações)
- Histórico completo de execuções
- Calendário semanal de treinos

### 🥗 Nutrição
- Motor nutricional por gramas (cálculo automático)
- Planos nutricionais com metas por dia da semana
- Simulação livre de alimentos
- Registro de consumo real
- Aderência nutricional (diária e semanal)
- Alertas inteligentes
- Análise para personal trainer
- Integração com USDA API + base local brasileira

### 📈 Evolução Física
- Registro de peso e medidas corporais
- Upload de múltiplas fotos
- Controle de privacidade de fotos
- Histórico de cargas por exercício
- Volume semanal
- Gráficos interativos (Recharts)
- Comparação antes/depois (slider)
- Dashboard motivacional

### 💬 Comunicação
- Chat em tempo real (WebSocket)
- Lista de conversas
- Contador de mensagens não lidas
- Comentários em exercícios, treinos e dietas

### 🔔 Notificações
- Sistema completo de notificações
- Notificações em tempo real (WebSocket)
- **Notificações automáticas via cron jobs:**
  - Treino do dia (6h da manhã)
  - Lembretes de refeições (30min antes)
  - Feedbacks pendentes (a cada 4h)
  - Alterações do personal (tempo real)
  - Alertas nutricionais (8h da manhã)

### 📊 Dashboards
- **Dashboard Aluno**: Estatísticas, treino do dia, gráficos de evolução, calendário semanal
- **Dashboard Personal**: Alunos, treinos, aderência, gráficos de análise
- **Dashboard Admin**: Estatísticas do sistema, crescimento, distribuição de usuários
- Todos com dados reais e gráficos interativos (Recharts)

## 🏗️ Arquitetura

### Backend (NestJS)

O backend segue **arquitetura em camadas**:

- **Controllers**: Recebem requisições HTTP, validam entrada, chamam services
- **Services**: Lógica de negócio, orquestração, validações complexas
- **Repositories**: Acesso a dados, queries Prisma, abstração de persistência
- **DTOs**: Validação e transferência de dados, documentação Swagger
- **Guards**: Autenticação (JWT) e autorização (Roles)
- **Modules**: Organização por domínio, injeção de dependências

### Frontend (Next.js)

O frontend usa **App Router** do Next.js 13+:

- **Pages**: Rotas organizadas por grupos `(auth)`, `(dashboard)`
- **Components**: Componentes reutilizáveis (shadcn/ui + customizados)
- **Stores**: Estado global com Zustand
- **Hooks**: Hooks customizados (useAuth, etc.)
- **Lib**: Utilitários (Axios, Socket, etc.)

### Comunicação

- **HTTP/REST**: Axios com interceptors para autenticação
- **WebSocket**: Socket.io para chat e notificações em tempo real
- **Cron Jobs**: @nestjs/schedule para notificações automáticas

Para mais detalhes, consulte [ARCHITECTURE.md](./ARCHITECTURE.md).

## 📊 Status do Projeto

**Progresso:** ~90% implementado

**Módulos Completos:**
- ✅ Configuração e Infraestrutura
- ✅ Autenticação e Autorização
- ✅ Usuários e Perfis
- ✅ Exercícios
- ✅ Treinos
- ✅ Nutrição
- ✅ Evolução Física
- ✅ Comunicação (Chat)
- ✅ Notificações (Sistema base + Automáticas)
- ✅ Dashboards
- ✅ Polimento Visual

**Pendente:**
- ⏳ Documentação completa (em progresso)

## 📚 Documentação Adicional

- **[backend/README.md](./backend/README.md)** - Documentação completa do backend
- **[frontend/README.md](./frontend/README.md)** - Documentação completa do frontend
- **[ARCHITECTURE.md](./ARCHITECTURE.md)** - Arquitetura detalhada do sistema
- **[ROLES.md](./ROLES.md)** - Permissões e funcionalidades por role
- **[Swagger UI](http://localhost:3001/api)** - Documentação interativa da API

## 🎯 Próximos Passos

1. ✅ Notificações automáticas (COMPLETO)
2. ⏳ Documentação completa (em progresso)
3. ⏳ Testes automatizados (opcional)
4. ⏳ Deploy em produção

## 📄 Licença

Este projeto é privado e proprietário.

---

**Versão:** 1.0.0  
**Última Atualização:** 18/01/2026

