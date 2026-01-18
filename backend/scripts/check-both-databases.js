const { PrismaClient } = require('@prisma/client');

async function checkBothDatabases() {
  console.log('🔍 Verificando ambos os bancos de dados...\n');
  
  // Banco 1: gestor_treino (o que deveria estar sendo usado)
  console.log('📊 BANCO 1: gestor_treino');
  console.log('='.repeat(50));
  
  const prisma1 = new PrismaClient({
    datasources: {
      db: {
        url: 'mysql://root:@localhost:3306/gestor_treino',
      },
    },
  });
  
  try {
    await prisma1.$connect();
    const userCount1 = await prisma1.user.count();
    console.log(`✅ Conectado ao gestor_treino`);
    console.log(`👥 Total de usuários: ${userCount1}`);
    
    if (userCount1 > 0) {
      const users1 = await prisma1.user.findMany({
        select: {
          email: true,
          name: true,
          role: true,
        },
      });
      users1.forEach((u, i) => {
        console.log(`   ${i + 1}. ${u.name} (${u.email}) - ${u.role}`);
      });
    }
  } catch (error) {
    console.log(`❌ Erro: ${error.message}`);
  } finally {
    await prisma1.$disconnect();
  }
  
  console.log('\n');
  
  // Banco 2: gestao_gastos (o outro projeto)
  console.log('📊 BANCO 2: gestao_gastos');
  console.log('='.repeat(50));
  
  const prisma2 = new PrismaClient({
    datasources: {
      db: {
        url: 'mysql://root:@localhost:3306/gestao_gastos',
      },
    },
  });
  
  try {
    await prisma2.$connect();
    
    // Verificar se existe tabela User
    const tables = await prisma2.$queryRaw`
      SHOW TABLES LIKE 'User'
    `;
    
    if (tables.length > 0) {
      const userCount2 = await prisma2.user.count();
      console.log(`✅ Conectado ao gestao_gastos`);
      console.log(`👥 Total de usuários: ${userCount2}`);
      
      if (userCount2 > 0) {
        const users2 = await prisma2.user.findMany({
          select: {
            email: true,
            name: true,
            role: true,
          },
        });
        users2.forEach((u, i) => {
          console.log(`   ${i + 1}. ${u.name} (${u.email}) - ${u.role || 'N/A'}`);
        });
      }
    } else {
      console.log('ℹ️  Tabela User não existe neste banco');
    }
  } catch (error) {
    if (error.message.includes('does not exist')) {
      console.log('ℹ️  Banco gestao_gastos não existe ou não tem tabela User');
    } else {
      console.log(`❌ Erro: ${error.message}`);
    }
  } finally {
    await prisma2.$disconnect();
  }
  
  console.log('\n');
  console.log('📝 CONCLUSÃO:');
  console.log('O sistema está configurado para usar: gestor_treino');
  console.log('Verifique se o Prisma Client foi gerado corretamente.');
}

checkBothDatabases();








