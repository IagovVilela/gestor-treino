const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient({
  log: ['query', 'info', 'warn', 'error'],
});

async function verifyConnection() {
  try {
    console.log('🔍 Verificando conexão com o banco de dados...\n');
    
    // Conectar
    await prisma.$connect();
    console.log('✅ Conectado ao banco de dados\n');
    
    // Obter informações do banco
    const dbInfo = await prisma.$queryRaw`
      SELECT DATABASE() as current_database,
             USER() as current_user_name,
             @@hostname as hostname,
             @@port as port
    `;
    
    console.log('📊 Informações da Conexão:');
    const info = dbInfo[0];
    console.log(`   Banco de dados: ${info.current_database || 'N/A'}`);
    console.log(`   Usuário: ${info.current_user_name || 'N/A'}`);
    console.log(`   Hostname: ${info.hostname || 'N/A'}`);
    console.log(`   Porta: ${String(info.port || 'N/A')}`);
    console.log('');
    
    // Verificar variável de ambiente
    const dbUrl = process.env.DATABASE_URL;
    if (dbUrl) {
      // Ocultar senha se existir
      const safeUrl = dbUrl.replace(/:([^:@]+)@/, ':****@');
      console.log('🔗 DATABASE_URL configurado:');
      console.log(`   ${safeUrl}\n`);
    } else {
      console.log('⚠️  DATABASE_URL não encontrado nas variáveis de ambiente\n');
    }
    
    // Listar todos os bancos disponíveis
    console.log('📚 Bancos de dados disponíveis:');
    const databases = await prisma.$queryRaw`
      SHOW DATABASES
    `;
    databases.forEach((db) => {
      const dbName = Object.values(db)[0];
      const marker = dbName === 'gestor_treino' ? ' 👈 (usado pelo sistema)' : '';
      console.log(`   - ${dbName}${marker}`);
    });
    console.log('');
    
    // Verificar tabelas no banco atual
    console.log('📋 Tabelas no banco atual:');
    const tables = await prisma.$queryRaw`
      SHOW TABLES
    `;
    if (tables.length > 0) {
      tables.forEach((table) => {
        const tableName = Object.values(table)[0];
        console.log(`   - ${tableName}`);
      });
    } else {
      console.log('   (nenhuma tabela encontrada)');
    }
    console.log('');
    
    // Contar usuários
    try {
      const userCount = await prisma.user.count();
      console.log(`👥 Total de usuários: ${userCount}`);
      
      if (userCount > 0) {
        const users = await prisma.user.findMany({
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
            createdAt: true,
          },
          take: 5,
        });
        
        console.log('\n📝 Usuários encontrados:');
        users.forEach((user, index) => {
          console.log(`   ${index + 1}. ${user.name} (${user.email})`);
        });
        
        if (userCount > 5) {
          console.log(`   ... e mais ${userCount - 5} usuário(s)`);
        }
      }
    } catch (error) {
      console.log('⚠️  Não foi possível contar usuários (tabela pode não existir)');
    }
    
  } catch (error) {
    console.error('❌ Erro ao verificar conexão:', error.message);
    console.error('\nDetalhes:', error);
  } finally {
    await prisma.$disconnect();
    console.log('\n✅ Desconectado do banco de dados');
  }
}

verifyConnection();

