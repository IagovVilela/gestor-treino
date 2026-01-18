# Frontend - Sistema de Gestão de Treinos

Aplicação web moderna desenvolvida com Next.js para gestão de treinos, dietas, evolução física e comunicação entre personal trainers e alunos.

## 🚀 Stack Tecnológica

- **Next.js 16+** - Framework React com App Router
- **React 18+** - Biblioteca UI
- **TypeScript** - Linguagem principal
- **Tailwind CSS** - Estilização
- **shadcn/ui** - Componentes UI
- **Framer Motion** - Animações
- **Zustand** - Gerenciamento de estado
- **Axios** - Cliente HTTP
- **Recharts** - Gráficos e visualizações
- **Socket.io-client** - WebSocket para tempo real
- **date-fns** - Manipulação de datas
- **lucide-react** - Ícones

## 📋 Pré-requisitos

- Node.js 18+ e npm
- Backend rodando em `http://localhost:3001`
- Variáveis de ambiente configuradas

## 🛠️ Instalação

### 1. Instalar Dependências

```bash
npm install
```

### 2. Configurar Variáveis de Ambiente

Crie `.env.local` na raiz do frontend:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

### 3. Executar em Desenvolvimento

```bash
npm run dev
```

A aplicação estará disponível em `http://localhost:3000`

## 📁 Estrutura do Projeto

```
frontend/
├── app/                    # App Router (Next.js 13+)
│   ├── (auth)/            # Rotas de autenticação
│   │   ├── login/
│   │   └── register/
│   ├── (dashboard)/       # Rotas protegidas
│   │   ├── dashboard/    # Dashboard do aluno
│   │   ├── dashboard/personal/  # Dashboard do personal
│   │   ├── dashboard/admin/     # Dashboard do admin
│   │   ├── workouts/     # Treinos
│   │   ├── exercises/    # Exercícios
│   │   ├── nutrition/    # Nutrição
│   │   ├── evolution/    # Evolução física
│   │   ├── chat/         # Chat
│   │   ├── notifications/# Notificações
│   │   └── profile/      # Perfil
│   ├── layout.tsx         # Layout raiz
│   └── page.tsx          # Página inicial
├── components/            # Componentes React
│   ├── ui/               # Componentes shadcn/ui
│   ├── notifications/    # Componentes de notificações
│   └── loaders/          # Skeleton loaders
├── lib/                  # Utilitários
│   ├── axios.ts          # Configuração Axios
│   ├── socket.ts         # Configuração WebSocket
│   └── utils.ts          # Funções utilitárias
├── hooks/                # Custom hooks
│   └── use-auth.ts       # Hook de autenticação
├── stores/               # Stores Zustand
│   └── auth-store.ts    # Store de autenticação
├── types/                # Tipos TypeScript
└── public/               # Arquivos estáticos
```

## 🏗️ Arquitetura

### App Router (Next.js 13+)

O projeto usa o novo App Router do Next.js:
- **Server Components** por padrão
- **Client Components** quando necessário (`'use client'`)
- **Route Groups** para organização (`(auth)`, `(dashboard)`)

### Autenticação

- **Zustand Store**: Gerencia estado de autenticação
- **Middleware**: Protege rotas privadas
- **Axios Interceptors**: Injeta token automaticamente
- **Refresh Token**: Renovação automática de tokens

### Estado Global

- **Zustand**: Store de autenticação
- **React Context**: Para dados compartilhados (quando necessário)

### Comunicação com Backend

- **Axios**: Cliente HTTP configurado
- **Interceptors**: 
  - Injeta token JWT
  - Renova token automaticamente
  - Trata erros globalmente

### WebSocket

- **Socket.io-client**: Conexão WebSocket
- **Namespaces**: `/messages` e `/notifications`
- **Autenticação**: Token JWT no handshake

## 🎨 UI/UX

### Design System

- **Tailwind CSS**: Utility-first CSS
- **shadcn/ui**: Componentes acessíveis
- **Framer Motion**: Animações suaves
- **Responsive**: Mobile-first design

### Componentes Principais

- **Skeleton Loaders**: Estados de carregamento
- **Animated Cards**: Cards com animações
- **Charts**: Gráficos interativos (Recharts)
- **Modals**: Dialogs e modais
- **Forms**: Formulários validados

### Animações

- **Entrada de elementos**: Fade + slide
- **Hover effects**: Micro-interações
- **Loading states**: Skeleton loaders
- **Transitions**: Suaves entre estados

## 📱 Rotas Principais

### Públicas
- `/login` - Login
- `/register` - Registro (apenas setup inicial)

### Protegidas (Aluno)
- `/dashboard` - Dashboard do aluno
- `/workouts` - Lista de treinos
- `/workouts/:id` - Detalhes do treino
- `/exercises` - Biblioteca de exercícios
- `/nutrition` - Dashboard nutricional
- `/nutrition/my-plan` - Plano nutricional
- `/nutrition/simulate` - Simulação de alimentos
- `/nutrition/log` - Registro de consumo
- `/evolution` - Evolução física
- `/chat` - Chat com personal
- `/notifications` - Notificações
- `/profile` - Perfil

### Protegidas (Personal Trainer)
- `/dashboard/personal` - Dashboard do personal
- `/dashboard/personal/students` - Lista de alunos
- `/workouts/create` - Criar treino
- `/nutrition/plans/create` - Criar plano nutricional

### Protegidas (Admin)
- `/dashboard/admin` - Dashboard do admin
- `/dashboard/admin/users` - Gerenciar usuários

