# Sistema de Tradução com Múltiplas APIs

## Visão Geral

O sistema de tradução foi implementado com suporte a **múltiplas APIs** que funcionam em conjunto com **fallback automático**. Quando uma API atinge seu limite diário, o sistema automaticamente tenta a próxima API disponível.

## APIs Configuradas

### 1. MyMemory Translation API
- **Limite**: 100 traduções/dia (gratuito)
- **Status**: Sempre disponível
- **URL**: `https://api.mymemory.translated.net/get`
- **Prioridade**: 1 (primeira a ser tentada)

### 2. LibreTranslate
- **Limite**: Variável (gratuito, mas pode ter limites)
- **Status**: Sempre disponível
- **URL**: `https://translate.argosopentech.com/translate`
- **Prioridade**: 2 (fallback quando MyMemory atinge limite)

### 3. Google Translate (Proxy)
- **Limite**: Alto (gratuito, via API não oficial)
- **Status**: Sempre disponível
- **URL**: `https://translate.googleapis.com/translate_a/single`
- **Prioridade**: 3 (fallback quando outras APIs atingem limite)

## Como Funciona

1. **Tentativa Sequencial**: O sistema tenta traduzir usando a primeira API (MyMemory)
2. **Detecção de Limite**: Se a API retornar erro 429 (limite excedido), o sistema automaticamente tenta a próxima API
3. **Fallback Automático**: Se todas as APIs falharem, o sistema usa tradução manual como último recurso
4. **Validação**: Cada tradução é validada para garantir qualidade antes de ser aceita

## Fluxo de Tradução

```
Texto para traduzir
    ↓
Tentar MyMemory
    ↓
Sucesso? → Retornar tradução
    ↓
Erro 429/400? → Tentar LibreTranslate
    ↓
Sucesso? → Retornar tradução
    ↓
Erro 429/400? → Tentar Google Translate
    ↓
Sucesso? → Retornar tradução
    ↓
Falhou? → Usar tradução manual
    ↓
Retornar resultado
```

## Vantagens

✅ **Maior disponibilidade**: Se uma API atingir limite, outra assume automaticamente
✅ **Sem interrupções**: O sistema continua funcionando mesmo quando uma API está esgotada
✅ **Gratuito**: Todas as APIs usadas são gratuitas
✅ **Transparente**: O usuário não percebe qual API está sendo usada

## Logs

O sistema registra qual API foi usada em cada tradução:

```
[TranslationService] Tentando traduzir com MyMemory...
[TranslationService] ✅ Tradução bem-sucedida com MyMemory!
```

Ou em caso de fallback:

```
[TranslationService] ⚠️ MyMemory atingiu limite (429), tentando próximo provider...
[TranslationService] Tentando traduzir com LibreTranslate...
[TranslationService] ⚠️ LibreTranslate atingiu limite (429), tentando próximo provider...
[TranslationService] Tentando traduzir com GoogleTranslate (Proxy)...
[TranslationService] ✅ Tradução bem-sucedida com GoogleTranslate (Proxy)!
```

## Adicionar Novas APIs

Para adicionar uma nova API de tradução:

1. Criar uma classe que implementa `TranslationProvider`:

```typescript
class NovaAPIProvider implements TranslationProvider {
  name = 'NovaAPI';
  private readonly baseUrl = 'https://api.nova.com/translate';

  isAvailable(): boolean {
    return true;
  }

  async translate(text: string): Promise<string> {
    // Implementar chamada à API
    const response = await axios.post(this.baseUrl, { ... });
    return response.data.translatedText;
  }
}
```

2. Adicionar ao array de providers em `TranslationService`:

```typescript
this.providers = [
  new MyMemoryProvider(),
  new LibreTranslateProvider(),
  new GoogleTranslateProvider(),
  new NovaAPIProvider(), // Nova API
];
```

## Notas Importantes

- As APIs são tentadas na ordem em que aparecem no array `providers`
- Se uma API retornar erro 429, o sistema automaticamente tenta a próxima
- O sistema valida cada tradução antes de aceitá-la
- Se todas as APIs falharem, o sistema usa tradução manual como fallback

