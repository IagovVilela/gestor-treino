const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const readline = require('readline');

const prisma = new PrismaClient();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

async function createTestUser() {
  try {
    console.log('👤 Criar Usuário de Teste\n');
    
    rl.question('Nome: ', async (name) => {
      rl.question('Email: ', async (email) => {
        rl.question('Senha (mínimo 6 caracteres): ', async (password) => {
          if (password.length < 6) {
            console.log('\n❌ A senha deve ter pelo menos 6 caracteres.\n');
            rl.close();
            return;
          }
          
          rl.question('Role (ADMIN/PERSONAL/ALUNO) [padrão: ALUNO]: ', async (roleInput) => {
            const role = roleInput.toUpperCase() || 'ALUNO';
            
            if (!['ADMIN', 'PERSONAL', 'ALUNO'].includes(role)) {
              console.log('\n❌ Role inválido. Use: ADMIN, PERSONAL ou ALUNO\n');
              rl.close();
              return;
            }
            
            try {
              // Verificar se email já existe
              const existing = await prisma.user.findUnique({
                where: { email: email.toLowerCase().trim() },
              });
              
              if (existing) {
                console.log(`\n❌ Email ${email} já está cadastrado.\n`);
                rl.close();
                return;
              }
              
              // Hash da senha
              const hashedPassword = await bcrypt.hash(password, 10);
              
              // Criar usuário
              const user = await prisma.user.create({
                data: {
                  name: name.trim(),
                  email: email.toLowerCase().trim(),
                  password: hashedPassword,
                  role: role,
                },
              });
              
              console.log('\n✅ Usuário criado com sucesso!');
              console.log(`   Nome: ${user.name}`);
              console.log(`   Email: ${user.email}`);
              console.log(`   Role: ${user.role}`);
              console.log(`   ID: ${user.id}`);
              console.log('\n💡 Você já pode fazer login com este usuário.\n');
              
            } catch (error) {
              console.error('\n❌ Erro ao criar usuário:', error.message);
            } finally {
              rl.close();
            }
          });
        });
      });
    });
    
  } catch (error) {
    console.error('❌ Erro:', error.message);
    rl.close();
  }
}

createTestUser();








