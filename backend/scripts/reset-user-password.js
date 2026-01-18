const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const readline = require('readline');

const prisma = new PrismaClient();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

async function resetPassword() {
  try {
    console.log('🔐 Reset de Senha de Usuário\n');
    
    // Listar usuários
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
      },
    });
    
    if (users.length === 0) {
      console.log('❌ Nenhum usuário encontrado.\n');
      rl.close();
      return;
    }
    
    console.log('👥 Usuários disponíveis:');
    users.forEach((u, i) => {
      console.log(`   ${i + 1}. ${u.name} (${u.email})`);
    });
    console.log('');
    
    rl.question('Digite o email do usuário para resetar a senha: ', async (email) => {
      const user = users.find(u => u.email.toLowerCase() === email.toLowerCase().trim());
      
      if (!user) {
        console.log(`\n❌ Usuário com email "${email}" não encontrado.\n`);
        rl.close();
        return;
      }
      
      rl.question('Digite a nova senha (mínimo 6 caracteres): ', async (newPassword) => {
        if (newPassword.length < 6) {
          console.log('\n❌ A senha deve ter pelo menos 6 caracteres.\n');
          rl.close();
          return;
        }
        
        rl.question('Confirme a nova senha: ', async (confirmPassword) => {
          if (newPassword !== confirmPassword) {
            console.log('\n❌ As senhas não coincidem.\n');
            rl.close();
            return;
          }
          
          try {
            // Hash da nova senha
            const hashedPassword = await bcrypt.hash(newPassword, 10);
            
            // Atualizar senha
            await prisma.user.update({
              where: { id: user.id },
              data: { password: hashedPassword },
            });
            
            console.log(`\n✅ Senha resetada com sucesso para ${user.name} (${user.email})`);
            console.log('   Você já pode fazer login com a nova senha.\n');
          } catch (error) {
            console.error('\n❌ Erro ao resetar senha:', error.message);
          } finally {
            rl.close();
          }
        });
      });
    });
    
  } catch (error) {
    console.error('❌ Erro:', error.message);
    rl.close();
  }
}

resetPassword();








