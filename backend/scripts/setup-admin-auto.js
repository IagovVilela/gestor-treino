const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function setupAdminAuto() {
  try {
    console.log('🔧 Configurando usuário ADMIN automaticamente...\n');
    
    // Configurações padrão
    const adminName = 'Iago';
    const adminEmail = 'iago@admin.com';
    const adminPassword = 'admin123'; // Senha padrão - o usuário pode alterar depois
    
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
    console.log('👤 Criando usuário ADMIN...');
    
    // Hash da senha
    const hashedPassword = await bcrypt.hash(adminPassword, 10);
    
    // Criar usuário ADMIN
    const admin = await prisma.user.create({
      data: {
        name: adminName,
        email: adminEmail.toLowerCase().trim(),
        password: hashedPassword,
        role: 'ADMIN',
      },
    });
    
    console.log('\n✅ Usuário ADMIN criado com sucesso!');
    console.log('='.repeat(60));
    console.log(`   Nome: ${admin.name}`);
    console.log(`   Email: ${admin.email}`);
    console.log(`   Senha: ${adminPassword}`);
    console.log(`   Role: ${admin.role}`);
    console.log(`   ID: ${admin.id}`);
    console.log('='.repeat(60));
    console.log('\n💡 Você já pode fazer login com:');
    console.log(`   Email: ${admin.email}`);
    console.log(`   Senha: ${adminPassword}`);
    console.log('\n⚠️  IMPORTANTE: Altere a senha após o primeiro login!\n');
    
  } catch (error) {
    console.error('❌ Erro:', error.message);
    console.error('\nDetalhes:', error);
  } finally {
    await prisma.$disconnect();
  }
}

setupAdminAuto();








