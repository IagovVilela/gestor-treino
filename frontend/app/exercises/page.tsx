'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Search, Plus, Dumbbell, Download, ExternalLink, Trash2, Filter, X } from 'lucide-react';
import { HomeButton } from '@/components/navigation/HomeButton';

interface Exercise {
  id: string;
  name: string;
  description?: string;
  equipment?: string;
  level: string;
  category?: string;
  targetMuscles: string[];
}

export default function ExercisesPage() {
  const router = useRouter();
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState(''); // Estado local do input
  const [search, setSearch] = useState(''); // Estado que dispara a busca
  const [equipment, setEquipment] = useState('');
  const [level, setLevel] = useState('');
  const [muscleGroup, setMuscleGroup] = useState('');
  const [category, setCategory] = useState('');
  const [activeTab, setActiveTab] = useState<'local' | 'exercisedb'>('local');
  const [exercisedbExercises, setExercisedbExercises] = useState<any[]>([]);
  const [exercisedbLoading, setExercisedbLoading] = useState(false);
  const [exercisedbSearch, setExercisedbSearch] = useState('');
  const [importingId, setImportingId] = useState<string | null>(null);
  const [exercisedbError, setExercisedbError] = useState<string>('');
  const [exercisedbBodyPart, setExercisedbBodyPart] = useState('');
  const [exercisedbEquipment, setExercisedbEquipment] = useState('');
  const [exercisedbTarget, setExercisedbTarget] = useState('');
  const [exercisedbBodyParts, setExercisedbBodyParts] = useState<string[]>([]);
  const [exercisedbEquipmentList, setExercisedbEquipmentList] = useState<string[]>([]);
  const [exercisedbTargetMuscles, setExercisedbTargetMuscles] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Debounce para a busca
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    searchTimeoutRef.current = setTimeout(() => {
      setSearch(searchInput);
    }, 500); // Aguarda 500ms após parar de digitar

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchInput]);

  useEffect(() => {
    if (!isHydrated) return;

    if (!isAuthenticated || !user) {
      router.push('/login');
      return;
    }

    fetchExercises();
  }, [isAuthenticated, user, isHydrated, router, search, equipment, level, muscleGroup, category]);

  const fetchExercises = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (equipment) params.append('equipment', equipment);
      if (level) params.append('level', level);
      if (muscleGroup) params.append('muscleGroup', muscleGroup);
      if (category) params.append('category', category);

      const response = await api.get(`/exercises?${params.toString()}`);
      const data = response.data?.data || response.data;
      setExercises(data.exercises || []);
    } catch (error) {
      console.error('Erro ao buscar exercícios:', error);
    } finally {
      setLoading(false);
    }
  };

  const clearFilters = () => {
    setSearchInput('');
    setSearch('');
    setEquipment('');
    setLevel('');
    setMuscleGroup('');
    setCategory('');
  };

  const hasActiveFilters = search || equipment || level || muscleGroup || category;

  const muscleGroups = [
    'peitoral',
    'costas',
    'ombro',
    'triceps',
    'biceps',
    'antebraço',
    'abdomen',
    'quadriceps',
    'posteriores',
    'glúteos',
    'panturrilha',
  ];

  const canCreate = user?.role === 'ADMIN' || user?.role === 'PERSONAL';

  // Funções de tradução para os filtros
  const translateBodyPart = (bodyPart: string): string => {
    const translations: Record<string, string> = {
      'chest': 'Peitoral',
      'back': 'Costas',
      'shoulders': 'Ombros',
      'arms': 'Braços',
      'legs': 'Pernas',
      'cardio': 'Cardio',
      'waist': 'Cintura',
      'neck': 'Pescoço',
    };
    return translations[bodyPart.toLowerCase()] || bodyPart;
  };

  const translateEquipment = (equipment: string): string => {
    const translations: Record<string, string> = {
      'body weight': 'Peso corporal',
      'dumbbell': 'Halteres',
      'dumbbells': 'Halteres',
      'barbell': 'Barra',
      'cable': 'Cabo',
      'machine': 'Máquina',
      'kettlebell': 'Kettlebell',
      'kettlebells': 'Kettlebell',
      'resistance band': 'Faixa de resistência',
      'resistance bands': 'Faixas de resistência',
      'medicine ball': 'Bola medicinal',
      'ez barbell': 'Barra EZ',
      'none': 'Sem equipamento',
      'bench': 'Banco',
      'box': 'Caixa',
      'plate': 'Anilha',
      'plates': 'Anilhas',
      'smith machine': 'Máquina Smith',
      'trap bar': 'Barra hexagonal',
      'tire': 'Pneu',
      'sled': 'Trenó',
      'stability ball': 'Bola de estabilidade',
      'bosu ball': 'Bola Bosu',
      'foam roll': 'Rolo de espuma',
      'ab roller': 'Roda abdominal',
      'pull-up bar': 'Barra de pull-up',
      'rope': 'Corda',
      'hammer': 'Martelo',
      'leverage machine': 'Máquina de alavanca',
      'assisted': 'Assistido',
    };
    return translations[equipment.toLowerCase()] || equipment;
  };

  const translateTargetMuscle = (target: string): string => {
    const translations: Record<string, string> = {
      'pectorals': 'Peitoral',
      'anterior deltoid': 'Deltóide anterior',
      'posterior deltoid': 'Deltóide posterior',
      'lateral deltoid': 'Deltóide lateral',
      'deltoids': 'Deltóides',
      'biceps': 'Bíceps',
      'triceps': 'Tríceps',
      'lats': 'Latíssimo do dorso',
      'latissimus dorsi': 'Latíssimo do dorso',
      'traps': 'Trapézio',
      'trapezius': 'Trapézio',
      'quads': 'Quadríceps',
      'quadriceps': 'Quadríceps',
      'hamstrings': 'Isquiotibiais',
      'glutes': 'Glúteos',
      'gluteus maximus': 'Glúteo máximo',
      'gluteus medius': 'Glúteo médio',
      'calves': 'Panturrilhas',
      'gastrocnemius': 'Gastrocnêmio',
      'soleus': 'Sóleo',
      'abs': 'Abdominais',
      'abdominals': 'Abdominais',
      'core': 'Core',
      'forearms': 'Antebraços',
      'hip flexors': 'Flexores do quadril',
      'lower back': 'Lombar',
      'upper back': 'Parte superior das costas',
      'middle back': 'Meio das costas',
      'obliques': 'Oblíquos',
      'serratus anterior': 'Serrátil anterior',
      'levator scapulae': 'Levantador da escápula',
      'spinal erectors': 'Eretores da espinha',
      'adductors': 'Adutores',
      'abductors': 'Abdutores',
      'hip abductors': 'Abdutores do quadril',
      'hip adductors': 'Adutores do quadril',
      'pectorals major': 'Peitoral maior',
      'pectorals minor': 'Peitoral menor',
      'rhomboids': 'Romboides',
      'teres major': 'Redondo maior',
      'teres minor': 'Redondo menor',
      'infraspinatus': 'Infraespinhal',
      'supraspinatus': 'Supraespinhal',
      'rotator cuff': 'Manguito rotador',
    };
    return translations[target.toLowerCase()] || target;
  };

  const fetchExerciseDBExercises = useCallback(async () => {
    try {
      setExercisedbLoading(true);
      setExercisedbError('');
      const params = new URLSearchParams();
      if (exercisedbSearch) params.append('search', exercisedbSearch);
      if (exercisedbBodyPart) params.append('bodyPart', exercisedbBodyPart);
      if (exercisedbEquipment) params.append('equipment', exercisedbEquipment);
      if (exercisedbTarget) params.append('target', exercisedbTarget);
      params.append('limit', '20');

      const response = await api.get(`/exercises/exercisedb/search?${params.toString()}`);
      const data = response.data?.data || response.data;
      setExercisedbExercises(data.results || []);
      setExercisedbError(''); // Limpar erro em caso de sucesso
    } catch (error: any) {
      console.error('Erro ao buscar exercícios do exercisedb:', error);
      
      // Traduzir mensagens de erro para português
      let errorMessage = 'Erro ao buscar exercícios da biblioteca exercisedb';
      
      if (error.response?.status === 500) {
        errorMessage = 'Erro interno do servidor. Verifique os logs do backend ou tente novamente mais tarde.';
      } else if (error.response?.status === 401) {
        errorMessage = 'Sessão expirada. Por favor, faça login novamente.';
      } else if (error.response?.status === 403) {
        errorMessage = 'Você não tem permissão para acessar a biblioteca exercisedb.';
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = `Erro: ${error.message}`;
      }
      
      setExercisedbError(errorMessage);
      setExercisedbExercises([]);
    } finally {
      setExercisedbLoading(false);
    }
  }, [exercisedbSearch, exercisedbBodyPart, exercisedbEquipment, exercisedbTarget]);

  const fetchExerciseDBFilters = useCallback(async () => {
    try {
      const [bodyPartsRes, equipmentRes, targetRes] = await Promise.all([
        api.get('/exercises/exercisedb/bodyParts'),
        api.get('/exercises/exercisedb/equipment'),
        api.get('/exercises/exercisedb/targetMuscles'),
      ]);
      setExercisedbBodyParts(bodyPartsRes.data?.data || bodyPartsRes.data || []);
      setExercisedbEquipmentList(equipmentRes.data?.data || equipmentRes.data || []);
      setExercisedbTargetMuscles(targetRes.data?.data || targetRes.data || []);
    } catch (error) {
      console.error('Erro ao buscar filtros do ExerciseDB:', error);
    }
  }, []);

  const handleDeleteExercise = async (exerciseId: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevenir navegação ao clicar no botão
    if (!confirm('Tem certeza que deseja deletar este exercício?')) {
      return;
    }

    try {
      setDeletingId(exerciseId);
      await api.delete(`/exercises/${exerciseId}`);
      // Atualizar lista local
      setExercises(exercises.filter(ex => ex.id !== exerciseId));
    } catch (error: any) {
      console.error('Erro ao deletar exercício:', error);
      alert(error.response?.data?.message || 'Erro ao deletar exercício');
    } finally {
      setDeletingId(null);
    }
  };

  const clearExerciseDBFilters = () => {
    setExercisedbSearch('');
    setExercisedbBodyPart('');
    setExercisedbEquipment('');
    setExercisedbTarget('');
  };

  const hasExerciseDBFilters = exercisedbSearch || exercisedbBodyPart || exercisedbEquipment || exercisedbTarget;

  const handleImportExercise = async (exercisedbId: string) => {
    try {
      setImportingId(String(exercisedbId));
      const response = await api.post(`/exercises/exercisedb/${exercisedbId}/import`);
      const data = response.data?.data || response.data;
      
      // Se importou com sucesso, redirecionar para o exercício
      if (data.id) {
        router.push(`/exercises/${data.id}`);
      } else if (data.exercise?.id) {
        router.push(`/exercises/${data.exercise.id}`);
      } else {
        // Se já existe, mostrar mensagem
        const message = data.message || 'Exercício importado com sucesso!';
        alert(message);
        // Atualizar lista local
        fetchExercises();
      }
    } catch (error: any) {
      console.error('Erro ao importar exercício:', error);
      
      // Traduzir mensagens de erro
      let errorMessage = 'Erro ao importar exercício';
      
      // Network Error - backend não está acessível
      if (error.message === 'Network Error' || error.code === 'ERR_NETWORK' || !error.response) {
        errorMessage = 'Erro de conexão: O servidor não está acessível. Verifique se o backend está rodando em http://localhost:3001';
        console.error('Network Error - Backend pode não estar rodando ou URL incorreta:', {
          baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001',
          url: `/exercises/exercisedb/${exercisedbId}/import`,
          fullError: error,
        });
      } else if (error.response?.status === 500) {
        errorMessage = 'Erro interno do servidor ao importar exercício. Tente novamente.';
      } else if (error.response?.status === 404) {
        errorMessage = 'Exercício não encontrado no ExerciseDB.';
      } else if (error.response?.status === 409) {
        errorMessage = 'Este exercício já foi importado anteriormente.';
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = `Erro: ${error.message}`;
      }
      
      alert(errorMessage);
    } finally {
      setImportingId(null);
    }
  };

  useEffect(() => {
    // Todos os usuários podem consultar a biblioteca exercisedb
    if (activeTab === 'exercisedb') {
      fetchExerciseDBFilters();
      if (exercisedbSearch.trim() || exercisedbBodyPart || exercisedbEquipment || exercisedbTarget) {
        const timeoutId = setTimeout(() => {
          fetchExerciseDBExercises();
        }, 500); // Debounce de 500ms
        return () => clearTimeout(timeoutId);
      } else {
        setExercisedbExercises([]);
      }
    }
  }, [activeTab, exercisedbSearch, exercisedbBodyPart, exercisedbEquipment, exercisedbTarget, fetchExerciseDBExercises, fetchExerciseDBFilters]);

  if (!isHydrated || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <p className="text-gray-600">Carregando...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <HomeButton />
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Biblioteca de Exercícios</h1>
                <p className="text-gray-600 mt-1">Explore e gerencie exercícios</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant={activeTab === 'exercisedb' ? 'default' : 'outline'}
                onClick={() => setActiveTab('exercisedb')}
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                Biblioteca ExerciseDB
              </Button>
              {canCreate && (
                <Button onClick={() => router.push('/exercises/create')}>
                  <Plus className="w-4 h-4 mr-2" />
                  Criar Exercício
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs - Todos os usuários podem ver a biblioteca */}
        <div className="mb-6 flex gap-2 border-b border-gray-200">
          <button
            onClick={() => setActiveTab('local')}
            className={`px-4 py-2 font-medium text-sm transition-colors ${
              activeTab === 'local'
                ? 'border-b-2 border-gray-900 text-gray-900'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Meus Exercícios
          </button>
          <button
            onClick={() => setActiveTab('exercisedb')}
            className={`px-4 py-2 font-medium text-sm transition-colors ${
              activeTab === 'exercisedb'
                ? 'border-b-2 border-gray-900 text-gray-900'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Biblioteca exercisedb
          </button>
        </div>

        {activeTab === 'local' ? (
          <>
            {/* Filtros */}
            <Card className="mb-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Filtros</CardTitle>
              {hasActiveFilters && (
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  Limpar Filtros
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">
                  Buscar
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    placeholder="Nome ou descrição..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Grupo Muscular
                </label>
                <div className="flex flex-wrap gap-2">
                  {muscleGroups.map((group) => (
                    <button
                      key={group}
                      onClick={() => setMuscleGroup(muscleGroup === group ? '' : group)}
                      className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                        muscleGroup === group
                          ? 'bg-gray-900 text-white'
                          : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                      }`}
                    >
                      {group}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">
                    Equipamento
                  </label>
                  <Input
                    placeholder="Ex: barra, halteres..."
                    value={equipment}
                    onChange={(e) => setEquipment(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">
                    Nível
                  </label>
                  <select
                    className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                  >
                    <option value="">Todos</option>
                    <option value="iniciante">Iniciante</option>
                    <option value="intermediario">Intermediário</option>
                    <option value="avancado">Avançado</option>
                  </select>
                </div>
              </div>

              {hasActiveFilters && (
                <div className="text-sm text-gray-600">
                  {exercises.length} exercício{exercises.length !== 1 ? 's' : ''} encontrado{exercises.length !== 1 ? 's' : ''}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Lista de Exercícios */}
        {exercises.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Dumbbell className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">Nenhum exercício encontrado</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {exercises.map((exercise) => (
              <Card
                key={exercise.id}
                className="hover:border-gray-300 transition-colors relative"
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1 cursor-pointer" onClick={() => router.push(`/exercises/${exercise.id}`)}>
                      <CardTitle className="text-lg">{exercise.name}</CardTitle>
                      {exercise.description && (
                        <CardDescription className="line-clamp-2">
                          {exercise.description}
                        </CardDescription>
                      )}
                    </div>
                    {canCreate && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        onClick={(e) => handleDeleteExercise(exercise.id, e)}
                        disabled={deletingId === exercise.id}
                      >
                        {deletingId === exercise.id ? (
                          'Deletando...'
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 cursor-pointer" onClick={() => router.push(`/exercises/${exercise.id}`)}>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {exercise.category && (
                        <Badge variant="default" className="text-xs">
                          {exercise.category}
                        </Badge>
                      )}
                      <Badge variant="secondary" className="text-xs capitalize">
                        {exercise.level}
                      </Badge>
                    </div>
                    {exercise.equipment && (
                      <div className="text-sm text-gray-600">
                        <span className="font-medium">Equipamento:</span> {exercise.equipment}
                      </div>
                    )}
                    {exercise.targetMuscles && exercise.targetMuscles.length > 0 && (
                      <div className="text-sm text-gray-600">
                        <span className="font-medium">Músculos:</span>{' '}
                        {exercise.targetMuscles.slice(0, 3).join(', ')}
                        {exercise.targetMuscles.length > 3 && '...'}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
          </>
        ) : (
          <>
            {/* Biblioteca exercisedb */}
            <Card className="mb-6">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Buscar na Biblioteca exercisedb</CardTitle>
                    <CardDescription>
                      Explore milhares de exercícios da biblioteca exercisedb e importe para seu banco de dados
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowFilters(!showFilters)}
                  >
                    <Filter className="w-4 h-4 mr-2" />
                    Filtros
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      placeholder="Buscar exercícios (ex: supino, agachamento)..."
                      value={exercisedbSearch}
                      onChange={(e) => {
                        setExercisedbSearch(e.target.value);
                        setExercisedbError(''); // Limpar erro ao digitar
                      }}
                      className="pl-10"
                    />
                  </div>

                  {showFilters && (
                    <div className="space-y-4 pt-4 border-t border-gray-200">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-900 mb-1">
                            Parte do Corpo
                          </label>
                          <select
                            className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                            value={exercisedbBodyPart}
                            onChange={(e) => setExercisedbBodyPart(e.target.value)}
                          >
                            <option value="">Todas</option>
                            {exercisedbBodyParts.map((part) => (
                              <option key={part} value={part}>
                                {translateBodyPart(part)}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-900 mb-1">
                            Equipamento
                          </label>
                          <select
                            className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                            value={exercisedbEquipment}
                            onChange={(e) => setExercisedbEquipment(e.target.value)}
                          >
                            <option value="">Todos</option>
                            {exercisedbEquipmentList.map((equip) => (
                              <option key={equip} value={equip}>
                                {translateEquipment(equip)}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-900 mb-1">
                            Músculo Alvo
                          </label>
                          <select
                            className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                            value={exercisedbTarget}
                            onChange={(e) => setExercisedbTarget(e.target.value)}
                          >
                            <option value="">Todos</option>
                            {exercisedbTargetMuscles.map((target) => (
                              <option key={target} value={target}>
                                {translateTargetMuscle(target)}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      {hasExerciseDBFilters && (
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">
                            {exercisedbExercises.length} exercício{exercisedbExercises.length !== 1 ? 's' : ''} encontrado{exercisedbExercises.length !== 1 ? 's' : ''}
                          </span>
                          <Button variant="outline" size="sm" onClick={clearExerciseDBFilters}>
                            <X className="w-4 h-4 mr-2" />
                            Limpar Filtros
                          </Button>
                        </div>
                      )}
                    </div>
                  )}

                  {exercisedbError && (
                    <div className="mt-4 p-3 bg-red-50 border border-red-200 text-red-900 rounded-md">
                      <p className="text-sm font-medium">{exercisedbError}</p>
                      {exercisedbError.includes('Erro interno do servidor') && (
                        <p className="text-xs mt-2 text-red-700">
                          Dica: Verifique se o backend está rodando e se a API exercisedb está acessível.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Lista de Exercícios exercisedb */}
            {exercisedbLoading ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <p className="text-gray-600">Buscando exercícios...</p>
                </CardContent>
              </Card>
            ) : exercisedbExercises.length === 0 && !exercisedbError ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Dumbbell className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">
                    {exercisedbSearch ? 'Nenhum exercício encontrado. Tente buscar com outros termos.' : 'Digite algo para buscar exercícios na biblioteca exercisedb'}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {exercisedbExercises.map((exercise: any, index: number) => (
                  <Card key={index} className="hover:border-gray-300 transition-colors">
                    <CardHeader>
                      <CardTitle className="text-lg">{exercise.name}</CardTitle>
                      {exercise.description && (
                        <CardDescription className="line-clamp-2">
                          {exercise.description}
                        </CardDescription>
                      )}
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2 mb-4">
                        {exercise.equipment && (
                          <div className="text-sm text-gray-600">
                            <span className="font-medium">Equipamento:</span> {exercise.equipment}
                          </div>
                        )}
                        <div className="text-sm text-gray-600">
                          <span className="font-medium">Nível:</span>{' '}
                          <span className="capitalize">{exercise.level}</span>
                        </div>
                        {exercise.targetMuscles && exercise.targetMuscles.length > 0 && (
                          <div className="text-sm text-gray-600">
                            <span className="font-medium">Músculos:</span>{' '}
                            {exercise.targetMuscles.slice(0, 3).join(', ')}
                            {exercise.targetMuscles.length > 3 && '...'}
                          </div>
                        )}
                      </div>
                      <Button
                        className="w-full"
                        onClick={() => {
                          // Tentar usar exercisedbId primeiro, depois id, depois index como fallback
                          const exercisedbId = (exercise as any).exercisedbId || (exercise as any).id || exercise.id;
                          if (exercisedbId) {
                            console.log('[ExercisesPage] Navegando para exercício ExerciseDB com ID:', exercisedbId);
                            router.push(`/exercises/exercisedb/${exercisedbId}`);
                          } else {
                            console.error('[ExercisesPage] ID do exercício ExerciseDB não encontrado:', exercise);
                            alert('ID do exercício ExerciseDB não encontrado. Tente novamente.');
                          }
                        }}
                      >
                        <ExternalLink className="w-4 h-4 mr-2" />
                        Ver Exercício
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

