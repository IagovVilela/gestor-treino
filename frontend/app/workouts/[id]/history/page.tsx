'use client';

import React, { useEffect, useState, useMemo } from 'react';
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
  Calendar,
  CheckCircle,
  Clock,
  Dumbbell,
  TrendingUp,
  BarChart3,
  Repeat,
  Weight,
  Activity
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts';

interface WorkoutExecution {
  id: string;
  executedAt: string;
  setsCompleted: number;
  repsCompleted: number;
  weightUsed?: number;
  rpe?: number;
  pain: boolean;
  observations?: string;
  workoutExercise: {
    id: string;
    sets: number;
    reps: number;
    weight?: number;
    exercise: {
      id: string;
      name: string;
    };
  };
}

interface WorkoutExercise {
  id: string;
  exercise: {
    id: string;
    name: string;
  };
  sets: number;
  reps: number;
  weight?: number;
  workoutExecutions: WorkoutExecution[];
}

interface Workout {
  id: string;
  name: string;
  description?: string;
}

export default function WorkoutHistoryPage() {
  const router = useRouter();
  const params = useParams();
  const workoutId = params.id as string;
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [workoutExercises, setWorkoutExercises] = useState<WorkoutExercise[]>([]);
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

    fetchHistory();
  }, [isAuthenticated, user, isHydrated, router, workoutId]);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError(null);

      // Buscar treino
      const workoutResponse = await api.get(`/workouts/${workoutId}`);
      const workoutData = workoutResponse.data?.data || workoutResponse.data;
      setWorkout(workoutData);

      // Buscar histórico
      const historyResponse = await api.get(`/workouts/${workoutId}/history`);
      const historyData = historyResponse.data?.data || historyResponse.data;
      setWorkoutExercises(Array.isArray(historyData) ? historyData : []);
    } catch (err: any) {
      console.error('Erro ao buscar histórico:', err);
      setError(err.response?.data?.message || 'Erro ao carregar histórico');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getRpeColor = (rpe?: number) => {
    if (!rpe) return 'bg-gray-500';
    if (rpe <= 3) return 'bg-green-500';
    if (rpe <= 5) return 'bg-yellow-500';
    if (rpe <= 7) return 'bg-orange-500';
    return 'bg-red-500';
  };

  // Agrupar execuções por data
  const executionsByDate = workoutExercises.reduce((acc, we) => {
    we.workoutExecutions.forEach((exec) => {
      const date = new Date(exec.executedAt).toLocaleDateString('pt-BR');
      if (!acc[date]) {
        acc[date] = [];
      }
      acc[date].push({
        ...exec,
        exerciseName: we.exercise.name,
        prescribedSets: we.sets,
        prescribedReps: we.reps,
        prescribedWeight: we.weight,
      });
    });
    return acc;
  }, {} as Record<string, any[]>);

  const sortedDates = Object.keys(executionsByDate).sort((a, b) => {
    return new Date(b.split('/').reverse().join('-')).getTime() - new Date(a.split('/').reverse().join('-')).getTime();
  });

  // Preparar dados para gráfico de frequência (últimas 8 semanas)
  const frequencyData = useMemo(() => {
    const weeks: Record<string, number> = {};
    const today = new Date();
    
    // Inicializar últimas 8 semanas
    for (let i = 7; i >= 0; i--) {
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - (i * 7));
      const weekKey = `Sem ${weekStart.toLocaleDateString('pt-BR', { month: 'short', day: 'numeric' })}`;
      weeks[weekKey] = 0;
    }

    // Contar execuções por semana
    sortedDates.forEach((date) => {
      const dateObj = new Date(date.split('/').reverse().join('-'));
      const weekStart = new Date(dateObj);
      weekStart.setDate(dateObj.getDate() - dateObj.getDay());
      const weekKey = `Sem ${weekStart.toLocaleDateString('pt-BR', { month: 'short', day: 'numeric' })}`;
      
      if (weeks[weekKey] !== undefined) {
        weeks[weekKey] += executionsByDate[date].length;
      }
    });

    return Object.entries(weeks).map(([week, count]) => ({
      week,
      treinos: count,
    }));
  }, [sortedDates, executionsByDate]);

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

  if (error && !workout) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Button variant="outline" onClick={() => router.push('/workouts')} className="mb-6">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar
          </Button>
          <Card>
            <CardContent className="p-8 text-center">
              <p className="text-gray-600">{error}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b border-gray-200 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center gap-4 mb-4">
            <HomeButton />
            <Button variant="outline" onClick={() => router.push(`/workouts/${workoutId}`)}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar
            </Button>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Histórico de Treino</h1>
          <p className="text-gray-600 mt-1">{workout?.name}</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {sortedDates.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <BarChart3 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Nenhum registro encontrado
              </h3>
              <p className="text-gray-600">
                Você ainda não registrou execuções deste treino.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {/* Gráfico de Frequência */}
            {frequencyData.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6"
              >
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BarChart3 className="w-5 h-5" />
                      Frequência de Treinos (Últimas 8 Semanas)
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={frequencyData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="week" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="treinos" fill="#3b82f6" />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {sortedDates.map((date, dateIndex) => {
              const executions = executionsByDate[date];
              const totalExercises = executions.length;
              const completedExercises = executions.filter(e => e.setsCompleted > 0).length;

              return (
                <motion.div
                  key={date}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: dateIndex * 0.1 }}
                >
                  <Card>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Calendar className="w-5 h-5 text-gray-600" />
                          <CardTitle>{date}</CardTitle>
                        </div>
                        <Badge variant="outline">
                          {completedExercises} de {totalExercises} exercícios
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {executions.map((execution, execIndex) => (
                          <motion.div
                            key={execution.id}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: execIndex * 0.05 }}
                            className="p-4 bg-gray-50 rounded-lg border border-gray-200"
                          >
                            <div className="flex items-start justify-between mb-3">
                              <div>
                                <h4 className="font-medium text-gray-900">{execution.exerciseName}</h4>
                                <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                                  <div className="flex items-center gap-1">
                                    <Repeat className="w-4 h-4" />
                                    <span>
                                      {execution.setsCompleted}/{execution.prescribedSets} séries
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <Dumbbell className="w-4 h-4" />
                                    <span>
                                      {execution.repsCompleted} reps
                                    </span>
                                  </div>
                                  {execution.weightUsed && (
                                    <div className="flex items-center gap-1">
                                      <Weight className="w-4 h-4" />
                                      <span>{execution.weightUsed} kg</span>
                                    </div>
                                  )}
                                  {execution.rpe && (
                                    <div className="flex items-center gap-1">
                                      <Activity className="w-4 h-4" />
                                      <Badge className={`${getRpeColor(execution.rpe)} text-white`}>
                                        RPE {execution.rpe}
                                      </Badge>
                                    </div>
                                  )}
                                </div>
                              </div>
                              <div className="flex flex-col items-end gap-2">
                                {execution.pain && (
                                  <Badge variant="destructive" className="text-xs">
                                    Dor
                                  </Badge>
                                )}
                                <div className="flex items-center gap-1 text-xs text-gray-500">
                                  <Clock className="w-3 h-3" />
                                  {formatDate(execution.executedAt)}
                                </div>
                              </div>
                            </div>
                            {execution.observations && (
                              <div className="mt-3 pt-3 border-t border-gray-200">
                                <p className="text-sm text-gray-600 italic">
                                  "{execution.observations}"
                                </p>
                              </div>
                            )}
                          </motion.div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

