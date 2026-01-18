'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PageLoader } from '@/components/loaders/PageLoader';
import { ListSkeleton } from '@/components/loaders/ListSkeleton';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Search, 
  Filter, 
  X, 
  Dumbbell, 
  Calendar,
  User,
  CheckCircle,
  Clock,
  Plus,
  Eye,
  Edit,
  ExternalLink,
  AlertCircle
} from 'lucide-react';
import { HomeButton } from '@/components/navigation/HomeButton';

interface Workout {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  status?: 'never_done' | 'recent' | 'old';
  averageDuration?: number | null;
  lastExecutionDate?: string | null;
  student?: {
    userId: string;
    user: {
      name: string;
      email: string;
    };
  };
  personalTrainer?: {
    userId: string;
    user: {
      name: string;
    };
  };
  workoutDays?: Array<{
    dayOfWeek: string;
    name?: string;
    workoutExercises: Array<{
      exercise: {
        id: string;
        name: string;
      };
    }>;
  }>;
}

const DAYS_OF_WEEK = [
  { value: 'MONDAY', label: 'Segunda' },
  { value: 'TUESDAY', label: 'Terça' },
  { value: 'WEDNESDAY', label: 'Quarta' },
  { value: 'THURSDAY', label: 'Quinta' },
  { value: 'FRIDAY', label: 'Sexta' },
  { value: 'SATURDAY', label: 'Sábado' },
  { value: 'SUNDAY', label: 'Domingo' },
];

