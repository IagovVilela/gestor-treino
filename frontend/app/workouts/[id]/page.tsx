'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Edit, Play, Calendar, User, Activity } from 'lucide-react';
import { HomeButton } from '@/components/navigation/HomeButton';

interface WorkoutDay {
  id: string;
  dayOfWeek: string;
  name?: string;
  workoutExercises: Array<{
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
      level: string;
      targetMuscles: string[];
      videoUrl?: string;
    };
  }>;
}

interface Workout {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
  workoutDays: WorkoutDay[];
  student: {
    userId: string;
    user: {
      id: string;
      name: string;
      email: string;
    };
  };
  personalTrainer: {
    userId: string;
    user: {
      id: string;
      name: string;
      email: string;
    };
  };
}

export default function WorkoutDetailPage() {
  const router = useRouter();
  const params = useParams();
  const workoutId = params.id as string;
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isHydrated) return;

    if (!isAuthenticated || !user) {
      router.push('/login');
      return;
    }

    fetchWorkout();
  }, [isAuthenticated, user, isHydrated, router, workoutId]);

  const fetchWorkout = async () => {
    try {
      const response = await api.get(`/workouts/${workoutId}`);
      const data = response.data?.data || response.data;
      setWorkout(data);
    } catch (error) {
      console.error('Erro ao buscar treino:', error);
    } finally {
      setLoading(false);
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

  const canEdit = user?.role === 'PERSONAL' || user?.role === 'ADMIN';
  const isStudent = user?.role === 'ALUNO';

  if (!isHydrated || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <p className="text-gray-600">Carregando...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user || !workout) {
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
            <div className="flex gap-2">
              {isStudent && (
                <Button onClick={() => router.push(`/workouts/${workoutId}/execute`)}>
                  <Play className="w-4 h-4 mr-2" />
                  Iniciar Treino
                </Button>
              )}
              {canEdit && (
                <Button variant="outline" onClick={() => router.push(`/workouts/${workoutId}/edit`)}>
                  <Edit className="w-4 h-4 mr-2" />
                  Editar
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <div className="flex items-start justify-between mb-2">
            <h1 className="text-3xl font-bold text-gray-900">{workout.name}</h1>
            <span
              className={`px-3 py-1 rounded-full text-sm font-medium ${
                workout.isActive
                  ? 'bg-gray-100 text-gray-900'
                  : 'bg-gray-200 text-gray-600'
              }`}
            >
              {workout.isActive ? 'Ativo' : 'Inativo'}
            </span>
          </div>
          {workout.description && (
            <p className="text-gray-600">{workout.description}</p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center">
                <User className="w-4 h-4 mr-2" />
                Aluno
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-900 font-medium">{workout.student.user.name}</p>
              <p className="text-sm text-gray-600">{workout.student.user.email}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center">
                <Calendar className="w-4 h-4 mr-2" />
                Criado em
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-900">
                {new Date(workout.createdAt).toLocaleDateString('pt-BR', {
                  day: '2-digit',
                  month: 'long',
                  year: 'numeric',
                })}
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <h2 className="text-2xl font-bold text-gray-900">Dias de Treino</h2>

          {workout.workoutDays.map((day, dayIndex) => (
            <Card key={day.id || dayIndex}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">
                      {day.name || getDayName(day.dayOfWeek)}
                    </CardTitle>
                    <CardDescription>{getDayName(day.dayOfWeek)}</CardDescription>
                  </div>
                  {isStudent && workout.isActive && (
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        onClick={() => router.push(`/workouts/${workoutId}/day/${day.dayOfWeek}/guided`)}
                      >
                        <Play className="w-4 h-4 mr-2" />
                        Modo Guiado
                      </Button>
                      <Button
                        onClick={() => router.push(`/workouts/${workoutId}/day/${day.dayOfWeek}`)}
                      >
                        <Play className="w-4 h-4 mr-2" />
                        Ver Treino
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {day.workoutExercises.map((workoutExercise, exerciseIndex) => (
                    <div
                      key={workoutExercise.id || exerciseIndex}
                      className="p-4 border border-gray-200 rounded-lg"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900 text-lg mb-1">
                            {workoutExercise.exercise.name}
                          </h4>
                          {workoutExercise.exercise.description && (
                            <p className="text-sm text-gray-600 mb-2">
                              {workoutExercise.exercise.description}
                            </p>
                          )}
                          <div className="flex flex-wrap gap-2 mb-2">
                            {workoutExercise.exercise.equipment && (
                              <span className="px-2 py-1 bg-gray-100 text-gray-900 rounded text-xs">
                                {workoutExercise.exercise.equipment}
                              </span>
                            )}
                            <span className="px-2 py-1 bg-gray-100 text-gray-900 rounded text-xs capitalize">
                              {workoutExercise.exercise.level}
                            </span>
                          </div>
                          {workoutExercise.exercise.targetMuscles && workoutExercise.exercise.targetMuscles.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {workoutExercise.exercise.targetMuscles.map((muscle, idx) => (
                                <span
                                  key={idx}
                                  className="px-2 py-1 bg-gray-50 text-gray-700 rounded text-xs"
                                >
                                  {muscle}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        {workoutExercise.exercise.videoUrl && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.open(workoutExercise.exercise.videoUrl, '_blank')}
                          >
                            <Play className="w-4 h-4 mr-2" />
                            Vídeo
                          </Button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-gray-200">
                        <div>
                          <p className="text-xs text-gray-600 mb-1">Séries</p>
                          <p className="text-lg font-semibold text-gray-900">
                            {workoutExercise.sets}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600 mb-1">Repetições</p>
                          <p className="text-lg font-semibold text-gray-900">
                            {workoutExercise.reps}
                          </p>
                        </div>
                        {workoutExercise.weight && (
                          <div>
                            <p className="text-xs text-gray-600 mb-1">Carga</p>
                            <p className="text-lg font-semibold text-gray-900">
                              {workoutExercise.weight} kg
                            </p>
                          </div>
                        )}
                        {workoutExercise.restSeconds && (
                          <div>
                            <p className="text-xs text-gray-600 mb-1">Descanso</p>
                            <p className="text-lg font-semibold text-gray-900">
                              {workoutExercise.restSeconds}s
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}






