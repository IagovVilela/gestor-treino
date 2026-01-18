# Configuração do MySQL Local

Este projeto usa MySQL instalado localmente (não via Docker).

## Pré-requisitos

1. MySQL 8.0+ instalado e rodando localmente
2. MySQL configurado na porta padrão (3306)

## Configuração

### 1. Criar o Banco de Dados

Execute no MySQL:

```sql
CREATE DATABASE gestor_treino CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Criar Usuário (Opcional)

Se quiser criar um usuário específico:

```sql
CREATE USER 'gestor_user'@'localhost' IDENTIFIED BY 'gestor_password';
GRANT ALL PRIVILEGES ON gestor_treino.* TO 'gestor_user'@'localhost';
FLUSH PRIVILEGES;
```

Ou use o usuário root:

```sql
-- Usar root (não recomendado para produção)
-- Apenas configure a senha no .env
```

### 3. Configurar .env do Backend

Edite `backend/.env`:

```env
# Para usar usuário específico
DATABASE_URL="mysql://gestor_user:gestor_password@localhost:3306/gestor_treino"

# Ou para usar root
DATABASE_URL="mysql://root:sua_senha_root@localhost:3306/gestor_treino"
```

### 4. Verificar Conexão

Execute no backend:

```bash
cd backend
npx prisma db push
```

Se der erro de conexão, verifique:
- MySQL está rodando: `mysql -u root -p`
- Porta 3306 está aberta
- Usuário e senha estão corretos no .env
- Banco de dados foi criado

## Iniciar MySQL (Windows)

Se MySQL não estiver rodando como serviço:

```powershell
# Verificar se está rodando
Get-Service -Name MySQL*

# Iniciar serviço
Start-Service -Name MySQL80
# (ou o nome do seu serviço MySQL)
```

## Iniciar MySQL (Linux/Mac)

```bash
# Verificar status
sudo systemctl status mysql

# Iniciar
sudo systemctl start mysql

# Habilitar no boot
sudo systemctl enable mysql
```

## Troubleshooting

### Erro: "Can't connect to MySQL server"
- Verifique se MySQL está rodando
- Verifique a porta (padrão: 3306)
- Verifique firewall

### Erro: "Access denied"
- Verifique usuário e senha no .env
- Verifique se o usuário tem permissões no banco

### Erro: "Unknown database"
- Execute: `CREATE DATABASE gestor_treino;`
- Ou ajuste o nome do banco no .env








