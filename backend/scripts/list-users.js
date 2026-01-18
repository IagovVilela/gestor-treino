const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function listUsers() {
  try {
    console.log('🔍 Listando usuários cadastrados...\n');
    
    // Contar usuários
    const userCount = await prisma.user.count();
    console.log(`📊 Total de usuários: ${userCount}\n`);
    
    if (userCount === 0) {
      console.log('❌ Nenhum usuário encontrado no banco de dados.\n');
      return;
    }
    
    // Listar todos os usuários com todos os campos
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        password: true, // Vamos mostrar apenas se tem senha (não a senha em si)
        createdAt: true,
        updatedAt: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    
    console.log('👥 USUÁRIOS CADASTRADOS:');
    console.log('='.repeat(80));
    
    users.forEach((user, index) => {
      console.log(`\n${index + 1}. ${user.name}`);
      console.log(`   📧 Email: ${user.email}`);
      console.log(`   🆔 ID: ${user.id}`);
      console.log(`   👤 Role: ${user.role}`);
      console.log(`   🔐 Senha: ${user.password ? '*** (hash bcrypt)' : 'NÃO DEFINIDA'}`);
      console.log(`   📅 Criado em: ${user.createdAt}`);
      console.log(`   🔄 Atualizado em: ${user.updatedAt}`);
    });
    
    console.log('\n' + '='.repeat(80));
    console.log('\n💡 INFORMAÇÕES:');
    console.log('   - Tabela: User');
    console.log('   - Banco: gestor_treino');
    console.log('   - As senhas são armazenadas com hash bcrypt (não podem ser recuperadas)');
    console.log('   - Se você esqueceu a senha, você precisa resetá-la ou criar um novo usuário\n');
    
  } catch (error) {
    console.error('❌ Erro ao listar usuários:', error.message);
    console.error('\nDetalhes:', error);
  } finally {
    await prisma.$disconnect();
  }
}

listUsers();








