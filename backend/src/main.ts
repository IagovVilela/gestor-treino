import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { existsSync, mkdirSync } from 'fs';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  
  // Configurar arquivos estáticos para servir uploads
  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/uploads',
  });
  
  // Garantir que os diretórios de upload existam
  const uploadDirs = [
    join(__dirname, '..', 'uploads', 'videos'),
    join(__dirname, '..', 'uploads', 'evolution-photos'),
  ];
  
  uploadDirs.forEach((dir) => {
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
  });

  // CORS Configuration
  app.enableCors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
  });

  // Global Validation Pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Swagger Configuration
  const config = new DocumentBuilder()
    .setTitle('Sistema de Gestão de Treinos API')
    .setDescription(`
      API completa para gestão de treinos, dietas e evolução física.
      
      ## Funcionalidades Principais
      
      - ✅ Autenticação JWT (Access Token + Refresh Token)
      - ✅ Gestão de usuários e perfis (Admin, Personal Trainer, Aluno)
      - ✅ Biblioteca de exercícios inteligente (similares, substituições, contraindicações)
      - ✅ Criação e gestão de treinos
      - ✅ Sistema nutricional dinâmico (motor por gramas, simulação, aderência)
      - ✅ Evolução física visual (peso, medidas, fotos, cargas)
      - ✅ Comunicação em tempo real (chat e comentários)
      - ✅ Notificações automáticas (cron jobs)
      - ✅ Dashboards com dados reais e gráficos interativos
      
      ## Autenticação
      
      A maioria dos endpoints requer autenticação JWT. Use o botão "Authorize" abaixo para inserir seu token.
      
      **Fluxo de Autenticação:**
      1. Faça login em \`POST /auth/login\` para obter tokens
      2. Use o \`accessToken\` no header \`Authorization: Bearer <token>\`
      3. Quando o token expirar, use \`POST /auth/refresh\` com o \`refreshToken\`
      
      ## Roles e Permissões
      
      - **ADMIN**: Acesso total ao sistema
      - **PERSONAL**: Gerencia alunos, cria treinos e dietas
      - **ALUNO**: Acesso aos próprios dados, executa treinos
      
      ## WebSocket
      
      O sistema possui endpoints WebSocket para comunicação em tempo real:
      - \`/messages\` - Chat em tempo real
      - \`/notifications\` - Notificações em tempo real
      
      ## Notificações Automáticas
      
      O sistema cria notificações automaticamente via cron jobs:
      - **6h da manhã**: Treino do dia
      - **A cada hora**: Lembretes de refeições (30min antes)
      - **A cada 4 horas**: Feedbacks pendentes
      - **8h da manhã**: Alertas nutricionais
      
      ## Documentação Completa
      
      Para mais informações, consulte:
      - README.md principal
      - backend/README.md
      - frontend/README.md
      - ARCHITECTURE.md
    `)
    .setVersion('1.0.0')
    .setContact('Sistema de Gestão de Treinos', '', 'support@gestor-treino.com')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Enter JWT token (obtido em POST /auth/login)',
        in: 'header',
      },
      'JWT-auth',
    )
    .addTag('auth', 'Autenticação e autorização - Login, registro, refresh token')
    .addTag('users', 'Gestão de usuários - Perfis, atividades, dashboards')
    .addTag('students', 'Perfis de alunos - Lesões, restrições, preferências')
    .addTag('exercises', 'Biblioteca de exercícios - CRUD, similares, substituições, ExerciseDB')
    .addTag('workouts', 'Gestão de treinos - Criação, execução, feedback, histórico')
    .addTag('foods', 'Alimentos - CRUD, busca, cálculo de macros')
    .addTag('nutrition-plans', 'Planos nutricionais - Criação, visualização, análise')
    .addTag('food-consumption', 'Registro de consumo - Consumo diário, aderência')
    .addTag('nutrition-adherence', 'Aderência nutricional - Cálculo, alertas, análise')
    .addTag('evolution', 'Evolução física - Peso, medidas, fotos, cargas, gráficos')
    .addTag('messages', 'Mensagens - Chat em tempo real, conversas')
    .addTag('comments', 'Comentários - Comentários em exercícios, treinos, dietas')
    .addTag('notifications', 'Notificações - Listar, marcar como lida, contador')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  const port = process.env.PORT || 3001;
  await app.listen(port);

  console.log(`🚀 Application is running on: http://localhost:${port}`);
  console.log(`📚 Swagger documentation: http://localhost:${port}/api`);
}

bootstrap();



