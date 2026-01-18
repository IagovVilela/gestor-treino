# 🚀 Guia Rápido de Inicialização

## Iniciar Tudo (Método Mais Fácil)

Execute na raiz do projeto:

```powershell
.\start.ps1
```

Este script faz tudo automaticamente:
- ✅ Verifica MySQL local (porta 3306)
- ✅ Limpa processos anteriores nas portas
- ✅ Verifica e instala dependências automaticamente
- ✅ Gera Prisma Client se necessário
- ✅ Cria .env.local do frontend se não existir
- ✅ Inicia Backend em janela separada (porta 3001)
- ✅ Inicia Frontend em janela separada (porta 3000)
- ✅ Verifica se as portas estão respondendo
- ✅ Mostra status final dos servidores

## URLs Após Iniciar

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Swagger (Documentação)**: http://localhost:3001/api
- **MySQL**: localhost:3306

## Parar Tudo

```powershell
.\stop.ps1
```

Este script:
- ✅ Para processos por PID (se salvos)
- ✅ Para processos nas portas 3000 e 3001
- ✅ Limpa arquivos temporários (.pid)

## Primeira Execução

Na primeira vez, você pode precisar:

1. **Criar arquivo .env no backend**:
   ```powershell
   cd backend
   copy .env.example .env
   # Edite o .env se necessário
   ```

2. **Criar arquivo .env.local no frontend**:
   ```powershell
   cd frontend
   copy .env.example .env.local
   # Edite o .env.local se necessário
   ```

3. **Executar migrations** (se necessário):
   ```powershell
   cd backend
   npx prisma migrate dev
   ```

## Problemas Comuns

### MySQL não está rodando
- Verifique se MySQL está instalado
- Inicie o serviço MySQL no Windows: `Start-Service -Name MySQL80`
- No Linux: `sudo systemctl start mysql`
- Veja `MYSQL_SETUP.md` para mais detalhes

### Porta já em uso
- Backend (3001): Feche outros processos na porta 3001
- Frontend (3000): Feche outros processos na porta 3000
- MySQL (3306): Pare outros containers MySQL

### Erro de conexão com banco
- Verifique se MySQL está rodando localmente
- Verifique DATABASE_URL no .env do backend
- Certifique-se de que o banco `gestor_treino` foi criado
- Veja `MYSQL_SETUP.md` para instruções completas

## Como Funciona

O script `start.ps1` abre **janelas PowerShell separadas** para cada servidor:
- Uma janela para o Backend (logs do NestJS)
- Uma janela para o Frontend (logs do Next.js)
- A janela principal mostra o progresso e pode ser fechada após iniciar

**Vantagens:**
- Logs organizados por servidor
- Fácil identificar erros
- Servidores continuam rodando mesmo se fechar a janela principal
- Hot reload funciona normalmente

