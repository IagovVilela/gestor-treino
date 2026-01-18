# Documentação Completa da API ExerciseDB - Implementação

## 📚 Todos os Endpoints Implementados

### 1. **Buscar Todos os Exercícios**
```
GET /exercises/exercisedb/all?limit=20
```
- **Descrição**: Retorna todos os exercícios disponíveis na biblioteca
- **Parâmetros**:
  - `limit` (opcional): Limite de resultados (padrão: todos)
- **Resposta**: Lista completa de exercícios com conversão para formato interno

### 2. **Buscar Exercícios (Método Unificado)**
```
GET /exercises/exercisedb/search?search=nome&bodyPart=chest&equipment=dumbbell&target=biceps&limit=20
```
- **Descrição**: Busca exercícios com múltiplos filtros
- **Parâmetros**:
  - `search` (opcional): Buscar por nome do exercício
  - `bodyPart` (opcional): Filtrar por parte do corpo
  - `equipment` (opcional): Filtrar por equipamento
  - `target` (opcional): Filtrar por músculo alvo
  - `limit` (opcional): Limite de resultados (padrão: 20)
- **Prioridade**: name > bodyPart > equipment > target > all
- **Resposta**: Lista de exercícios filtrados

### 3. **Buscar Exercícios por Parte do Corpo**
```
GET /exercises/exercisedb/bodyPart/:bodyPart?limit=20
```
- **Descrição**: Retorna exercícios específicos para uma parte do corpo
- **Parâmetros**:
  - `bodyPart` (path): Parte do corpo (ex: chest, back, shoulders, legs, arms, waist, cardio, neck)
  - `limit` (opcional): Limite de resultados
- **Exemplo**: `/exercises/exercisedb/bodyPart/chest?limit=10`

### 4. **Buscar Exercícios por Equipamento**
```
GET /exercises/exercisedb/equipment/:equipment?limit=20
```
- **Descrição**: Retorna exercícios que utilizam um equipamento específico
- **Parâmetros**:
  - `equipment` (path): Equipamento (ex: dumbbell, barbell, body weight, cable, machine, kettlebell, resistance band, medicine ball, ez barbell, none)
  - `limit` (opcional): Limite de resultados
- **Exemplo**: `/exercises/exercisedb/equipment/dumbbell?limit=15`

### 5. **Buscar Exercícios por Músculo Alvo**
```
GET /exercises/exercisedb/target/:target?limit=20
```
- **Descrição**: Retorna exercícios que visam um músculo específico
- **Parâmetros**:
  - `target` (path): Músculo alvo (ex: biceps, triceps, pectorals, lats, quads, hamstrings, glutes, calves, abs, core, forearms, traps)
  - `limit` (opcional): Limite de resultados
- **Exemplo**: `/exercises/exercisedb/target/biceps?limit=10`

### 6. **Obter Detalhes de um Exercício**
```
GET /exercises/exercisedb/exercise/:id
```
- **Descrição**: Retorna informações completas de um exercício específico
- **Parâmetros**:
  - `id` (path): ID do exercício no ExerciseDB
- **Resposta**: Detalhes completos incluindo:
  - Informações básicas (nome, descrição)
  - Músculos alvo e secundários
  - Equipamento necessário
  - Nível de dificuldade
  - Categoria
  - GIF animado
  - Instruções (PT e EN)

### 7. **Listar Partes do Corpo Disponíveis**
```
GET /exercises/exercisedb/bodyParts
```
- **Descrição**: Retorna lista de todas as partes do corpo disponíveis
- **Resposta**: Array de strings com nomes das partes do corpo

### 8. **Listar Equipamentos Disponíveis**
```
GET /exercises/exercisedb/equipment
```
- **Descrição**: Retorna lista de todos os equipamentos disponíveis
- **Resposta**: Array de strings com nomes dos equipamentos

### 9. **Listar Músculos Alvo Disponíveis**
```
GET /exercises/exercisedb/targetMuscles
```
- **Descrição**: Retorna lista de todos os músculos alvo disponíveis
- **Resposta**: Array de strings com nomes dos músculos

### 10. **Importar Exercício**
```
POST /exercises/exercisedb/:exercisedbId/import
```
- **Descrição**: Importa um exercício do ExerciseDB para o banco de dados local
- **Parâmetros**:
  - `exercisedbId` (path): ID do exercício no ExerciseDB
- **Resposta**: Exercício criado no banco local

### 11. **Testar Conectividade**
```
GET /exercises/exercisedb/test
```
- **Descrição**: Testa a conexão com a API ExerciseDB
- **Resposta**: Status da conexão

---

## 📊 Estrutura de Dados Completa

### ExerciseDBExercise (Interface Completa)
```typescript
{
  id: string;                    // ID único do exercício
  name: string;                  // Nome do exercício
  bodyPart?: string;             // Parte do corpo (chest, back, shoulders, etc.)
  equipment?: string;            // Equipamento necessário
  gifUrl?: string;               // URL do GIF animado
  target?: string;               // Músculo alvo principal
  secondaryMuscles?: string[];   // Músculos secundários
  instructions?: string[];        // Instruções em inglês
  instructions_pt?: string[];    // Instruções em português
  description?: string;          // Descrição do exercício
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
  category?: 'strength' | 'cardio' | 'mobility' | 'balance' | 'stretching' | 'plyometrics' | 'rehabilitation';
}
```

