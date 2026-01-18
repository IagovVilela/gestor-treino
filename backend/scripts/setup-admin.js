const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const readline = require('readline');

const prisma = new PrismaClient();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

async function setupAdmin() {
  try {
    console.log('🔧 Configurando usuário ADMIN...\n');
    
    // 1. Limpar todos os dados
    console.log('🗑️  Limpando dados do banco...');
    
    // Deletar em ordem para respeitar foreign keys
    await prisma.exerciseLoadHistory.deleteMany();
    await prisma.foodConsumption.deleteMany();
    await prisma.nutritionAdherence.deleteMany();
    await prisma.mealFood.deleteMany();
    await prisma.meal.deleteMany();
    await prisma.nutritionPlanDay.deleteMany();
    await prisma.workoutExecution.deleteMany();
    await prisma.workoutExercise.deleteMany();
    await prisma.workout.deleteMany();
    await prisma.exerciseSubstitution.deleteMany();
    await prisma.exerciseSimilar.deleteMany();
    await prisma.studentInjury.deleteMany();
    await prisma.physicalEvolution.deleteMany();
    await prisma.comment.deleteMany();
    await prisma.message.deleteMany();
    await prisma.notification.deleteMany();
    await prisma.student.deleteMany();
    await prisma.personalTrainer.deleteMany();
    await prisma.exercise.deleteMany();
    await prisma.food.deleteMany();
    await prisma.nutritionPlan.deleteMany();
    
    const deletedUsers = await prisma.user.deleteMany();
    console.log(`✅ ${deletedUsers.count} usuário(s) deletado(s)\n`);
    
    // 2. Criar usuário ADMIN
    console.log('👤 Criando usuário ADMIN...\n');
    
    rl.question('Email para o usuário ADMIN: ', async (email) => {
      if (!email || !email.includes('@')) {
        console.log('\n❌ Email inválido.\n');
        rl.close();
        return;
      }
      
      rl.question('Senha (mínimo 6 caracteres): ', async (password) => {
        if (password.length < 6) {
          console.log('\n❌ A senha deve ter pelo menos 6 caracteres.\n');
          rl.close();
          return;
        }
        
        rl.question('Confirme a senha: ', async (confirmPassword) => {
          if (password !== confirmPassword) {
            console.log('\n❌ As senhas não coincidem.\n');
            rl.close();
            return;
          }
          
          try {
            // Hash da senha
            const hashedPassword = await bcrypt.hash(password, 10);
            
            // Criar usuário ADMIN
            const admin = await prisma.user.create({
              data: {
                name: 'Iago',
                email: email.toLowerCase().trim(),
                password: hashedPassword,
                role: 'ADMIN',
              },
            });
            
            console.log('\n✅ Usuário ADMIN criado com sucesso!');
            console.log('='.repeat(60));
            console.log(`   Nome: ${admin.name}`);
            console.log(`   Email: ${admin.email}`);
            console.log(`   Role: ${admin.role}`);
            console.log(`   ID: ${admin.id}`);
            console.log('='.repeat(60));
            console.log('\n💡 Você já pode fazer login com este usuário.\n');
            
          } catch (error) {
            console.error('\n❌ Erro ao criar usuário:', error.message);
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

setupAdmin();








