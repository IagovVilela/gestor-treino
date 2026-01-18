'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Check, Play, Clock, AlertCircle } from 'lucide-react';
import { HomeButton } from '@/components/navigation/HomeButton';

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
    videoUrl?: string;
  };
}

interface WorkoutDay {
  id: string;
  dayOfWeek: string;
  name?: string;
  workoutExercises: WorkoutExercise[];
}

interface ExecutionData {
  workoutExerciseId: string;
  setsCompleted: number;
  repsCompleted: number;
  weightUsed?: number;
  rpe?: number;
  pain?: boolean;
  observations?: string;
}

interface Workout {
  id: string;
  name: string;
  description?: string;
  workoutDays?: Array<{
    dayOfWeek: string;
    name?: string;
  }>;
}

export default function ExecuteWorkoutPage() {
  const router = useRouter();
  const params = useParams();
  const workoutId = params.id as string;
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [workoutDay, setWorkoutDay] = useState<WorkoutDay | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<string>('');
  const [executions, setExecutions] = useState<Record<string, ExecutionData>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isHydrated) return;

    if (!isAuthenticated || !user) {
      router.push('/login');
      return;
    }

    if (user.role !== 'ALUNO') {
      router.push(`/workouts/${workoutId}`);
      return;
    }

    fetchWorkout();
  }, [isAuthenticated, user, isHydrated, router, workoutId]);

  const fetchWorkout = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Buscar treino completo primeiro para obter os dias disponíveis
      const workoutResponse = await api.get(`/workouts/${workoutId}`);
      const workoutData = workoutResponse.data?.data || workoutResponse.data;
      setWorkout(workoutData);

      // Obter dias disponíveis
      const availableDays = workoutData.workoutDays?.map((day: any) => day.dayOfWeek) || [];
      
      if (availableDays.length === 0) {
        setError('Este treino não possui dias configurados.');
        return;
      }

      // Por padrão, buscar o treino do dia atual, ou o primeiro dia disponível
      const today = new Date().getDay();
      const dayMap: Record<number, string> = {
        0: 'SUNDAY',
        1: 'MONDAY',
        2: 'TUESDAY',
        3: 'WEDNESDAY',
        4: 'THURSDAY',
        5: 'FRIDAY',
        6: 'SATURDAY',
      };
      const todayDay = dayMap[today];
      
      // Se o dia atual existe no treino, usar ele. Caso contrário, usar o primeiro dia disponível
      const dayToLoad = availableDays.includes(todayDay) ? todayDay : availableDays[0];
      setSelectedDay(dayToLoad);
      
      if (dayToLoad) {
        await fetchWorkoutDay(dayToLoad);
      }
    } catch (err: any) {
      console.error('Erro ao buscar treino:', err);
      setError(err.response?.data?.message || 'Erro ao carregar treino');
    } finally {
      setLoading(false);
    }
  };

  const fetchWorkoutDay = async (dayOfWeek: string) => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get(`/workouts/${workoutId}/day/${dayOfWeek}`);
      const data = response.data?.data || response.data;
      setWorkoutDay(data);

      // Inicializar execuções com valores padrão
      const initialExecutions: Record<string, ExecutionData> = {};
      data.workoutExercises.forEach((ex: WorkoutExercise) => {
        initialExecutions[ex.id] = {
          workoutExerciseId: ex.id,
          setsCompleted: ex.sets,
          repsCompleted: ex.reps,
          weightUsed: ex.weight,
          rpe: undefined,
          pain: false,
          observations: '',
        };
      });
      setExecutions(initialExecutions);
    } catch (err: any) {
      console.error('Erro ao buscar treino do dia:', err);
      setError(err.response?.data?.message || 'Erro ao carregar treino do dia');
    } finally {
      setLoading(false);
    }
  };

  const handleDayChange = (dayOfWeek: string) => {
    setSelectedDay(dayOfWeek);
    fetchWorkoutDay(dayOfWeek);
  };

  const updateExecution = (exerciseId: string, field: string, value: any) => {
    setExecutions({
      ...executions,
      [exerciseId]: {
        ...executions[exerciseId],
        [field]: value,
      },
    });
  };

  const saveExecution = async (exerciseId: string) => {
    const execution = executions[exerciseId];
    if (!execution) return;

    setSaving(true);
    try {
      await api.post('/workouts/executions', {
        workoutExerciseId: execution.workoutExerciseId,
        setsCompleted: execution.setsCompleted,
        repsCompleted: execution.repsCompleted,
        weightUsed: execution.weightUsed,
        rpe: execution.rpe,
        pain: execution.pain,
        observations: execution.observations,
      });
      // Mostrar feedback de sucesso
      alert('Execução registrada com sucesso!');
    } catch (error) {
      console.error('Erro ao salvar execução:', error);
      alert('Erro ao salvar execução. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const getDayName = (day: string) => {
    const days: Record<string, string> = {
      MONDAY: 'Segunda-feira',
      TUESDAY: 'Terça-feira',
      WEDNESDAY: 'Quarta-feira',
      THURSDAY: 'Quinta-feira',
      FRIDAY: 'Sexta-feira',
      SATURDAY: 'Sábado',
      SUNDAY: 'Domingo',
    };
    return days[day] || day;
  };

  const DAYS_OF_WEEK = [
    'MONDAY',
    'TUESDAY',
    'WEDNESDAY',
    'THURSDAY',
    'FRIDAY',
    'SATURDAY',
    'SUNDAY',
  ];

  if (!isHydrated || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <p className="text-gray-600">Carregando...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user || user.role !== 'ALUNO') {
    return null;
  }

  if (error && !workoutDay) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center gap-4 mb-6">
            <HomeButton />
            <Button variant="outline" onClick={() => router.back()}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar
            </Button>
          </div>
          <Card>
            <CardContent className="p-8 text-center">
              <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Erro ao carregar treino</h3>
              <p className="text-gray-600 mb-4">{error}</p>
              {workout && workout.workoutDays && workout.workoutDays.length > 0 && (
                <div className="mt-6">
                  <p className="text-sm text-gray-600 mb-3">Dias disponíveis neste treino:</p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {workout.workoutDays.map((day: any) => (
                      <Button
                        key={day.dayOfWeek}
                        variant="outline"
                        onClick={() => {
                          setSelectedDay(day.dayOfWeek);
                          fetchWorkoutDay(day.dayOfWeek);
                        }}
                      >
                        {getDayName(day.dayOfWeek)}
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

  if (!workoutDay) {
    return null;
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="border-b border-gray-200 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <HomeButton />
              <Button variant="outline" onClick={() => router.back()}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Voltar
              </Button>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">
              {workoutDay.name || getDayName(workoutDay.dayOfWeek)}
            </h1>
            <div className="w-24" /> {/* Spacer */}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Selecionar Dia da Semana</CardTitle>
          </CardHeader>
          <CardContent>
            {workout && workout.workoutDays && workout.workoutDays.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {workout.workoutDays.map((day: any) => (
                  <Button
                    key={day.dayOfWeek}
                    variant={selectedDay === day.dayOfWeek ? 'default' : 'outline'}
                    onClick={() => handleDayChange(day.dayOfWeek)}
                  >
                    {day.name || getDayName(day.dayOfWeek)}
                  </Button>
                ))}
              </div>
            ) : (
              <p className="text-gray-600">Nenhum dia disponível neste treino.</p>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          {workoutDay.workoutExercises.map((workoutExercise, index) => {
            const execution = executions[workoutExercise.id];
            return (
              <Card key={workoutExercise.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg mb-1">
                        {index + 1}. {workoutExercise.exercise.name}
                      </CardTitle>
                      {workoutExercise.exercise.description && (
                        <p className="text-sm text-gray-600 mt-1">
                          {workoutExercise.exercise.description}
                        </p>
                      )}
                      <div className="flex gap-2 mt-2">
                        {workoutExercise.exercise.equipment && (
                          <span className="px-2 py-1 bg-gray-100 text-gray-900 rounded text-xs">
                            {workoutExercise.exercise.equipment}
                          </span>
                        )}
                      </div>
                    </div>
                    {workoutExercise.exercise.videoUrl && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => window.open(workoutExercise.exercise.videoUrl, '_blank')}
                      >
                        <Play className="w-4 h-4 mr-2" />
                        Ver Vídeo
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
                      <div>
                        <p className="text-xs text-gray-600 mb-1">Séries Prescritas</p>
                        <p className="text-lg font-semibold text-gray-900">
                          {workoutExercise.sets}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-600 mb-1">Repetições Prescritas</p>
                        <p className="text-lg font-semibold text-gray-900">
                          {workoutExercise.reps}
                        </p>
                      </div>
                      {workoutExercise.weight && (
                        <div>
                          <p className="text-xs text-gray-600 mb-1">Carga Sugerida</p>
                          <p className="text-lg font-semibold text-gray-900">
                            {workoutExercise.weight} kg
                          </p>
                        </div>
                      )}
                      {workoutExercise.restSeconds && (
                        <div>
                          <p className="text-xs text-gray-600 mb-1">Descanso</p>
                          <p className="text-lg font-semibold text-gray-900 flex items-center">
                            <Clock className="w-4 h-4 mr-1" />
                            {workoutExercise.restSeconds}s
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="space-y-3 pt-4 border-t border-gray-200">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-900 mb-1">
                            Séries Completadas *
                          </label>
                          <Input
                            type="number"
                            min="0"
                            max={workoutExercise.sets * 2}
                            value={execution?.setsCompleted || workoutExercise.sets}
                            onChange={(e) =>
                              updateExecution(workoutExercise.id, 'setsCompleted', parseInt(e.target.value) || 0)
                            }
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-900 mb-1">
                            Repetições Completadas *
                          </label>
                          <Input
                            type="number"
                            min="0"
                            value={execution?.repsCompleted || workoutExercise.reps}
                            onChange={(e) =>
                              updateExecution(workoutExercise.id, 'repsCompleted', parseInt(e.target.value) || 0)
                            }
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-900 mb-1">
                          Carga Utilizada (kg)
                        </label>
                        <Input
                          type="number"
                          step="0.5"
                          min="0"
                          value={execution?.weightUsed || workoutExercise.weight || ''}
                          onChange={(e) =>
                            updateExecution(
                              workoutExercise.id,
                              'weightUsed',
                              e.target.value ? parseFloat(e.target.value) : undefined,
                            )
                          }
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-900 mb-1">
                          RPE (Rate of Perceived Exertion) - 1 a 10
                        </label>
                        <Input
                          type="number"
                          min="1"
                          max="10"
                          value={execution?.rpe || ''}
                          onChange={(e) =>
                            updateExecution(workoutExercise.id, 'rpe', e.target.value ? parseInt(e.target.value) : undefined)
                          }
                          placeholder="Ex: 7"
                        />
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          id={`pain-${workoutExercise.id}`}
                          checked={execution?.pain || false}
                          onChange={(e) =>
                            updateExecution(workoutExercise.id, 'pain', e.target.checked)
                          }
                          className="w-4 h-4"
                        />
                        <label htmlFor={`pain-${workoutExercise.id}`} className="text-sm text-gray-900 flex items-center">
                          <AlertCircle className="w-4 h-4 mr-1 text-red-500" />
                          Senti dor ou desconforto
                        </label>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-900 mb-1">
                          Observações
                        </label>
                        <textarea
                          className="flex min-h-[80px] w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                          value={execution?.observations || ''}
                          onChange={(e) =>
                            updateExecution(workoutExercise.id, 'observations', e.target.value)
                          }
                          placeholder="Anotações sobre a execução..."
                        />
                      </div>

                      <Button
                        onClick={() => saveExecution(workoutExercise.id)}
                        disabled={saving}
                        className="w-full"
                      >
                        <Check className="w-4 h-4 mr-2" />
                        {saving ? 'Salvando...' : 'Salvar Execução'}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}






