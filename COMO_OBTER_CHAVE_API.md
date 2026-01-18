# Como Obter a Chave da API ExerciseDB

## 📋 Passo a Passo Completo

### 1. Acessar o RapidAPI

1. Abra seu navegador e acesse: **https://rapidapi.com/**
2. Se você já tem uma conta, faça login. Caso contrário, clique em **"Sign Up"** para criar uma conta gratuita.

### 2. Buscar a API ExerciseDB

1. No campo de busca do RapidAPI, digite: **"ExerciseDB"** ou **"exercisedb"**
2. Clique no resultado: **"ExerciseDB"** (por justin-WFnsXH_t6)
3. Ou acesse diretamente: **https://rapidapi.com/justin-WFnsXH_t6/api/exercisedb**

### 3. Inscrever-se na API

1. Na página da API ExerciseDB, você verá um botão **"Subscribe to Test"** ou **"Subscribe"**
2. Clique nele para ver os planos disponíveis
3. **Plano Básico (Gratuito)** geralmente inclui:
   - 500 requisições por mês
   - Sem custo
   - Ideal para testes e desenvolvimento

### 4. Obter a Chave da API

Após se inscrever:

1. Vá para a seção **"Endpoints"** ou **"Code Snippets"**
2. Você verá um exemplo de código com a chave
3. Procure por **"X-RapidAPI-Key"** no código de exemplo
4. **OU** vá para **"My Apps"** → Selecione seu app → Copie a chave

**A chave terá este formato:**
```
abc123def456ghi789jkl012mno345pqr678stu901vwx234yz
```

### 5. Configurar no Projeto

1. Abra o arquivo `backend/.env` (ou crie se não existir)
2. Adicione a linha:
   ```env
   EXERCISEDB_API_KEY=sua_chave_aqui
   ```
3. **Substitua** `sua_chave_aqui` pela chave que você copiou
4. Salve o arquivo

### 6. Reiniciar o Backend

Após adicionar a chave:

```bash
cd backend
npm run start:dev
```

---

## 🔍 Onde Encontrar a Chave no RapidAPI

### Método 1: Pela Página da API
1. Acesse a página da API ExerciseDB
2. Role até a seção **"Code Snippets"**
3. Selecione **"Node.js"** ou **"Axios"**
4. A chave aparecerá no código de exemplo:
   ```javascript
   headers: {
     'X-RapidAPI-Key': 'SUA_CHAVE_AQUI',
     'X-RapidAPI-Host': 'exercisedb.p.rapidapi.com'
   }
   ```

### Método 2: Pelo Dashboard
1. Clique no seu **perfil** (canto superior direito)
2. Vá em **"My Apps"** ou **"Dashboard"**
3. Selecione seu app (ou crie um novo)
4. Copie a **"X-RapidAPI-Key"**

### Método 3: Pelo Header da Requisição
1. Na página da API, vá em **"Endpoints"**
2. Clique em qualquer endpoint
3. No exemplo de requisição, a chave aparecerá no header

---

## ⚠️ Importante

### Segurança
- **NUNCA** compartilhe sua chave da API publicamente
- **NUNCA** faça commit da chave no Git
- Adicione `.env` ao `.gitignore` se ainda não estiver

### Limites do Plano Gratuito
- **500 requisições por mês** (geralmente)
- Se precisar de mais, considere um plano pago
- Monitore seu uso no dashboard do RapidAPI

### Verificar se Está Funcionando

Após configurar, teste a conexão:

```bash
# No frontend, acesse:
GET /exercises/exercisedb/test
```

Ou use o Swagger:
1. Acesse: `http://localhost:3001/api` (se o Swagger estiver configurado)
2. Vá em **"exercises"**
3. Teste o endpoint `/exercises/exercisedb/test`

---

## 🆘 Problemas Comuns

### Erro: "Invalid API Key"
- Verifique se copiou a chave completa (sem espaços)
- Certifique-se de que a chave está no arquivo `.env`
- Reinicie o backend após adicionar a chave

### Erro: "Quota Exceeded"
- Você atingiu o limite do plano gratuito
- Aguarde o próximo mês ou faça upgrade do plano

### Erro: "API Key Not Found"
- Verifique se está usando a chave correta
- Certifique-se de que se inscreveu na API ExerciseDB
- Tente gerar uma nova chave no dashboard

---

## 📞 Links Úteis

- **RapidAPI**: https://rapidapi.com/
- **API ExerciseDB**: https://rapidapi.com/justin-WFnsXH_t6/api/exercisedb
- **Documentação ExerciseDB**: https://edb-docs.up.railway.app/
- **Dashboard RapidAPI**: https://rapidapi.com/developer/dashboard

---

## ✅ Checklist

- [ ] Criar conta no RapidAPI
- [ ] Buscar API ExerciseDB
- [ ] Inscrever-se no plano (gratuito ou pago)
- [ ] Copiar a chave da API
- [ ] Adicionar no arquivo `backend/.env`
- [ ] Reiniciar o backend
- [ ] Testar a conexão

---

**Pronto! Agora você tem acesso completo à API ExerciseDB com mais de 11.000 exercícios!** 🎉