export default function WorkoutsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [activeTab, setActiveTab] = useState<'local' | 'exercisedb'>('local');
  const [exercisedbExercises, setExercisedbExercises] = useState<any[]>([]);
  const [exercisedbLoading, setExercisedbLoading] = useState(false);
  const [exercisedbSearch, setExercisedbSearch] = useState('');
  const [exercisedbError, setExercisedbError] = useState<string>('');
  const [exercisedbBodyPart, setExercisedbBodyPart] = useState('');
  const [exercisedbEquipment, setExercisedbEquipment] = useState('');
  const [exercisedbTarget, setExercisedbTarget] = useState('');
  const [exercisedbBodyParts, setExercisedbBodyParts] = useState<string[]>([]);
  const [exercisedbEquipmentList, setExercisedbEquipmentList] = useState<string[]>([]);
  const [exercisedbTargetMuscles, setExercisedbTargetMuscles] = useState<string[]>([]);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Verificar permissão para criar treinos (deve ser calculado antes de ser usado)
  const canCreateWorkout = user?.role === 'PERSONAL' || user?.role === 'ADMIN';

  // Debounce para a busca
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    searchTimeoutRef.current = setTimeout(() => {
      setSearch(searchInput);
    }, 500);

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

    fetchWorkouts();
  }, [isAuthenticated, user, isHydrated, router, statusFilter]);

  const fetchWorkouts = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      
      if (statusFilter === 'active') {
        params.append('isActive', 'true');
      } else if (statusFilter === 'inactive') {
        params.append('isActive', 'false');
      }

      const response = await api.get(`/workouts?${params.toString()}`);
      const data = response.data?.data || response.data;
      const workoutsList = Array.isArray(data) ? data : (data.workouts || []);
      setWorkouts(workoutsList);
    } catch (err: any) {
      console.error('Erro ao buscar treinos:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredWorkouts = workouts.filter((workout) => {
    if (search) {
      const searchLower = search.toLowerCase();
      return (
        workout.name.toLowerCase().includes(searchLower) ||
        workout.description?.toLowerCase().includes(searchLower) ||
        workout.student?.user.name.toLowerCase().includes(searchLower) ||
        workout.personalTrainer?.user.name.toLowerCase().includes(searchLower)
      );
    }
    return true;
  });

  // Funções de tradução para os filtros (mesmas da página de exercícios)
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
      setExercisedbError('');
    } catch (error: any) {
      console.error('Erro ao buscar exercícios do exercisedb:', error);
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
    // Só buscar se o usuário tiver permissão
    if (!canCreateWorkout) return;
    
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
      console.error('Erro ao buscar filtros do exercisedb:', error);
      // Não mostrar erro se for 403 (sem permissão)
      if ((error as any)?.response?.status !== 403) {
        setExercisedbError('Erro ao carregar filtros da biblioteca exercisedb');
      }
    }
  }, [canCreateWorkout]);

  useEffect(() => {
    // Todos os usuários podem consultar a biblioteca exercisedb
    if (activeTab === 'exercisedb') {
      fetchExerciseDBFilters();
      if (exercisedbSearch.trim() || exercisedbBodyPart || exercisedbEquipment || exercisedbTarget) {
        const timeoutId = setTimeout(() => {
          fetchExerciseDBExercises();
        }, 500);
        return () => clearTimeout(timeoutId);
      } else {
        setExercisedbExercises([]);
      }
    }
  }, [activeTab, exercisedbSearch, exercisedbBodyPart, exercisedbEquipment, exercisedbTarget, fetchExerciseDBExercises, fetchExerciseDBFilters]);

  const getDayLabel = (dayOfWeek: string) => {
    return DAYS_OF_WEEK.find(d => d.value === dayOfWeek)?.label || dayOfWeek;
  };

  const getTotalExercises = (workout: Workout) => {
    if (!workout.workoutDays) return 0;
    return workout.workoutDays.reduce((total, day) => {
      return total + (day.workoutExercises?.length || 0);
    }, 0);
  };

  const formatDuration = (minutes: number) => {
    if (minutes < 60) {
      return `${minutes}min`;
    }
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h${mins}min` : `${hours}h`;
  };

  if (!isHydrated || loading) {
    return <PageLoader />;
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <HomeButton />
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Treinos</h1>
                <p className="text-gray-600 mt-1">
                  {user.role === 'ALUNO' 
                    ? 'Consulte seus treinos prescritos e histórico de execuções' 
                    : 'Gerencie os treinos dos seus alunos'}
                </p>
              </div>
            </div>
            {canCreateWorkout && (
              <Button onClick={() => router.push('/workouts/create')}>
                <Plus className="w-4 h-4 mr-2" />
                Criar Treino
              </Button>
            )}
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
            Meus Treinos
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
            {/* Busca e Filtros */}
            <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <Input
                  type="text"
                  placeholder="Buscar treinos..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  variant={showFilters ? 'default' : 'outline'}
                  onClick={() => setShowFilters(!showFilters)}
                >
                  <Filter className="w-4 h-4 mr-2" />
                  Filtros
                </Button>
                {(search || statusFilter !== 'all') && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearchInput('');
                      setSearch('');
                      setStatusFilter('all');
                    }}
                  >
                    <X className="w-4 h-4 mr-2" />
                    Limpar
                  </Button>
                )}
              </div>
            </div>

            {showFilters && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-4 pt-4 border-t border-gray-200"
              >
                <div className="flex flex-wrap gap-2">
                  <label className="text-sm font-medium text-gray-900">Status:</label>
                  <Button
                    variant={statusFilter === 'all' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setStatusFilter('all')}
                  >
                    Todos
                  </Button>
                  <Button
                    variant={statusFilter === 'active' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setStatusFilter('active')}
                  >
                    Ativos
                  </Button>
                  <Button
                    variant={statusFilter === 'inactive' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setStatusFilter('inactive')}
                  >
                    Inativos
                  </Button>
                </div>
              </motion.div>
            )}
          </CardContent>
        </Card>

        {/* Contador de Resultados */}
        {filteredWorkouts.length > 0 && (
          <div className="mb-4 text-sm text-gray-600">
            {filteredWorkouts.length} {filteredWorkouts.length === 1 ? 'treino encontrado' : 'treinos encontrados'}
          </div>
        )}

        {/* Lista de Treinos */}
        {filteredWorkouts.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Dumbbell className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {search || statusFilter !== 'all' 
                  ? 'Nenhum treino encontrado' 
                  : 'Nenhum treino cadastrado'}
              </h3>
              <p className="text-gray-600 mb-4">
                {search || statusFilter !== 'all'
                  ? 'Tente ajustar os filtros de busca'
                  : canCreateWorkout
                    ? 'Comece criando seu primeiro treino'
                    : 'Aguarde seu personal trainer criar um treino para você'}
              </p>
              {canCreateWorkout && (
                <Button onClick={() => router.push('/workouts/create')}>
                  <Plus className="w-4 h-4 mr-2" />
                  Criar Primeiro Treino
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredWorkouts.map((workout, index) => (
              <motion.div
                key={workout.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05, type: 'spring', stiffness: 100 }}
                whileHover={{ y: -4, transition: { duration: 0.2 } }}
                whileTap={{ scale: 0.98 }}
              >
                <Card className="h-full hover:shadow-xl transition-all duration-300 cursor-pointer border-gray-200 hover:border-gray-300"
                      onClick={() => router.push(`/workouts/${workout.id}`)}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="flex items-center gap-2 mb-2">
                          <Dumbbell className="w-5 h-5 text-gray-600" />
                          {workout.name}
                        </CardTitle>
                        {workout.description && (
                          <p className="text-sm text-gray-600 line-clamp-2">
                            {workout.description}
                          </p>
                        )}
                      </div>
                      <Badge 
                        variant={workout.isActive ? 'default' : 'secondary'}
                        className={workout.isActive ? 'bg-green-600' : ''}
                      >
                        {workout.isActive ? (
                          <>
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Ativo
                          </>
                        ) : (
                          'Inativo'
                        )}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {/* Informações do Treino */}
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Calendar className="w-4 h-4" />
                          <span>
                            Criado em {new Date(workout.createdAt).toLocaleDateString('pt-BR')}
                          </span>
                        </div>
                        
                        {/* Status do Treino */}
                        {workout.status && (
                          <div className="flex items-center gap-2 text-sm">
                            {workout.status === 'never_done' && (
                              <>
                                <Clock className="w-4 h-4 text-gray-500" />
                                <span className="text-gray-600">Ainda não foi feito</span>
                              </>
                            )}
                            {workout.status === 'old' && (
                              <>
                                <AlertCircle className="w-4 h-4 text-orange-500" />
                                <span className="text-orange-600">Não feito por um tempo</span>
                              </>
                            )}
                            {workout.status === 'recent' && (
                              <>
                                <CheckCircle className="w-4 h-4 text-green-500" />
                                <span className="text-green-600">Feito recentemente</span>
                              </>
                            )}
                          </div>
                        )}
                        
                        {/* Duração Média */}
                        {workout.averageDuration && (
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <Clock className="w-4 h-4" />
                            <span>Duração Média: {formatDuration(workout.averageDuration)}</span>
                          </div>
                        )}
                      </div>

                      {/* Aluno/Personal - Mostrar informações para ambos */}
                      {workout.student && (
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <User className="w-4 h-4" />
                          <span>
                            {user.role === 'PERSONAL' 
                              ? `Aluno: ${workout.student.user.name}`
                              : `Aluno: ${workout.student.user.name}`}
                          </span>
                        </div>
                      )}

                      {workout.personalTrainer && (
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <User className="w-4 h-4" />
                          <span>Personal: {workout.personalTrainer.user.name}</span>
                        </div>
                      )}

                      {/* Preview de Exercícios - Detalhado para ambos */}
                      {workout.workoutDays && workout.workoutDays.length > 0 && (
                        <div className="pt-3 border-t border-gray-200">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-gray-900">
                              Distribuição de Exercícios
                            </span>
                            <Badge variant="outline">
                              {getTotalExercises(workout)} exercícios
                            </Badge>
                          </div>
                          <div className="space-y-2">
                            <div className="flex flex-wrap gap-2">
                              {workout.workoutDays.map((day, index) => (
                                <div key={index} className="text-xs">
                                  <Badge 
                                    variant={day.workoutExercises && day.workoutExercises.length > 0 ? "default" : "secondary"} 
                                    className="text-xs"
                                  >
                                    {getDayLabel(day.dayOfWeek)}: {day.workoutExercises?.length || 0}
                                  </Badge>
                                </div>
                              ))}
                            </div>
                            {workout.workoutDays.some(day => day.name) && (
                              <div className="text-xs text-gray-500 mt-2">
                                {workout.workoutDays
                                  .filter(day => day.name)
                                  .map(day => `${getDayLabel(day.dayOfWeek)}: ${day.name}`)
                                  .join(' • ')}
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Ações - Aluno pode ver todos os detalhes */}
                      <div className="pt-3 border-t border-gray-200 flex gap-2">
                        <Button
                          variant="default"
                          size="sm"
                          className="flex-1"
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(`/workouts/${workout.id}`);
                          }}
                        >
                          <Eye className="w-4 h-4 mr-2" />
                          Ver Detalhes
                        </Button>
                        {canCreateWorkout && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1"
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(`/workouts/${workout.id}/edit`);
                            }}
                          >
                            <Edit className="w-4 h-4 mr-2" />
                            Editar
                          </Button>
                        )}
                        {user.role === 'ALUNO' && workout.isActive && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1"
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(`/workouts/${workout.id}/history`);
                            }}
                          >
                            <Clock className="w-4 h-4 mr-2" />
                            Histórico
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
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
                      Explore milhares de exercícios da biblioteca exercisedb para criar seus treinos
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
                        setExercisedbError('');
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
                      {(exercisedbSearch || exercisedbBodyPart || exercisedbEquipment || exercisedbTarget) && (
                        <div className="flex items-center justify-between pt-2">
                          <span className="text-sm text-gray-600">
                            {exercisedbExercises.length} exercício{exercisedbExercises.length !== 1 ? 's' : ''} encontrado{exercisedbExercises.length !== 1 ? 's' : ''}
                          </span>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setExercisedbSearch('');
                              setExercisedbBodyPart('');
                              setExercisedbEquipment('');
                              setExercisedbTarget('');
                            }}
                          >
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
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Lista de Exercícios exercisedb */}
            {exercisedbLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, index) => (
                  <Card key={index}>
                    <CardHeader>
                      <div className="space-y-2">
                        <Skeleton className="h-6 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-2/3" />
                        <Skeleton className="h-10 w-full mt-4" />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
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
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.05, type: 'spring' }}
                    whileHover={{ y: -4, transition: { duration: 0.2 } }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <Card className="hover:border-gray-300 hover:shadow-lg transition-all duration-300 cursor-pointer"
                          onClick={() => {
                          const exercisedbId = exercise.exercisedbId || exercise.id;
                          if (exercisedbId) {
                            console.log('[WorkoutsPage] Navegando para exercício ExerciseDB com ID:', exercisedbId);
                            router.push(`/exercises/exercisedb/${exercisedbId}`);
                          } else {
                            console.error('[WorkoutsPage] ID do exercício ExerciseDB não encontrado:', exercise);
                            alert('ID do exercício não encontrado. Tente novamente.');
                          }
                        }}>
                    <CardHeader>
                      <CardTitle className="text-lg">{exercise.name}</CardTitle>
                      {exercise.bodyPart && (
                        <Badge variant="secondary" className="text-xs mt-2">
                          {translateBodyPart(exercise.bodyPart)}
                        </Badge>
                      )}
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {exercise.equipment && (
                          <div className="text-sm text-gray-600">
                            <span className="font-medium">Equipamento:</span> {translateEquipment(exercise.equipment)}
                          </div>
                        )}
                        {exercise.target && (
                          <div className="text-sm text-gray-600">
                            <span className="font-medium">Músculo:</span> {translateTargetMuscle(exercise.target)}
                          </div>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full mt-3"
                          onClick={(e) => {
                            e.stopPropagation();
                            const exercisedbId = exercise.exercisedbId || exercise.id;
                            if (exercisedbId) {
                              console.log('[WorkoutsPage] Navegando para exercício ExerciseDB com ID:', exercisedbId);
                              router.push(`/exercises/exercisedb/${exercisedbId}`);
                            } else {
                              console.error('[WorkoutsPage] ID do exercício ExerciseDB não encontrado:', exercise);
                              alert('ID do exercício não encontrado. Tente novamente.');
                            }
                          }}
                        >
                          <Eye className="w-4 h-4 mr-2" />
                          Ver Detalhes
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
