'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { HomeButton } from '@/components/navigation/HomeButton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import AuthenticatedImage from '@/components/AuthenticatedImage';
import { 
  ArrowLeft,
  Play,
  CheckCircle,
  Clock,
  Dumbbell,
  Timer,
  Weight,
  Repeat,
  AlertCircle,
  Check,
  Calendar,
  SkipForward,
  Save,
  X,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

interface WorkoutExercise {
  id: string;
  sets: number;
  reps: number;
  weight?: number;
  restSeconds?: number;
  order: number;
  exercise: {
    id: string;
    name: string;
    description?: string;
    equipment?: string;
    level?: string;
    targetMuscles?: string[];
    videoUrl?: string;
    images?: string[];
  };
}

interface WorkoutDay {
  id: string;
  dayOfWeek: string;
  name?: string;
  workoutExercises: WorkoutExercise[];
}

interface Workout {
  id: string;
  name: string;
  description?: string;
}

interface LastExecution {
  id: string;
  setsCompleted: number;
  repsCompleted: number;
  weightUsed?: number;
  executedAt: string;
}

const DAYS_OF_WEEK = [
  { value: 'MONDAY', label: 'Segunda-feira' },
  { value: 'TUESDAY', label: 'Terça-feira' },
  { value: 'WEDNESDAY', label: 'Quarta-feira' },
  { value: 'THURSDAY', label: 'Quinta-feira' },
  { value: 'FRIDAY', label: 'Sexta-feira' },
  { value: 'SATURDAY', label: 'Sábado' },
  { value: 'SUNDAY', label: 'Domingo' },
];

type WorkoutState = 'preparation' | 'execution' | 'rest' | 'completed';

export default function GuidedWorkoutPage() {
  const router = useRouter();
  const params = useParams();
  const workoutId = params.id as string;
  const dayOfWeek = params.dayOfWeek as string;
  const { user, isAuthenticated, isHydrated } = useAuth();
  
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [workoutDay, setWorkoutDay] = useState<WorkoutDay | null>(null);
  const [lastExecutions, setLastExecutions] = useState<Record<string, LastExecution>>({});
  const [state, setState] = useState<WorkoutState>('preparation');
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [currentSet, setCurrentSet] = useState(1);
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [restTimeRemaining, setRestTimeRemaining] = useState(0);
  const [isResting, setIsResting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isHydrated) return;

    if (!isAuthenticated || !user) {
      router.push('/login');
      return;
    }

    if (user.role !== 'ALUNO') {
      router.push('/workouts');
      return;
    }

    fetchWorkoutData();
  }, [isAuthenticated, user, isHydrated, router, workoutId, dayOfWeek]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (startTime && state === 'execution') {
      interval = setInterval(() => {
        const elapsed = Math.floor((new Date().getTime() - startTime.getTime()) / 1000);
        setElapsedTime(elapsed);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [startTime, state]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (state === 'rest' && restTimeRemaining > 0) {
      interval = setInterval(() => {
        setRestTimeRemaining((prev) => {
          if (prev <= 1) {
            // Quando o timer chegar a zero, voltar para execução automaticamente
            setIsResting(false);
            setState('execution');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [state, restTimeRemaining]);

  // Função helper para normalizar imagens
  const normalizeImages = (images: any): string[] => {
    if (!images) return [];
    if (Array.isArray(images)) return images;
    if (typeof images === 'string') {
      try {
        const parsed = JSON.parse(images);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  };

  const fetchWorkoutData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Buscar treino completo
      const workoutResponse = await api.get(`/workouts/${workoutId}`);
      const workoutData = workoutResponse.data?.data || workoutResponse.data;
      setWorkout(workoutData);

      // Buscar treino do dia específico
      const dayResponse = await api.get(`/workouts/${workoutId}/day/${dayOfWeek}`);
      const dayData = dayResponse.data?.data || dayResponse.data;
      
      // Normalizar imagens para cada exercício
      if (dayData.workoutExercises) {
        dayData.workoutExercises = dayData.workoutExercises.map((we: any) => {
          if (we.exercise) {
            we.exercise.images = normalizeImages(we.exercise.images);
          }
          return we;
        });
      }
      
      setWorkoutDay(dayData);

      // Buscar últimas execuções
      try {
        const lastExecutionsResponse = await api.get(`/workouts/${workoutId}/day/${dayOfWeek}/last-executions`);
        const lastExecutionsData = lastExecutionsResponse.data?.data || lastExecutionsResponse.data;
        setLastExecutions(lastExecutionsData || {});
      } catch (err) {
        // Se não houver execuções anteriores, continuar normalmente
        console.log('Nenhuma execução anterior encontrada');
      }
    } catch (err: any) {
      console.error('Erro ao buscar treino:', err);
      setError(err.response?.data?.message || 'Erro ao carregar treino');
    } finally {
      setLoading(false);
    }
  };

  const startWorkout = () => {
    setStartTime(new Date());
    setState('execution');
    setCurrentExerciseIndex(0);
    setCurrentSet(1);
  };

  const saveExecution = async (workoutExerciseId: string) => {
    const currentExercise = workoutDay?.workoutExercises.find(ex => ex.id === workoutExerciseId);
    if (!currentExercise) return;

    try {
      await api.post(`/workouts/${workoutId}/executions`, {
        workoutExerciseId,
        setsCompleted: currentExercise.sets,
        repsCompleted: currentExercise.reps,
        weightUsed: currentExercise.weight,
      });
    } catch (error) {
      console.error('Erro ao salvar execução:', error);
    }
  };

  const completeSet = async () => {
    const currentExercise = workoutDay?.workoutExercises[currentExerciseIndex];
    if (!currentExercise) return;

    // Salvar execução quando completar todas as séries
    if (currentSet === currentExercise.sets) {
      await saveExecution(currentExercise.id);
    }

    if (currentSet < currentExercise.sets) {
      // Avançar para próxima série
      setCurrentSet(currentSet + 1);
      // Iniciar descanso se houver tempo de descanso configurado
      if (currentExercise.restSeconds && currentExercise.restSeconds > 0) {
        setIsResting(true);
        setRestTimeRemaining(currentExercise.restSeconds);
        setState('rest');
      }
    } else {
      // Avançar para próximo exercício
      if (currentExerciseIndex < (workoutDay?.workoutExercises.length || 0) - 1) {
        setCurrentExerciseIndex(currentExerciseIndex + 1);
        setCurrentSet(1);
        // Iniciar descanso entre exercícios
        const nextExercise = workoutDay?.workoutExercises[currentExerciseIndex + 1];
        if (nextExercise?.restSeconds && nextExercise.restSeconds > 0) {
          setIsResting(true);
          setRestTimeRemaining(nextExercise.restSeconds);
          setState('rest');
        }
      } else {
        // Treino completo
        setState('completed');
      }
    }
  };

  const skipExercise = () => {
    if (currentExerciseIndex < (workoutDay?.workoutExercises.length || 0) - 1) {
      setCurrentExerciseIndex(currentExerciseIndex + 1);
      setCurrentSet(1);
      setIsResting(false);
      setRestTimeRemaining(0);
    } else {
      setState('completed');
    }
  };

  const skipRest = () => {
    setIsResting(false);
    setRestTimeRemaining(0);
    setState('execution');
  };

  const postponeWorkout = async () => {
    // Salvar progresso antes de sair
    if (currentExerciseIndex > 0 || currentSet > 1) {
      try {
        // Salvar execuções completadas até agora
        const completedExercises = workoutDay?.workoutExercises.slice(0, currentExerciseIndex) || [];
        for (const exercise of completedExercises) {
          await saveExecution(exercise.id);
        }
        // Se estiver no meio de um exercício, salvar também
        if (currentExercise && currentSet > 1) {
          await saveExecution(currentExercise.id);
        }
      } catch (error) {
        console.error('Erro ao salvar progresso:', error);
      }
    }
    router.push(`/workouts/${workoutId}/day/${dayOfWeek}`);
  };

  const saveProgress = async () => {
    try {
      // Salvar todas as execuções completadas até agora
      const completedExercises = workoutDay?.workoutExercises.slice(0, currentExerciseIndex) || [];
      for (const exercise of completedExercises) {
        await saveExecution(exercise.id);
      }
      // Se estiver no meio de um exercício, salvar também
      if (currentExercise && currentSet > 1) {
        await saveExecution(currentExercise.id);
      }
      alert('Progresso salvo com sucesso!');
    } catch (error) {
      console.error('Erro ao salvar progresso:', error);
      alert('Erro ao salvar progresso. Tente novamente.');
    }
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const getDayLabel = (dayOfWeek: string) => {
    return DAYS_OF_WEEK.find(d => d.value === dayOfWeek)?.label || dayOfWeek;
  };

  const calculateEstimatedTime = () => {
    if (!workoutDay) return 0;
    return workoutDay.workoutExercises.reduce((total, ex) => {
      const exerciseTime = (ex.sets * 30) + (ex.restSeconds || 0) * (ex.sets - 1);
      return total + exerciseTime;
    }, 0);
  };

  if (!isHydrated || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (!isAuthenticated || !user || user.role !== 'ALUNO') {
    return null;
  }

  if (error || !workoutDay || !workout) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center gap-4 mb-6">
            <HomeButton />
            <Button variant="outline" onClick={() => router.push('/workouts')}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar
            </Button>
          </div>
          <Card>
            <CardContent className="p-8 text-center">
              <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Erro ao carregar treino</h3>
              <p className="text-gray-600">{error || 'Treino não encontrado'}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const currentExercise = workoutDay.workoutExercises[currentExerciseIndex];
  const lastExecution = currentExercise ? lastExecutions[currentExercise.id] : null;
  const totalExercises = workoutDay.workoutExercises.length;
  const progressPercentage = ((currentExerciseIndex + 1) / totalExercises) * 100;

  // Verificação de segurança: se não houver exercício atual, mostrar erro
  if (!currentExercise) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center gap-4 mb-6">
            <HomeButton />
            <Button variant="outline" onClick={() => router.push('/workouts')}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar
            </Button>
          </div>
          <Card>
            <CardContent className="p-8 text-center">
              <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Exercício não encontrado</h3>
              <p className="text-gray-600">Não foi possível carregar o exercício atual.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Tela de Preparação
  if (state === 'preparation') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center gap-4 mb-6">
            <HomeButton />
            <Button variant="outline" onClick={() => router.push(`/workouts/${workoutId}/day/${dayOfWeek}`)}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar
            </Button>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <h1 className="text-4xl font-bold text-gray-900 mb-2">{workout.name}</h1>
            <p className="text-lg text-gray-600">{getDayLabel(dayOfWeek)}</p>
            {workoutDay.name && (
              <p className="text-md text-gray-500 mt-1">{workoutDay.name}</p>
            )}
          </motion.div>

          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-2xl">Prepare-se para o treino!</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <Clock className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                  <p className="text-sm text-gray-600">Duração Estimada</p>
                  <p className="text-2xl font-bold text-gray-900">{formatTime(calculateEstimatedTime())}</p>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <Dumbbell className="w-8 h-8 text-green-600 mx-auto mb-2" />
                  <p className="text-sm text-gray-600">Total de Exercícios</p>
                  <p className="text-2xl font-bold text-gray-900">{totalExercises}</p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="font-semibold text-gray-900 mb-2">Exercícios do treino:</p>
                {workoutDay.workoutExercises.map((ex, index) => (
                  <div key={ex.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold">
                        {index + 1}
                      </div>
                      <span className="font-medium text-gray-900">{ex.exercise.name}</span>
                    </div>
                    <Badge variant="outline">
                      {ex.sets}x{ex.reps}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-4">
            <Button
              variant="outline"
              onClick={postponeWorkout}
              className="flex-1"
            >
              <Save className="w-4 h-4 mr-2" />
              Salvar e Sair
            </Button>
            <Button
              onClick={startWorkout}
              className="flex-1 bg-blue-600 hover:bg-blue-700"
              size="lg"
            >
              <Play className="w-5 h-5 mr-2" />
              Começar Treino
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Tela de Descanso
  if (state === 'rest') {
    const restPercentage = currentExercise.restSeconds 
      ? ((restTimeRemaining / currentExercise.restSeconds) * 100) 
      : 0;
    const nextSet = currentSet + 1;
    const isLastSet = currentSet >= currentExercise.sets;
    const nextExerciseIndex = isLastSet ? currentExerciseIndex + 1 : currentExerciseIndex;
    const nextExercise = isLastSet 
      ? workoutDay?.workoutExercises[nextExerciseIndex] 
      : currentExercise;

    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-600 via-blue-500 to-blue-700 flex items-center justify-center p-4">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="max-w-2xl w-full text-center"
        >
          {/* Header com Informações */}
          <div className="mb-8">
            <div className="flex items-center justify-center gap-3 mb-6">
              <Timer className="w-8 h-8 text-blue-100" />
              <h2 className="text-3xl font-bold text-white">Intervalo de Descanso</h2>
            </div>
            
            {/* Informações do Progresso */}
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 mb-6">
              <div className="flex items-center justify-center gap-4 text-blue-100 text-sm mb-2">
                <span>Exercício {currentExerciseIndex + 1}/{totalExercises}</span>
                <span>•</span>
                <span>
                  {isLastSet 
                    ? `Próximo: ${nextExercise?.exercise.name || 'Treino completo'}`
                    : `Série ${nextSet}/${currentExercise.sets}`
                  }
                </span>
              </div>
            </div>
          </div>

          {/* Timer Principal */}
          <div className="mb-8">
            {/* Círculo de Progresso */}
            <div className="relative w-64 h-64 mx-auto mb-6">
              <svg className="transform -rotate-90 w-full h-full">
                {/* Círculo de fundo */}
                <circle
                  cx="128"
                  cy="128"
                  r="120"
                  stroke="rgba(255, 255, 255, 0.2)"
                  strokeWidth="8"
                  fill="none"
                />
                {/* Círculo de progresso */}
                <motion.circle
                  cx="128"
                  cy="128"
                  r="120"
                  stroke="white"
                  strokeWidth="8"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 120}
                  initial={{ strokeDashoffset: 2 * Math.PI * 120 }}
                  animate={{ 
                    strokeDashoffset: 2 * Math.PI * 120 * (1 - restPercentage / 100)
                  }}
                  transition={{ duration: 1, ease: "linear" }}
                />
              </svg>
              
              {/* Timer no centro */}
              <div className="absolute inset-0 flex items-center justify-center">
                <motion.div
                  key={restTimeRemaining}
                  initial={{ scale: 1.1 }}
                  animate={{ scale: 1 }}
                  className="text-center"
                >
                  <div className="text-7xl font-bold text-white mb-2">
                    {formatTime(restTimeRemaining)}
                  </div>
                  <div className="text-blue-100 text-sm">
                    de {formatTime(currentExercise.restSeconds || 60)}
                  </div>
                </motion.div>
              </div>
            </div>

            {/* Barra de Progresso Linear */}
            <div className="w-full max-w-md mx-auto mb-6">
              <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-white rounded-full"
                  initial={{ width: `${restPercentage}%` }}
                  animate={{ width: `${restPercentage}%` }}
                  transition={{ duration: 1, ease: "linear" }}
                />
              </div>
            </div>

            {/* Mensagem Motivacional */}
            <motion.p
              key={Math.floor(restTimeRemaining / 10)}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-blue-100 text-lg mb-6"
            >
              {restTimeRemaining > 30 
                ? '💪 Respire fundo e prepare-se para a próxima série'
                : restTimeRemaining > 10
                ? '⚡ Quase lá! Prepare-se para continuar'
                : '🔥 Pronto para continuar!'
              }
            </motion.p>
          </div>

          {/* Informações do Próximo Exercício/Série */}
          {nextExercise && (
            <Card className="bg-white/10 backdrop-blur-sm border-white/20 mb-6">
              <CardContent className="p-6">
                <div className="flex items-center justify-between text-white">
                  <div className="text-left">
                    <p className="text-sm text-blue-100 mb-1">
                      {isLastSet ? 'Próximo Exercício' : 'Próxima Série'}
                    </p>
                    <p className="text-xl font-bold">
                      {isLastSet ? nextExercise.exercise.name : currentExercise.exercise.name}
                    </p>
                    {!isLastSet && (
                      <p className="text-sm text-blue-100 mt-1">
                        {currentExercise.reps} repetições
                        {currentExercise.weight && ` • ${currentExercise.weight} kg`}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-bold text-white">
                      {isLastSet ? nextExerciseIndex + 1 : currentExerciseIndex + 1}
                    </div>
                    <div className="text-xs text-blue-100">de {totalExercises}</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Botões de Ação */}
          <div className="flex gap-4 justify-center flex-wrap">
            <Button
              onClick={() => {
                // Diminuir 15 segundos do descanso (mínimo 0)
                setRestTimeRemaining(prev => Math.max(0, prev - 15));
              }}
              variant="outline"
              className="bg-white/10 text-white border-white/30 hover:bg-white/20"
              size="lg"
              disabled={restTimeRemaining <= 0}
            >
              <Clock className="w-4 h-4 mr-2" />
              -15s
            </Button>
            <Button
              onClick={() => {
                // Adicionar 15 segundos ao descanso
                setRestTimeRemaining(prev => prev + 15);
              }}
              variant="outline"
              className="bg-white/10 text-white border-white/30 hover:bg-white/20"
              size="lg"
            >
              <Clock className="w-4 h-4 mr-2" />
              +15s
            </Button>
            <Button
              onClick={skipRest}
              variant="outline"
              className="bg-white text-blue-700 hover:bg-blue-50 border-white"
              size="lg"
            >
              <SkipForward className="w-4 h-4 mr-2" />
              Pular Descanso
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  // Tela de Treino Completo
  if (state === 'completed') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-white flex items-center justify-center">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center max-w-md mx-auto px-4"
        >
          <CheckCircle className="w-24 h-24 text-green-600 mx-auto mb-4" />
          <h2 className="text-4xl font-bold text-gray-900 mb-2">Treino Concluído!</h2>
          <p className="text-gray-600 mb-6">
            Parabéns! Você completou todos os exercícios em {formatTime(elapsedTime)}.
          </p>
          <div className="flex gap-4">
            <Button
              variant="outline"
              onClick={() => router.push(`/workouts/${workoutId}/day/${dayOfWeek}`)}
              className="flex-1"
            >
              Ver Detalhes
            </Button>
            <Button
              onClick={() => router.push('/workouts')}
              className="flex-1 bg-blue-600 hover:bg-blue-700"
            >
              Voltar para Treinos
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  // Tela de Execução (estado principal)
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header com Progresso */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="text-white hover:bg-white/20"
                onClick={postponeWorkout}
              >
                <X className="w-4 h-4" />
              </Button>
              <span className="text-sm">
                Exercício {currentExerciseIndex + 1}/{totalExercises} | Série {currentSet}/{currentExercise.sets}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Timer className="w-4 h-4" />
              <span className="text-sm">{formatTime(elapsedTime)}</span>
            </div>
          </div>
          <div className="w-full bg-white/20 rounded-full h-2">
            <motion.div
              className="bg-white h-2 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progressPercentage}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>
      </div>

      {/* Conteúdo Principal */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <motion.div
          key={currentExercise.id}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          className="mb-6"
        >
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              {currentExercise.exercise.name}
            </h2>
            {currentExerciseIndex === 0 && currentSet === 1 && (
              <p className="text-lg text-blue-600 font-semibold">
                Prepare-se para o primeiro exercício!
              </p>
            )}
          </div>

          {/* Imagem do Exercício */}
          <Card className="mb-6">
            <CardContent className="p-6">
              {(() => {
                // Garantir que images seja sempre um array
                const exerciseImages = normalizeImages(currentExercise.exercise.images);
                
                if (exerciseImages.length > 0) {
                  return (
                    <div className="space-y-4">
                      {exerciseImages.length === 1 ? (
                        // Uma única imagem - mostrar grande
                        <div className="relative aspect-video rounded-lg overflow-hidden bg-gray-100">
                          <AuthenticatedImage
                            src={exerciseImages[0]}
                            alt={currentExercise.exercise.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : exerciseImages.length === 2 ? (
                        // Duas imagens - mostrar lado a lado (antes/depois)
                        <div className="grid grid-cols-2 gap-4">
                          {exerciseImages.map((imageUrl, index) => (
                            <div key={index} className="relative aspect-square rounded-lg overflow-hidden bg-gray-100">
                              <AuthenticatedImage
                                src={imageUrl}
                                alt={`${currentExercise.exercise.name} - ${index === 0 ? 'Posição Inicial' : 'Posição Final'}`}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute bottom-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
                                {index === 0 ? 'Início' : 'Fim'}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        // Múltiplas imagens - mostrar as primeiras 2 e indicador
                        <div className="space-y-2">
                          <div className="grid grid-cols-2 gap-4">
                            {exerciseImages.slice(0, 2).map((imageUrl, index) => (
                              <div key={index} className="relative aspect-square rounded-lg overflow-hidden bg-gray-100">
                                <AuthenticatedImage
                                  src={imageUrl}
                                  alt={`${currentExercise.exercise.name} - Posição ${index + 1}`}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            ))}
                          </div>
                          {exerciseImages.length > 2 && (
                            <p className="text-xs text-gray-500 text-center">
                              +{exerciseImages.length - 2} imagens adicionais
                            </p>
                          )}
                        </div>
                      )}
                      {currentExercise.exercise.videoUrl && (
                        <div className="mt-4 flex justify-center">
                          <Button
                            variant="outline"
                            onClick={() => window.open(currentExercise.exercise.videoUrl, '_blank')}
                          >
                            <Play className="w-4 h-4 mr-2" />
                            Ver Vídeo do Exercício
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                } else if (currentExercise.exercise.videoUrl) {
                  return (
                    <div className="aspect-video rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center">
                      <Button
                        variant="outline"
                        onClick={() => window.open(currentExercise.exercise.videoUrl, '_blank')}
                      >
                        <Play className="w-4 h-4 mr-2" />
                        Ver Vídeo do Exercício
                      </Button>
                    </div>
                  );
                } else {
                  return (
                    <div className="aspect-video rounded-lg bg-gray-100 flex items-center justify-center">
                      <Dumbbell className="w-24 h-24 text-gray-400" />
                    </div>
                  );
                }
              })()}
            </CardContent>
          </Card>

          {/* Métricas do Exercício */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Métricas do Exercício</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <Repeat className="w-6 h-6 text-blue-600 mx-auto mb-2" />
                  <p className="text-sm text-gray-600">Repetições</p>
                  <p className="text-xl font-bold text-gray-900">{currentExercise.reps}</p>
                </div>
                {currentExercise.weight && (
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <Weight className="w-6 h-6 text-green-600 mx-auto mb-2" />
                    <p className="text-sm text-gray-600">Peso Sugerido</p>
                    <p className="text-xl font-bold text-gray-900">{currentExercise.weight} kg</p>
                  </div>
                )}
                {currentExercise.restSeconds && (
                  <div className="text-center p-4 bg-orange-50 rounded-lg">
                    <Timer className="w-6 h-6 text-orange-600 mx-auto mb-2" />
                    <p className="text-sm text-gray-600">Descanso</p>
                    <p className="text-xl font-bold text-gray-900">{currentExercise.restSeconds}s</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Histórico da Última Sessão */}
          {lastExecution && (
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="text-sm">Última Sessão</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <Repeat className="w-4 h-4 text-gray-600" />
                    <span className="text-gray-900">{lastExecution.repsCompleted}</span>
                  </div>
                  {lastExecution.weightUsed && (
                    <div className="flex items-center gap-2">
                      <Weight className="w-4 h-4 text-gray-600" />
                      <span className="text-gray-900">{lastExecution.weightUsed} kg</span>
                    </div>
                  )}
                  <span className="text-gray-500 text-xs ml-auto">
                    {new Date(lastExecution.executedAt).toLocaleDateString('pt-BR')}
                  </span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Botões de Ação */}
          <div className="space-y-3">
            <div className="flex gap-4">
              <Button
                variant="outline"
                onClick={skipExercise}
                className="flex-1"
              >
                <SkipForward className="w-4 h-4 mr-2" />
                Pular
              </Button>
              <Button
                onClick={completeSet}
                className="flex-1 bg-blue-600 hover:bg-blue-700"
                size="lg"
              >
                <CheckCircle className="w-5 h-5 mr-2" />
                Marcar como Completo
              </Button>
            </div>
            <Button
              variant="outline"
              onClick={saveProgress}
              className="w-full"
            >
              <Save className="w-4 h-4 mr-2" />
              Salvar Progresso
            </Button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

