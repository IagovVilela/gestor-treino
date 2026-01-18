const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function clearDatabase() {
  try {
    console.log('⚠️  ATENÇÃO: Isso vai deletar TODOS os dados do banco!\n');
    
    // Deletar em ordem para respeitar foreign keys
    console.log('🗑️  Deletando dados...\n');
    
    // Deletar dados relacionados primeiro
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
    
    // Deletar modelos principais
    await prisma.student.deleteMany();
    await prisma.personalTrainer.deleteMany();
    await prisma.exercise.deleteMany();
    await prisma.food.deleteMany();
    await prisma.nutritionPlan.deleteMany();
    
    // Por último, deletar usuários
    const deletedUsers = await prisma.user.deleteMany();
    
    console.log(`✅ Banco limpo! ${deletedUsers.count} usuário(s) deletado(s).\n`);
    
  } catch (error) {
    console.error('❌ Erro ao limpar banco:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Confirmar antes de executar
const readline = require('readline');
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

rl.question('⚠️  Tem certeza que deseja limpar TODOS os dados? (digite "SIM" para confirmar): ', (answer) => {
  if (answer === 'SIM') {
    clearDatabase().then(() => {
      console.log('\n✅ Processo concluído!');
      rl.close();
      process.exit(0);
    });
  } else {
    console.log('\n❌ Operação cancelada.');
    rl.close();
    process.exit(0);
  }
});








