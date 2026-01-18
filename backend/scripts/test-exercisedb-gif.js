/**
 * Script para testar se a API ExerciseDB está retornando GIFs
 * 
 * Uso: node scripts/test-exercisedb-gif.js <exercisedbId>
 * Exemplo: node scripts/test-exercisedb-gif.js 0002
 */

require('dotenv').config();
const axios = require('axios');

const EXERCISEDB_API_KEY = process.env.EXERCISEDB_API_KEY;
const EXERCISEDB_BASE_URL = 'https://exercisedb.p.rapidapi.com';

if (!EXERCISEDB_API_KEY) {
  console.error('❌ EXERCISEDB_API_KEY não configurado no .env');
  process.exit(1);
}

const exercisedbId = process.argv[2] || '0002'; // ID padrão para teste

console.log(`\n🔍 Testando busca de exercício ${exercisedbId} na API ExerciseDB...\n`);

async function testExerciseDB() {
  try {
    const response = await axios.get(`${EXERCISEDB_BASE_URL}/exercises/exercise/${exercisedbId}`, {
      headers: {
        'X-RapidAPI-Key': EXERCISEDB_API_KEY,
        'X-RapidAPI-Host': 'exercisedb.p.rapidapi.com',
        'Accept': 'application/json',
      },
      timeout: 15000,
    });

    const exercise = response.data;

    console.log('✅ Exercício encontrado na API ExerciseDB!\n');
    console.log('📋 Informações do exercício:');
    console.log(`   Nome: ${exercise.name}`);
    console.log(`   ID: ${exercise.id}`);
    console.log(`   Body Part: ${exercise.bodyPart || 'N/A'}`);
    console.log(`   Equipment: ${exercise.equipment || 'N/A'}`);
    console.log(`   Target: ${exercise.target || 'N/A'}`);
    
    console.log(`\n🔍 TODOS OS CAMPOS DISPONÍVEIS:`);
    console.log(JSON.stringify(exercise, null, 2));
    
    console.log(`\n🎬 GIF/Imagem (verificando todos os campos possíveis):`);
    const possibleGifFields = {
      'gifUrl': exercise.gifUrl,
      'gif': exercise.gif,
      'image': exercise.image,
      'imageUrl': exercise.imageUrl,
      'video': exercise.video,
      'videoUrl': exercise.videoUrl,
      'url': exercise.url,
    };
    
    let foundGif = null;
    for (const [field, value] of Object.entries(possibleGifFields)) {
      if (value) {
        console.log(`   ✅ ${field}: ${value}`);
        if (!foundGif) foundGif = value;
      } else {
        console.log(`   ❌ ${field}: não encontrado`);
      }
    }
    
    if (foundGif) {
      console.log(`\n   ✅ GIF encontrado! URL: ${foundGif}`);
      console.log(`   🔗 Teste abrindo este link no navegador para verificar se o GIF carrega`);
    } else {
      console.log(`\n   ❌ Nenhum campo de GIF/imagem encontrado neste exercício`);
      console.log(`   💡 Este exercício pode não ter GIF disponível na API ExerciseDB`);
    }

    console.log(`\n📝 Instruções:`);
    if (exercise.instructions && exercise.instructions.length > 0) {
      console.log(`   Total de instruções: ${exercise.instructions.length}`);
      console.log(`   Primeira instrução: ${exercise.instructions[0].substring(0, 100)}...`);
    } else {
      console.log(`   ❌ Nenhuma instrução disponível`);
    }

    console.log(`\n✅ Teste concluído com sucesso!\n`);

  } catch (error) {
    console.error('\n❌ Erro ao buscar exercício:', error.message);
    if (error.response) {
      console.error(`   Status: ${error.response.status}`);
      console.error(`   Data:`, error.response.data);
    }
    if (error.code === 'ECONNABORTED') {
      console.error('   ⏱️ Timeout - A requisição demorou muito');
    }
    process.exit(1);
  }
}

testExerciseDB();

