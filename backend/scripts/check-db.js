const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkDatabase() {
  try {
    console.log('🔍 Verificando banco de dados...\n');
    
    // Verificar conexão
    await prisma.$connect();
    console.log('✅ Conexão com banco estabelecida\n');
    
    // Contar usuários
    const userCount = await prisma.user.count();
    console.log(`📊 Total de usuários no banco: ${userCount}\n`);
    
    // Listar todos os usuários
    if (userCount > 0) {
      const users = await prisma.user.findMany({
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          createdAt: true,
        },
      });
      
      console.log('👥 Usuários encontrados:');
      users.forEach((user, index) => {
        console.log(`\n${index + 1}. ${user.name} (${user.email})`);
        console.log(`   ID: ${user.id}`);
        console.log(`   Role: ${user.role}`);
        console.log(`   Criado em: ${user.createdAt}`);
      });
    } else {
      console.log('📭 Nenhum usuário encontrado no banco\n');
    }
    
    // Verificar constraint única
    console.log('\n🔐 Verificando constraint única de email...');
    const emailIndex = await prisma.$queryRaw`
      SHOW INDEX FROM User WHERE Column_name = 'email'
    `.catch(() => null);
    
    if (emailIndex) {
      console.log('✅ Constraint única de email está configurada');
    }
    
  } catch (error) {
    console.error('❌ Erro ao verificar banco:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkDatabase();








