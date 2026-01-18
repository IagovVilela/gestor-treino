# Diagnóstico - Problema com GIFs não aparecendo

## Informações necessárias para diagnóstico

### 1. Logs do Backend ao Importar Exercício

Quando você importar um exercício, procure no console do backend por estas mensagens:

```
[ExerciseDBService] Exercício {id} encontrado:
[ExercisesController] Exercício do ExerciseDB:
[ExercisesController] Exercício convertido:
[ExercisesController] Importando exercício:
[ExercisesController] Exercício criado:
```

**Copie e cole TODAS essas mensagens aqui.**

### 2. Logs ao Abrir Página do Exercício

Quando você abrir a página de detalhes de um exercício, procure por:

```
[ExercisesService] findOne - images:
```

**Copie e cole essa mensagem aqui.**

### 3. Debug no Frontend

Na página do exercício, na aba "Imagem", há um box de debug que mostra:
```
Debug: images=[...], videoUrl=...
```

**Copie e cole exatamente o que aparece nesse debug.**

### 4. Verificar no Banco de Dados

Execute esta query no MySQL:

```sql
SELECT id, name, exercisedbId, videoUrl, images 
FROM Exercise 
WHERE name LIKE '%sumo%' OR name LIKE '%deadlift%'
LIMIT 5;
```

**Envie o resultado aqui.**

### 5. Teste de Importação Novo

1. Vá na biblioteca ExerciseDB
2. Busque por um exercício que você NUNCA importou antes (ex: "bench press")
3. Importe esse exercício
4. Copie TODOS os logs do backend durante a importação
5. Abra a página do exercício importado
6. Copie o debug do frontend

**Envie essas informações.**

---

## Checklist Rápido

- [ ] Backend está rodando?
- [ ] Chave da API ExerciseDB está configurada no `.env`?
- [ ] O exercício foi importado DEPOIS das correções?
- [ ] Você reiniciou o backend após as correções?

---

## Comandos Úteis

### Verificar se a chave da API está configurada:
```bash
cd backend
Get-Content .env | Select-String "EXERCISEDB"
```

### Ver logs do backend em tempo real:
- Olhe o terminal onde o backend está rodando
- Procure por mensagens que começam com `[ExerciseDBService]` ou `[ExercisesController]`






