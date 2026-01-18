'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { HomeButton } from '@/components/navigation/HomeButton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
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
  Calendar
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
  completed?: boolean;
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

const DAYS_OF_WEEK = [
  { value: 'MONDAY', label: 'Segunda-feira' },
  { value: 'TUESDAY', label: 'Terça-feira' },
  { value: 'WEDNESDAY', label: 'Quarta-feira' },
  { value: 'THURSDAY', label: 'Quinta-feira' },
  { value: 'FRIDAY', label: 'Sexta-feira' },
  { value: 'SATURDAY', label: 'Sábado' },
  { value: 'SUNDAY', label: 'Domingo' },
];

export default function WorkoutDayPage() {
  const router = useRouter();
  const params = useParams();
  const workoutId = params.id as string;
  const dayOfWeek = params.dayOfWeek as string;
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [workoutDay, setWorkoutDay] = useState<WorkoutDay | null>(null);
  const [completedExercises, setCompletedExercises] = useState<Set<string>>(new Set());
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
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

    fetchWorkoutDay();
  }, [isAuthenticated, user, isHydrated, router, workoutId, dayOfWeek]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (startTime) {
      interval = setInterval(() => {
        const elapsed = Math.floor((new Date().getTime() - startTime.getTime()) / 1000);
        setElapsedTime(elapsed);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [startTime]);

  const fetchWorkoutDay = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Buscar treino completo primeiro
      const workoutResponse = await api.get(`/workouts/${workoutId}`);
      const workoutData = workoutResponse.data?.data || workoutResponse.data;
      setWorkout(workoutData);

      // Buscar treino do dia específico
      try {
        const dayResponse = await api.get(`/workouts/${workoutId}/day/${dayOfWeek}`);
        const dayData = dayResponse.data?.data || dayResponse.data;
        setWorkoutDay(dayData);
      } catch (dayErr: any) {
        // Se o dia não existe, verificar se há outros dias disponíveis
        if (dayErr.response?.status === 404) {
          const availableDays = workoutData.workoutDays?.map((day: any) => day.dayOfWeek) || [];
          if (availableDays.length > 0) {
            setError(`Este treino não possui um dia configurado para ${getDayLabel(dayOfWeek)}.`);
          } else {
            setError('Este treino não possui dias configurados.');
          }
        } else {
          throw dayErr;
        }
      }
    } catch (err: any) {
      console.error('Erro ao buscar treino:', err);
      if (!error) {
        setError(err.response?.data?.message || 'Erro ao carregar treino');
      }
    } finally {
      setLoading(false);
    }
  };

  const getDayLabel = (dayOfWeek: string) => {
    return DAYS_OF_WEEK.find(d => d.value === dayOfWeek)?.label || dayOfWeek;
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

  const formatRestTime = (seconds?: number) => {
    if (!seconds) return 'Sem descanso';
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return secs > 0 ? `${minutes}m ${secs}s` : `${minutes}m`;
  };

  const toggleExerciseComplete = (exerciseId: string) => {
    const newCompleted = new Set(completedExercises);
    if (newCompleted.has(exerciseId)) {
      newCompleted.delete(exerciseId);
    } else {
      newCompleted.add(exerciseId);
    }
    setCompletedExercises(newCompleted);
  };

  const startWorkout = () => {
    setStartTime(new Date());
    setElapsedTime(0);
  };

  const totalExercises = workoutDay?.workoutExercises.length || 0;
  const completedCount = completedExercises.size;
  const progressPercentage = totalExercises > 0 ? (completedCount / totalExercises) * 100 : 0;

  if (!isHydrated || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (!isAuthenticated || !user || user.role !== 'ALUNO') {
    return null;
  }

  if (error || !workoutDay || !workout) {
    const availableDays = workout?.workoutDays?.map((day: any) => day.dayOfWeek) || [];
    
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
              <p className="text-gray-600 mb-4">{error || 'Treino não encontrado'}</p>
              {availableDays.length > 0 && (
                <div className="mt-6">
                  <p className="text-sm text-gray-600 mb-3">Dias disponíveis neste treino:</p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {workout.workoutDays?.map((day: any) => (
                      <Button
                        key={day.dayOfWeek}
                        variant="outline"
                        onClick={() => router.push(`/workouts/${workoutId}/day/${day.dayOfWeek}`)}
                      >
                        {day.name || getDayLabel(day.dayOfWeek)}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const estimatedTime = workoutDay.workoutExercises.reduce((total, ex) => {
    const exerciseTime = (ex.sets * 30) + (ex.restSeconds || 0) * (ex.sets - 1);
    return total + exerciseTime;
  }, 0);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header Motivacional */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center gap-4 mb-4">
            <HomeButton />
            <Button
              variant="ghost"
              className="text-white hover:bg-white/20"
              onClick={() => router.push('/workouts')}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar
            </Button>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold mb-2">{workout.name}</h1>
              <div className="flex items-center gap-4 text-blue-100">
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  <span>{getDayLabel(dayOfWeek)}</span>
                </div>
                {workoutDay.name && (
                  <div className="flex items-center gap-2">
                    <Dumbbell className="w-5 h-5" />
                    <span>{workoutDay.name}</span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  <span>Tempo estimado: {formatTime(estimatedTime)}</span>
                </div>
              </div>
            </div>
            {!startTime && (
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  size="lg"
                  className="bg-white/10 text-white border-white/30 hover:bg-white/20"
                  onClick={() => router.push(`/workouts/${workoutId}/day/${dayOfWeek}/guided`)}
                >
                  <Play className="w-5 h-5 mr-2" />
                  Modo Guiado
                </Button>
                <Button
                  size="lg"
                  className="bg-white text-blue-600 hover:bg-blue-50"
                  onClick={startWorkout}
                >
                  <Play className="w-5 h-5 mr-2" />
                  Iniciar Treino
                </Button>
              </div>
            )}
          </div>

          {/* Progresso */}
          {startTime && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-4">
                  <span className="text-lg font-semibold">
                    {completedCount} de {totalExercises} exercícios completos
                  </span>
                  <Badge variant="secondary" className="bg-white/20 text-white">
                    {Math.round(progressPercentage)}%
                  </Badge>
                </div>
                <div className="flex items-center gap-2">
                  <Timer className="w-5 h-5" />
                  <span className="text-lg font-semibold">{formatTime(elapsedTime)}</span>
                </div>
              </div>
              <div className="w-full bg-white/20 rounded-full h-3">
                <motion.div
                  className="bg-white h-3 rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPercentage}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
            </motion.div>
          )}
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Lista de Exercícios */}
        <div className="space-y-4">
          {workoutDay.workoutExercises
            .sort((a, b) => a.order - b.order)
            .map((workoutExercise, index) => {
              const isCompleted = completedExercises.has(workoutExercise.id);
              const exercise = workoutExercise.exercise;

              return (
                <motion.div
                  key={workoutExercise.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className={`${isCompleted ? 'border-green-500 bg-green-50' : ''}`}>
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-600 text-white font-bold">
                              {index + 1}
                            </div>
                            <CardTitle className="text-xl">{exercise.name}</CardTitle>
                            {isCompleted && (
                              <Badge className="bg-green-600">
                                <CheckCircle className="w-3 h-3 mr-1" />
                                Completo
                              </Badge>
                            )}
                          </div>
                          {exercise.description && (
                            <p className="text-sm text-gray-600 ml-11">{exercise.description}</p>
                          )}
                        </div>
                        <Button
                          variant={isCompleted ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => toggleExerciseComplete(workoutExercise.id)}
                        >
                          {isCompleted ? (
                            <>
                              <Check className="w-4 h-4 mr-2" />
                              Completo
                            </>
                          ) : (
                            <>
                              <CheckCircle className="w-4 h-4 mr-2" />
                              Marcar como Completo
                            </>
                          )}
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                        <div className="flex items-center gap-2">
                          <Repeat className="w-5 h-5 text-gray-600" />
                          <div>
                            <p className="text-xs text-gray-600">Séries</p>
                            <p className="font-semibold text-gray-900">{workoutExercise.sets}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Dumbbell className="w-5 h-5 text-gray-600" />
                          <div>
                            <p className="text-xs text-gray-600">Repetições</p>
                            <p className="font-semibold text-gray-900">{workoutExercise.reps}</p>
                          </div>
                        </div>
                        {workoutExercise.weight && (
                          <div className="flex items-center gap-2">
                            <Weight className="w-5 h-5 text-gray-600" />
                            <div>
                              <p className="text-xs text-gray-600">Carga</p>
                              <p className="font-semibold text-gray-900">{workoutExercise.weight} kg</p>
                            </div>
                          </div>
                        )}
                        {workoutExercise.restSeconds && (
                          <div className="flex items-center gap-2">
                            <Timer className="w-5 h-5 text-gray-600" />
                            <div>
                              <p className="text-xs text-gray-600">Descanso</p>
                              <p className="font-semibold text-gray-900">
                                {formatRestTime(workoutExercise.restSeconds)}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>

                      {exercise.targetMuscles && exercise.targetMuscles.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-4">
                          {exercise.targetMuscles.map((muscle, idx) => (
                            <Badge key={idx} variant="secondary">
                              {muscle}
                            </Badge>
                          ))}
                        </div>
                      )}

                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => router.push(`/exercises/${exercise.id}`)}
                        >
                          Ver Detalhes
                        </Button>
                        {exercise.videoUrl && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.open(exercise.videoUrl, '_blank')}
                          >
                            Ver Vídeo
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => router.push(`/workouts/${workoutId}/exercises/${workoutExercise.id}/execute`)}
                        >
                          Registrar Execução
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
        </div>

        {/* Mensagem de Conclusão */}
        {completedCount === totalExercises && totalExercises > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mt-8"
          >
            <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white">
              <CardContent className="p-8 text-center">
                <CheckCircle className="w-16 h-16 mx-auto mb-4" />
                <h2 className="text-2xl font-bold mb-2">Parabéns! Treino Concluído! 🎉</h2>
                <p className="text-green-100 mb-4">
                  Você completou todos os {totalExercises} exercícios em {formatTime(elapsedTime)}
                </p>
                <Button
                  variant="secondary"
                  onClick={() => router.push(`/workouts/${workoutId}/feedback`)}
                >
                  Enviar Feedback
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  );
}

