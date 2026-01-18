# 🎯 Guia Rápido: Como Acessar o Modo Guiado

## ✅ Passo a Passo

### 1️⃣ Acesse a Lista de Treinos
- URL: `http://localhost:3000/workouts`
- Você verá seus treinos com:
  - ✅ Status: "Ainda não foi feito" / "Não feito por um tempo" / "Feito recentemente"
  - ✅ Duração Média (se já foi executado)

### 2️⃣ Clique em um Treino
- Isso abre: `/workouts/[id]`
- Você verá todos os dias da semana do treino

### 3️⃣ Escolha um Dia
- **Opção A**: Clique no botão **"Modo Guiado"** ou **"Ver Treino"** ao lado de cada dia
- **Opção B**: Clique em **"Ver Detalhes"** do treino e depois selecione um dia

### 4️⃣ Na Página do Dia (`/workouts/[id]/day/MONDAY`)
- Você verá **DOIS botões grandes** no topo:
  - 🔵 **"Modo Guiado"** (botão branco com borda)
  - 🔵 **"Iniciar Treino"** (botão azul)

### 5️⃣ Clique em "Modo Guiado"
- Isso abre: `/workouts/[id]/day/[dayOfWeek]/guided`
- Você verá a **Tela de Preparação**

## 🎨 O Que Você Verá

### Na Lista de Treinos (`/workouts`)
```
┌─────────────────────────────────┐
│ 📋 Treino de Hipertrofia        │
│ ✅ Ativo                         │
│ 📅 Criado em 15/01/2026         │
│ ⏰ Ainda não foi feito           │
│ 💪 9 exercícios                  │
│ [Ver Detalhes] [Editar]         │
└─────────────────────────────────┘
```

### Na Página de Detalhes (`/workouts/[id]`)
```
┌─────────────────────────────────┐
│ 📅 Segunda-feira                 │
│ [Modo Guiado] [Ver Treino]      │ ← BOTÕES AQUI!
│                                  │
│ • Exercício 1                   │
│ • Exercício 2                   │
│ • Exercício 3                   │
└─────────────────────────────────┘
```

### Na Página do Dia (`/workouts/[id]/day/MONDAY`)
```
┌─────────────────────────────────┐
│ 🏋️ Treino de Hipertrofia        │
│ 📅 Segunda-feira                 │
│                                  │
│ [Modo Guiado] [Iniciar Treino]  │ ← BOTÕES GRANDES AQUI!
└─────────────────────────────────┘
```

## 🔍 Se Não Está Vendo

### Verifique:
1. ✅ Você está logado como **ALUNO**?
2. ✅ O treino está **ATIVO**?
3. ✅ O treino tem **exercícios** no dia selecionado?
4. ✅ Você está na URL correta: `/workouts/[id]/day/[dayOfWeek]`?

### Soluções:
1. **Reinicie o frontend**: Pare (Ctrl+C) e rode `npm run dev` novamente
2. **Limpe o cache**: Pressione Ctrl+Shift+R no navegador
3. **Verifique o console**: Abra F12 e veja se há erros

## 📞 Teste Direto

Acesse diretamente (substitua os valores):
```
http://localhost:3000/workouts/[ID_DO_TREINO]/day/MONDAY/guided
```

Exemplo:
```
http://localhost:3000/workouts/bf9747d5-809e-44e7-b5ea-b0a911018bb0/day/MONDAY/guided
```

## 🎯 Funcionalidades Disponíveis

- ✅ Modo Guiado completo
- ✅ Timer de descanso automático
- ✅ Histórico da última sessão
- ✅ Visualização de imagens dos exercícios
- ✅ Status e duração na lista de treinos
- ✅ Salvamento automático de progresso

