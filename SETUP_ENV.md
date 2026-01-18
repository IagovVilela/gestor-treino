# Configuração de Variáveis de Ambiente

## Backend (.env)

O script `start.ps1` cria automaticamente o arquivo `backend/.env` se ele não existir.

**IMPORTANTE**: Após a criação automática, você DEVE editar o arquivo e configurar:

1. **DATABASE_URL** - Com sua senha do MySQL
2. Verificar se os JWT secrets foram gerados (já são gerados automaticamente)

### Conteúdo do arquivo .env:

```env
# Database
DATABASE_URL="mysql://root:sua_senha@localhost:3306/gestor_treino"

# JWT
JWT_SECRET="your-super-secret-jwt-key-change-in-production-min-32-chars"
JWT_REFRESH_SECRET="your-super-secret-refresh-jwt-key-change-in-production-min-32-chars"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="7d"

# Server
PORT=3001
NODE_ENV=development

# CORS
CORS_ORIGIN="http://localhost:3000"
```

### Configurar DATABASE_URL (OBRIGATÓRIO)

**⚠️ ATENÇÃO**: O script cria o .env com DATABASE_URL sem senha. Você DEVE editar e adicionar sua senha!

**Se usar root sem senha:**
```env
DATABASE_URL="mysql://root@localhost:3306/gestor_treino"
```

**Se usar root com senha (mais comum):**
```env
DATABASE_URL="mysql://root:SUA_SENHA_AQUI@localhost:3306/gestor_treino"
```

**Se usar usuário específico:**
```env
DATABASE_URL="mysql://gestor_user:gestor_password@localhost:3306/gestor_treino"
```

**Como editar:**
1. Abra o arquivo: `backend\.env`
2. Encontre a linha: `DATABASE_URL="mysql://root:@localhost:3306/gestor_treino"`
3. Adicione sua senha: `DATABASE_URL="mysql://root:SUA_SENHA@localhost:3306/gestor_treino"`
4. Salve o arquivo

### Configurar JWT Secrets

**IMPORTANTE**: Altere os valores de `JWT_SECRET` e `JWT_REFRESH_SECRET` para valores seguros e únicos!

Gere secrets seguros:
```powershell
# PowerShell
-join ((65..90) + (97..122) + (48..57) | Get-Random -Count 64 | ForEach-Object {[char]$_})
```

Ou use um gerador online de senhas seguras (mínimo 32 caracteres).

## Frontend (.env.local)

Crie o arquivo `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

## Verificação

Após criar os arquivos, execute:

```powershell
.\start.ps1
```

O script deve funcionar sem erros de variáveis de ambiente.

