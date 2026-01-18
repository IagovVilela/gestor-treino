# Como Obter a Chave da API do YouTube

Para que a funcionalidade de busca de vídeos do YouTube funcione, você precisa de uma chave da API do YouTube Data API v3.

## Passo a Passo

### 1. Acesse o Google Cloud Console

1. Acesse: https://console.cloud.google.com/
2. Faça login com sua conta Google
3. Crie um novo projeto ou selecione um projeto existente

### 2. Ative a YouTube Data API v3

1. No menu lateral, vá em **APIs & Services** > **Library** (Biblioteca)
2. Procure por "YouTube Data API v3"
3. Clique em **Enable** (Ativar)

### 3. Crie uma Credencial (API Key)

1. Vá em **APIs & Services** > **Credentials** (Credenciais)
2. Clique em **+ CREATE CREDENTIALS** > **API Key**
3. Uma chave será gerada automaticamente
4. **IMPORTANTE**: Clique em **Restrict Key** (Restringir Chave) para segurança:
   - Em **API restrictions**, selecione "Restrict key"
   - Escolha "YouTube Data API v3"
   - Clique em **Save**

### 4. Configure a Chave no Backend

1. Abra o arquivo `.env` na pasta `backend/`
2. Adicione a seguinte linha:

```env
YOUTUBE_API_KEY=sua_chave_aqui
```

3. Reinicie o servidor backend

## Limites da API

- **Quota gratuita**: 10.000 unidades por dia
- Cada busca de vídeo consome aproximadamente 100 unidades
- Isso permite cerca de 100 buscas por dia na versão gratuita

## Teste

Após configurar, teste acessando um exercício e clicando no botão "Assistir Vídeo no YouTube". O sistema buscará automaticamente o vídeo mais popular relacionado ao exercício.

## Nota de Segurança

⚠️ **NUNCA** compartilhe sua chave da API publicamente ou faça commit dela no Git. Sempre use variáveis de ambiente.






