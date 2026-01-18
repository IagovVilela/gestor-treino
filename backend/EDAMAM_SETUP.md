# API de Busca de Alimentos - USDA FoodData Central

## ✅ API GRATUITA (requer API key gratuita)

O sistema utiliza a **USDA FoodData Central API**, que é:
- **100% gratuita** - sem custos
- **API key gratuita** - requer cadastro simples (gratuito) para obter a chave
- **Sem limites de requisições** - use à vontade
- **Base de dados oficial** do Departamento de Agricultura dos EUA
- **Milhares de alimentos** com dados nutricionais completos

## O que é a USDA FoodData Central?

A USDA FoodData Central é a base de dados nutricional oficial do governo dos EUA, contendo informações detalhadas sobre milhares de alimentos, incluindo:
- Alimentos genéricos (arroz, feijão, frutas, etc.)
- Produtos de marcas comerciais
- Dados nutricionais completos (calorias, macros, micronutrientes)

## Como funciona

Quando um usuário busca um alimento:
1. O sistema consulta a API USDA FoodData Central
2. Retorna resultados formatados no padrão do sistema
3. Se não encontrar na API, busca no banco de dados local
4. Os resultados são formatados no mesmo padrão, independente da fonte

## Exemplo de uso

Ao buscar "arroz" na página de simulação nutricional:
- O sistema consulta a API USDA
- Retorna uma lista de alimentos relacionados
- Cada alimento vem com valores nutricionais por 100g
- O usuário pode selecionar e simular o impacto nas metas

## Configuração

### Como obter a API key (gratuita)

1. Acesse: https://fdc.nal.usda.gov/api-key-signup/
2. Preencha o formulário simples (nome, email)
3. Você receberá a API key por email (geralmente imediatamente)
4. Adicione no arquivo `.env` do backend:

```env
USDA_API_KEY=sua_api_key_aqui
```

### Passos

1. ✅ Criar conta gratuita (1 minuto)
2. ✅ Obter API key por email
3. ✅ Adicionar no `.env`
4. ✅ Pronto! A busca funcionará automaticamente

## Vantagens

✅ **Completamente gratuita** - sem custos ocultos  
✅ **Sem limites** - use quantas vezes precisar  
✅ **Dados confiáveis** - base oficial do governo  
✅ **Funciona imediatamente** - sem configuração  
✅ **Milhares de alimentos** - base de dados extensa  

## Nota

A API USDA é focada em alimentos dos EUA, mas inclui muitos alimentos genéricos que são universais (arroz, feijão, frutas, etc.). Para alimentos específicos do Brasil, você pode adicionar manualmente no banco de dados local através da interface de administração.

