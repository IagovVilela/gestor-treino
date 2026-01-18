# Como Acessar o Modo Guiado de Treinos

## 📍 Onde Encontrar o Modo Guiado

### Para Alunos:

1. **Acesse a lista de treinos**: `/workouts`
   - Você verá seus treinos com status e duração média

2. **Clique em um treino** para ver os detalhes: `/workouts/[id]`

3. **Selecione um dia da semana**: `/workouts/[id]/day/[dayOfWeek]`
   - Exemplo: `/workouts/abc123/day/MONDAY`

4. **Na página do dia do treino**, você verá dois botões no topo:
   - **"Modo Guiado"** (botão branco com borda)
   - **"Iniciar Treino"** (botão azul)

5. **Clique em "Modo Guiado"** para iniciar a experiência guiada

## 🎯 Funcionalidades do Modo Guiado

### Tela de Preparação
- Visão geral do treino
- Duração estimada
- Lista de todos os exercícios
- Botões: "Salvar e Sair" | "Começar Treino"

### Durante a Execução
- **Um exercício por vez** - foco total
- **Imagens do exercício** - visualização clara
- **Progresso visual**: "Exercício 1/16 | Série 1/3"
- **Métricas**: Repetições, Peso, Descanso
- **Histórico**: Última execução visível
- **Timer de descanso** automático entre séries
- **Ações**: Pular, Salvar Progresso, Marcar como Completo

### Tela de Descanso
- Timer grande e visível
- Contagem regressiva
- Opção de pular descanso

### Tela de Conclusão
- Mensagem de parabéns
- Tempo total do treino
- Opções para ver detalhes ou voltar

## 🔍 Verificações

Se você não está vendo o botão "Modo Guiado":

1. **Verifique se você está logado como ALUNO**
   - O modo guiado só está disponível para alunos

2. **Verifique se o treino tem exercícios configurados**
   - O botão só aparece se houver exercícios no dia selecionado

3. **Verifique a URL**
   - Você deve estar em: `/workouts/[id]/day/[dayOfWeek]`
   - Não em `/workouts/[id]` ou `/workouts`

4. **Reinicie o servidor frontend**
   - Pare o servidor (Ctrl+C)
   - Execute `npm run dev` novamente

5. **Limpe o cache do navegador**
   - Pressione Ctrl+Shift+R para recarregar forçado

## 🐛 Problemas Comuns

### Botão não aparece
- Verifique se está na página correta (`/workouts/[id]/day/[dayOfWeek]`)
- Verifique se o treino tem exercícios para o dia selecionado
- Verifique se está logado como ALUNO

### Erro 404 ao acessar modo guiado
- Verifique se o backend está rodando
- Verifique se a rota `/workouts/:id/day/:dayOfWeek/guided` existe
- Reinicie o backend

### Status e duração não aparecem na lista
- Verifique se o backend está rodando
- Verifique se há execuções anteriores do treino
- Reinicie o backend para aplicar as mudanças

## 📝 URLs Diretas

- **Lista de Treinos**: `http://localhost:3000/workouts`
- **Detalhes do Treino**: `http://localhost:3000/workouts/[id]`
- **Treino do Dia**: `http://localhost:3000/workouts/[id]/day/MONDAY`
- **Modo Guiado**: `http://localhost:3000/workouts/[id]/day/MONDAY/guided`

Substitua `[id]` pelo ID real do treino e `MONDAY` pelo dia desejado.