### Resposta Convertida (Formato Interno)
```typescript
{
  name: string;                  // Nome traduzido
  description: string;           // Descrição completa (instruções)
  targetMuscles: string[];       // Músculos alvo (traduzidos)
  equipment: string;             // Equipamento (traduzido)
  level: 'iniciante' | 'intermediario' | 'avancado';
  videoUrl?: string;             // URL do GIF (usado como vídeo)
  images: string[];              // Array com GIF
  exercisedbId: string;          // ID original do ExerciseDB
  difficulty?: string;            // Dificuldade original
  category?: string;              // Categoria original
}
```

---

## 🌍 Traduções Implementadas

### Partes do Corpo
- `chest` → `Peitoral`
- `back` → `Costas`
- `shoulders` → `Ombros`
- `arms` → `Braços`
- `legs` → `Pernas`
- `cardio` → `Cardio`
- `waist` → `Cintura`
- `neck` → `Pescoço`

### Músculos
- `pectorals` → `Peitoral`
- `anterior deltoid` → `Deltóide anterior`
- `biceps` → `Bíceps`
- `triceps` → `Tríceps`
- `lats` → `Latíssimo do dorso`
- `traps` → `Trapézio`
- `quads` → `Quadríceps`
- `hamstrings` → `Isquiotibiais`
- `glutes` → `Glúteos`
- `calves` → `Panturrilhas`
- `abs` → `Abdominais`
- `core` → `Core`
- `forearms` → `Antebraços`

### Equipamentos
- `body weight` → `Peso corporal`
- `dumbbell` → `Halteres`
- `barbell` → `Barra`
- `cable` → `Cabo`
- `machine` → `Máquina`
- `kettlebell` → `Kettlebell`
- `resistance band` → `Faixa de resistência`
- `medicine ball` → `Bola medicinal`
- `ez barbell` → `Barra EZ`
- `none` → `Sem equipamento`

### Níveis de Dificuldade
- `beginner` → `iniciante`
- `intermediate` → `intermediario`
- `advanced` → `avancado`

---

## 🎯 Categorias de Exercícios

A API ExerciseDB suporta as seguintes categorias:
- **strength** - Força
- **cardio** - Cardio
- **mobility** - Mobilidade
- **balance** - Equilíbrio
- **stretching** - Alongamento
- **plyometrics** - Pliometria
- **rehabilitation** - Reabilitação

---

## 📝 Exemplos de Uso

### Buscar todos os exercícios de peito
```bash
GET /exercises/exercisedb/bodyPart/chest?limit=20
```

### Buscar exercícios com halteres
```bash
GET /exercises/exercisedb/equipment/dumbbell?limit=15
```

### Buscar exercícios para bíceps
```bash
GET /exercises/exercisedb/target/biceps?limit=10
```

### Buscar por nome
```bash
GET /exercises/exercisedb/search?search=bench%20press&limit=5
```

### Obter detalhes completos
```bash
GET /exercises/exercisedb/exercise/0001
```

### Importar exercício
```bash
POST /exercises/exercisedb/0001/import
```

---

## ⚙️ Configuração

### Variável de Ambiente
```env
EXERCISEDB_API_KEY=sua_chave_rapidapi_aqui
```

### Autenticação
A API requer autenticação via RapidAPI:
- **Header**: `X-RapidAPI-Key`
- **Header**: `X-RapidAPI-Host: exercisedb.p.rapidapi.com`

---

## 🔄 Fluxo de Conversão

1. **Busca na API ExerciseDB** → Retorna dados brutos
2. **Conversão Automática**:
   - Tradução de termos para português
   - Mapeamento de dificuldade
   - Conversão de instruções (PT quando disponível)
   - Extração de GIF como imagem/vídeo
3. **Formato Interno** → Pronto para uso no sistema

---

## 📈 Estatísticas da API

- **Total de Exercícios**: 11.000+
- **Vídeos**: 15.000+
- **Imagens**: 20.000+
- **GIFs Animados**: 5.000+
- **Idiomas Suportados**: Inglês e Português (instruções)

---

## 🚀 Funcionalidades Avançadas

### 1. Busca Inteligente
- Prioriza busca por nome quando fornecido
- Fallback automático para outros filtros
- Suporte a múltiplos filtros simultâneos

### 2. Tradução Automática
- Tradução de todos os termos para português
- Preservação de termos originais quando necessário
- Suporte a instruções em português quando disponível

### 3. Mapeamento de Dificuldade
- Usa `difficulty` quando disponível
- Infere dificuldade baseado em equipamento e músculos
- Converte para formato interno (iniciante/intermediario/avancado)

### 4. Tratamento de Erros
- Erros específicos por tipo de busca
- Mensagens em português
- Fallback gracioso quando API não responde

---

## 📚 Recursos Adicionais

- **Documentação Oficial**: https://edb-docs.up.railway.app/
- **GitHub**: https://github.com/ExerciseDB/exercisedb-api
- **RapidAPI**: https://rapidapi.com/justin-WFnsXH_t6/api/exercisedb

---

## ✅ Checklist de Implementação

- [x] Buscar todos os exercícios
- [x] Buscar por nome
- [x] Buscar por parte do corpo
- [x] Buscar por equipamento
- [x] Buscar por músculo alvo
- [x] Obter detalhes de um exercício
- [x] Listar partes do corpo
- [x] Listar equipamentos
- [x] Listar músculos alvo
- [x] Importar exercício
- [x] Testar conectividade
- [x] Traduções para português
- [x] Conversão de dificuldade
- [x] Suporte a GIFs animados
- [x] Instruções em português
- [x] Tratamento de erros
- [x] Documentação completa

---

**Todas as funcionalidades da API ExerciseDB foram implementadas e estão disponíveis para uso!** 🎉