## 🔐 Autenticação

### Fluxo de Login

1. Usuário faz login
2. Recebe `accessToken` e `refreshToken`
3. Tokens armazenados no Zustand store
4. Axios injeta token automaticamente
5. Token expira → Refresh automático

### Proteção de Rotas

- **Middleware Next.js**: Verifica autenticação
- **Redirect**: Redireciona para `/login` se não autenticado
- **Role-based**: Redireciona baseado em role

## 📊 Dashboards

### Dashboard Aluno
- Estatísticas do dia
- Treino do dia
- Gráficos de evolução
- Calendário semanal de treinos
- Ações rápidas

### Dashboard Personal
- Estatísticas de alunos
- Gráficos de aderência
- Lista de alunos
- Ações rápidas

### Dashboard Admin
- Estatísticas do sistema
- Gráficos de crescimento
- Distribuição de usuários
- Módulos do sistema

## 🎯 Funcionalidades Principais

### Treinos
- Visualização de treinos semanais
- Execução de treinos
- Registro de séries/repetições/carga
- Feedback pós-treino (RPE, dor, observações)
- Histórico de execuções

### Nutrição
- Visualização de plano nutricional
- Simulação livre de alimentos
- Registro de consumo
- Painel diário de macros
- Aderência nutricional
- Análise para personal

### Evolução Física
- Registro de peso e medidas
- Upload de fotos
- Gráficos históricos
- Comparação antes/depois
- Histórico de cargas
- Volume semanal

### Comunicação
- Chat em tempo real
- Lista de conversas
- Contador de não lidas
- Comentários em exercícios/treinos/dietas

### Notificações
- Badge com contador
- Dropdown de notificações recentes
- Página completa de notificações
- Marcação como lida
- Notificações em tempo real

## 🧪 Scripts

```bash
# Desenvolvimento
npm run dev

# Build para produção
npm run build

# Iniciar produção
npm run start

# Lint
npm run lint

# Type check
npm run type-check
```

## 📦 Dependências Principais

```json
{
  "next": "^16.1.1",
  "react": "^18.2.0",
  "react-dom": "^18.2.0",
  "typescript": "^5.0.0",
  "tailwindcss": "^3.4.0",
  "framer-motion": "^11.0.0",
  "zustand": "^4.5.0",
  "axios": "^1.6.0",
  "recharts": "^2.10.0",
  "socket.io-client": "^4.7.0",
  "date-fns": "^3.0.0",
  "lucide-react": "^0.300.0"
}
```

## 🎨 Componentes UI

### shadcn/ui

Componentes instalados:
- Button
- Card
- Input
- Dialog
- Badge
- Avatar
- Tabs
- Skeleton

### Componentes Customizados

- `StatCardSkeleton` - Skeleton para cards de estatísticas
- `ChartSkeleton` - Skeleton para gráficos
- `ListSkeleton` - Skeleton para listas
- `CalendarSkeleton` - Skeleton para calendário
- `PageLoader` - Loader de página completo
- `NotificationsBell` - Badge de notificações
- `AnimatedCard` - Card com animações
- `AnimatedInput` - Input com animações

## 🔄 Estado e Dados

### Zustand Store

```typescript
// stores/auth-store.ts
interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshAccessToken: () => Promise<void>;
}
```

### Hooks Customizados

- `useAuth()` - Hook de autenticação
- `useSocket()` - Hook de WebSocket (quando necessário)

## 🌐 WebSocket

### Conexão

```typescript
import { connectSocket, disconnectSocket } from '@/lib/socket';

// Conectar
connectSocket(token);

// Desconectar
disconnectSocket();
```

### Eventos

**Messages:**
- `newMessage` - Nova mensagem recebida
- `conversationUpdated` - Conversa atualizada
- `messageRead` - Mensagem marcada como lida

**Notifications:**
- `newNotification` - Nova notificação
- `unreadCountUpdate` - Atualização de contador

## 🎯 Performance

### Otimizações

- **Next.js Image**: Otimização de imagens
- **Lazy Loading**: Carregamento sob demanda
- **Code Splitting**: Divisão automática de código
- **Skeleton Loaders**: Estados de carregamento
- **Memoization**: useMemo e useCallback quando necessário

### SEO

- Meta tags configuradas
- Open Graph tags
- Estrutura semântica HTML

## 🐛 Debugging

### DevTools

- React DevTools
- Next.js DevTools
- Redux DevTools (para Zustand)

### Logs

- Console logs em desenvolvimento
- Error boundaries para erros React

## 🚀 Deploy

### Build para Produção

```bash
npm run build
npm run start
```

### Variáveis de Ambiente

Certifique-se de configurar:
- `NEXT_PUBLIC_API_URL` com URL do backend de produção

### Otimizações de Build

- Minificação automática
- Tree shaking
- Code splitting
- Image optimization

## 📚 Recursos Adicionais

- [Next.js Documentation](https://nextjs.org/docs)
- [React Documentation](https://react.dev/)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [shadcn/ui](https://ui.shadcn.com/)
- [Framer Motion](https://www.framer.com/motion/)
- [Recharts](https://recharts.org/)

## 🤝 Contribuindo

1. Siga a estrutura de pastas
2. Use TypeScript
3. Componentes reutilizáveis em `components/`
4. Hooks customizados em `hooks/`
5. Utilitários em `lib/`
6. Mantenha código limpo e documentado

## 📄 Licença

Este projeto é privado e proprietário.

---

**Última Atualização:** 18/01/2026
