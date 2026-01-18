# Configuração da API ExerciseDB

## O que foi feito

A API wger foi substituída pela **ExerciseDB API**, que oferece:
- ✅ Mais de 11.000 exercícios completos
- ✅ Descrições detalhadas e instruções passo a passo
- ✅ GIFs animados de execução para cada exercício
- ✅ Informações completas sobre músculos, equipamentos e níveis

## Configuração Necessária

### 1. Obter Chave da API

1. Acesse: https://rapidapi.com/justin-WFnsXH_t6/api/exercisedb
2. Crie uma conta ou faça login
3. Assine o plano (há um plano gratuito disponível)
4. Copie sua chave da API (X-RapidAPI-Key)

### 2. Configurar no Backend

Adicione a chave da API no arquivo `.env` do backend:

```env
EXERCISEDB_API_KEY=sua_chave_aqui
```

### 3. Reiniciar o Backend

Após adicionar a chave, reinicie o servidor backend:

```bash
cd backend
npm run start:dev
```

## Endpoints Disponíveis

### Buscar Exercícios
- `GET /exercises/exercisedb/search?search=nome&limit=20`
- `GET /exercises/exercisedb/search?bodyPart=chest&limit=20`
- `GET /exercises/exercisedb/search?equipment=dumbbell&limit=20`
- `GET /exercises/exercisedb/search?target=biceps&limit=20`

### Detalhes de um Exercício
- `GET /exercises/exercisedb/:id`

### Importar Exercício
- `POST /exercises/exercisedb/:id/import`

### Listas Disponíveis
- `GET /exercises/exercisedb/bodyParts` - Partes do corpo
- `GET /exercises/exercisedb/equipment` - Equipamentos
- `GET /exercises/exercisedb/targetMuscles` - Músculos alvo

## Diferenças da API Anterior

### ExerciseDB vs wger

| Recurso | ExerciseDB | wger |
|---------|-----------|------|
| Quantidade de exercícios | 11.000+ | ~1.000 |
| Descrições | Completas | Incompletas |
| Imagens/GIFs | ✅ GIFs animados | ❌ Poucas imagens |
| Vídeos | ✅ GIFs animados | ❌ Sem vídeos |
| Instruções | ✅ Passo a passo | ❌ Incompletas |
| Tradução PT | ✅ Suportado | ⚠️ Limitado |

## Como Usar

1. Acesse `/exercises` no frontend
2. Clique na aba "Biblioteca ExerciseDB"
3. Digite o nome de um exercício (ex: "bench press", "squat")
4. Clique em "Importar Exercício" para adicionar ao seu banco

## Notas Importantes

- A API ExerciseDB requer autenticação via RapidAPI
- O plano gratuito tem limites de requisições (verifique no site)
- Os GIFs são carregados diretamente da API ExerciseDB
- As descrições são traduzidas automaticamente para português quando disponível






