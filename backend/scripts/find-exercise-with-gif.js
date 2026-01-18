/**
 * Script para encontrar um exercício que tenha GIF disponível
 */

require('dotenv').config();
const axios = require('axios');

const EXERCISEDB_API_KEY = process.env.EXERCISEDB_API_KEY;
const EXERCISEDB_BASE_URL = 'https://exercisedb.p.rapidapi.com';

if (!EXERCISEDB_API_KEY) {
  console.error('❌ EXERCISEDB_API_KEY não configurado no .env');
  process.exit(1);
}

async function findExerciseWithGif() {
  console.log('🔍 Buscando exercícios com GIF disponível...\n');
  
  // Testar alguns IDs conhecidos primeiro
  const testIds = ['0001', '0002', '0003', '0010', '0020', '0050', '0100', '0200', '0300', '0400', '0500'];
  
  for (const id of testIds) {
    try {
      // Testar se o GIF existe
      const gifResponse = await axios.head(`${EXERCISEDB_BASE_URL}/image`, {
        headers: {
          'X-RapidAPI-Key': EXERCISEDB_API_KEY,
          'X-RapidAPI-Host': 'exercisedb.p.rapidapi.com',
        },
        params: {
          exerciseId: id,
          resolution: '360',
        },
        validateStatus: (status) => status < 500,
        timeout: 5000,
      });

      if (gifResponse.status === 200) {
        // Buscar informações do exercício
        const exerciseResponse = await axios.get(`${EXERCISEDB_BASE_URL}/exercises/exercise/${id}`, {
          headers: {
            'X-RapidAPI-Key': EXERCISEDB_API_KEY,
            'X-RapidAPI-Host': 'exercisedb.p.rapidapi.com',
          },
          timeout: 5000,
        });

        const exercise = exerciseResponse.data;
        console.log(`\n✅ EXERCÍCIO COM GIF ENCONTRADO!\n`);
        console.log(`   ID: ${id}`);
        console.log(`   Nome: ${exercise.name}`);
        console.log(`   Body Part: ${exercise.bodyPart || 'N/A'}`);
        console.log(`   Equipment: ${exercise.equipment || 'N/A'}`);
        console.log(`   Target: ${exercise.target || 'N/A'}`);
        console.log(`\n   💡 Você pode buscar por: "${exercise.name}" ou importar o ID: ${id}`);
        return;
      }
    } catch (error) {
      // Continuar procurando
    }
  }
  
  console.log('❌ Nenhum exercício com GIF encontrado nos IDs testados.');
  console.log('💡 Tente buscar exercícios populares como:');
  console.log('   - bench press');
  console.log('   - squat');
  console.log('   - deadlift');
  console.log('   - pull up');
  console.log('   - push up');
}

findExerciseWithGif();






