'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, X, Trash2 } from 'lucide-react';
import { HomeButton } from '@/components/navigation/HomeButton';

interface Student {
  userId: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

interface Exercise {
  id: string;
  name: string;
  equipment?: string;
  level: string;
}

interface WorkoutDay {
  dayOfWeek: string;
  name?: string;
  exercises: Array<{
    exerciseId: string;
    sets: number;
    reps: number;
    weight?: number;
    restSeconds?: number;
    order: number;
  }>;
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

export default function CreateWorkoutPage() {
  const router = useRouter();
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [students, setStudents] = useState<Student[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [searchExercise, setSearchExercise] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    studentId: '',
    days: [] as WorkoutDay[],
  });

  useEffect(() => {
    if (!isHydrated) return;

    if (!isAuthenticated || !user) {
      router.push('/login');
      return;
    }

    if (user.role !== 'PERSONAL' && user.role !== 'ADMIN') {
      router.push('/workouts');
      return;
    }

    // Só buscar dados se o usuário tiver permissão
    if (user.role === 'PERSONAL' || user.role === 'ADMIN') {
      fetchStudents();
      fetchExercises();
    }
  }, [isAuthenticated, user, isHydrated, router]);

  const fetchStudents = async () => {
    // Verificar permissão antes de fazer a chamada
    if (!user || !user.role || (user.role !== 'PERSONAL' && user.role !== 'ADMIN')) {
      console.log('[CreateWorkout] fetchStudents: Usuário não tem permissão ou não está carregado', { user });
      return;
    }

    try {
      const response = await api.get('/students');
      const data = response.data?.data || response.data;
      // O backend retorna um array de students, mas cada um tem a estrutura { userId, user: {...} }
      const studentsList = Array.isArray(data) ? data : [];
      // Mapear para o formato esperado
      setStudents(studentsList.map((student: any) => ({
        userId: student.userId || student.user?.id,
        user: {
          id: student.user?.id || student.userId,
          name: student.user?.name || '',
          email: student.user?.email || '',
        },
      })));
    } catch (error: any) {
      // Se for 403, apenas logar e não mostrar erro (já foi verificado antes)
      if (error.response?.status === 403) {
        console.log('[CreateWorkout] fetchStudents: Acesso negado (403) - usuário não tem permissão');
        return;
      }
      console.error('Erro ao buscar alunos:', error);
    }
  };

  const fetchExercises = async () => {
    try {
      const response = await api.get('/exercises?limit=100');
      const data = response.data?.data || response.data;
      setExercises(data.exercises || []);
    } catch (error) {
      console.error('Erro ao buscar exercícios:', error);
    }
  };

  const addDay = () => {
    setFormData({
      ...formData,
      days: [
        ...formData.days,
        {
          dayOfWeek: '',
          name: '',
          exercises: [],
        },
      ],
    });
  };

  const removeDay = (index: number) => {
    setFormData({
      ...formData,
      days: formData.days.filter((_, i) => i !== index),
    });
  };

  const updateDay = (index: number, field: string, value: any) => {
    const newDays = [...formData.days];
    newDays[index] = { ...newDays[index], [field]: value };
    setFormData({ ...formData, days: newDays });
  };

  const addExerciseToDay = (dayIndex: number) => {
    const newDays = [...formData.days];
    newDays[dayIndex].exercises.push({
      exerciseId: '',
      sets: 3,
      reps: 10,
      weight: undefined,
      restSeconds: 60,
      order: newDays[dayIndex].exercises.length,
    });
    setFormData({ ...formData, days: newDays });
  };

  const removeExerciseFromDay = (dayIndex: number, exerciseIndex: number) => {
    const newDays = [...formData.days];
    newDays[dayIndex].exercises = newDays[dayIndex].exercises.filter(
      (_, i) => i !== exerciseIndex,
    );
    setFormData({ ...formData, days: newDays });
  };

  const updateExerciseInDay = (
    dayIndex: number,
    exerciseIndex: number,
    field: string,
    value: any,
  ) => {
    const newDays = [...formData.days];
    newDays[dayIndex].exercises[exerciseIndex] = {
      ...newDays[dayIndex].exercises[exerciseIndex],
      [field]: value,
    };
    setFormData({ ...formData, days: newDays });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.name || !formData.studentId || formData.days.length === 0) {
      setError('Preencha todos os campos obrigatórios');
      return;
    }

    // Validar dias
    for (const day of formData.days) {
      if (!day.dayOfWeek) {
        setError('Selecione o dia da semana para todos os dias de treino');
        return;
      }
      if (day.exercises.length === 0) {
        setError('Cada dia de treino deve ter pelo menos um exercício');
        return;
      }
      for (const exercise of day.exercises) {
        if (!exercise.exerciseId) {
          setError('Selecione o exercício para todos os itens');
          return;
        }
      }
    }

    setLoading(true);

    try {
      const response = await api.post('/workouts', formData);
      router.push(`/workouts/${response.data?.data?.id || response.data?.id}`);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Erro ao criar treino';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const filteredExercises = exercises.filter((ex) =>
    ex.name.toLowerCase().includes(searchExercise.toLowerCase()),
  );

  if (!isHydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <p className="text-gray-600">Carregando...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user || (user.role !== 'PERSONAL' && user.role !== 'ADMIN')) {
    return null;
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="border-b border-gray-200 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center gap-4">
            <HomeButton />
            <h1 className="text-3xl font-bold text-gray-900">Criar Treino</h1>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="p-3 bg-gray-50 border border-gray-300 text-gray-900 rounded">
              {error}
            </div>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Informações Básicas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-900 mb-1">
                  Nome do Treino *
                </label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  placeholder="Ex: Treino de Hipertrofia - Semana 1"
                />
              </div>

              <div>
                <label htmlFor="description" className="block text-sm font-medium text-gray-900 mb-1">
                  Descrição
                </label>
                <textarea
                  id="description"
                  className="flex min-h-[80px] w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Descrição do treino..."
                />
              </div>

              <div>
                <label htmlFor="studentId" className="block text-sm font-medium text-gray-900 mb-1">
                  Aluno *
                </label>
                <select
                  id="studentId"
                  className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                  value={formData.studentId}
                  onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
                  required
                >
                  <option value="">Selecione um aluno</option>
                  {students.map((student) => (
                    <option key={student.userId} value={student.userId}>
                      {student.user.name} ({student.user.email})
                    </option>
                  ))}
                </select>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">Dias de Treino</h2>
              <Button type="button" variant="outline" onClick={addDay}>
                <Plus className="w-4 h-4 mr-2" />
                Adicionar Dia
              </Button>
            </div>

            {formData.days.map((day, dayIndex) => (
              <Card key={dayIndex}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">Dia {dayIndex + 1}</CardTitle>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeDay(dayIndex)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-1">
                        Dia da Semana *
                      </label>
                      <select
                        className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                        value={day.dayOfWeek}
                        onChange={(e) => updateDay(dayIndex, 'dayOfWeek', e.target.value)}
                        required
                      >
                        <option value="">Selecione</option>
                        {DAYS_OF_WEEK.map((d) => (
                          <option key={d.value} value={d.value}>
                            {d.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-1">
                        Nome do Dia (opcional)
                      </label>
                      <Input
                        value={day.name || ''}
                        onChange={(e) => updateDay(dayIndex, 'name', e.target.value)}
                        placeholder="Ex: Treino A - Peito e Triceps"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-sm font-medium text-gray-900">
                        Exercícios
                      </label>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => addExerciseToDay(dayIndex)}
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Adicionar Exercício
                      </Button>
                    </div>

                    {day.exercises.map((exercise, exerciseIndex) => (
                      <Card key={exerciseIndex} className="mb-3">
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between mb-3">
                            <h4 className="font-medium text-gray-900">
                              Exercício {exerciseIndex + 1}
                            </h4>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => removeExerciseFromDay(dayIndex, exerciseIndex)}
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </div>

                          <div className="space-y-3">
                            <div>
                              <label className="block text-sm font-medium text-gray-900 mb-1">
                                Exercício *
                              </label>
                              <div className="space-y-2">
                                <Input
                                  placeholder="Buscar exercício..."
                                  value={searchExercise}
                                  onChange={(e) => setSearchExercise(e.target.value)}
                                  className="mb-2"
                                />
                                <select
                                  className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                                  value={exercise.exerciseId}
                                  onChange={(e) =>
                                    updateExerciseInDay(dayIndex, exerciseIndex, 'exerciseId', e.target.value)
                                  }
                                  required
                                >
                                  <option value="">Selecione um exercício</option>
                                  {filteredExercises.map((ex) => (
                                    <option key={ex.id} value={ex.id}>
                                      {ex.name} {ex.equipment ? `(${ex.equipment})` : ''}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            {/* Preview do Exercício Selecionado */}
                            {exercise.exerciseId && (
                              <div className="mb-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                                <div className="flex items-center justify-between">
                                  <div>
                                    <p className="text-sm font-medium text-blue-900">
                                      {exercises.find(e => e.id === exercise.exerciseId)?.name || 'Exercício selecionado'}
                                    </p>
                                    {exercises.find(e => e.id === exercise.exerciseId)?.equipment && (
                                      <p className="text-xs text-blue-600 mt-1">
                                        Equipamento: {exercises.find(e => e.id === exercise.exerciseId)?.equipment}
                                      </p>
                                    )}
                                  </div>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => router.push(`/exercises/${exercise.exerciseId}`)}
                                  >
                                    Ver Detalhes
                                  </Button>
                                </div>
                              </div>
                            )}

                            {/* Preview do Exercício Selecionado */}
                            {exercise.exerciseId && (
                              <div className="mb-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                                <div className="flex items-center justify-between">
                                  <div>
                                    <p className="text-sm font-medium text-blue-900">
                                      {exercises.find(e => e.id === exercise.exerciseId)?.name || 'Exercício selecionado'}
                                    </p>
                                    {exercises.find(e => e.id === exercise.exerciseId)?.equipment && (
                                      <p className="text-xs text-blue-600 mt-1">
                                        Equipamento: {exercises.find(e => e.id === exercise.exerciseId)?.equipment}
                                      </p>
                                    )}
                                  </div>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => router.push(`/exercises/${exercise.exerciseId}`)}
                                  >
                                    Ver Detalhes
                                  </Button>
                                </div>
                              </div>
                            )}

                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                              <div>
                                <label className="block text-sm font-medium text-gray-900 mb-1">
                                  Séries *
                                </label>
                                <div className="flex items-center gap-2">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      if (exercise.sets > 1) {
                                        updateExerciseInDay(dayIndex, exerciseIndex, 'sets', exercise.sets - 1);
                                      }
                                    }}
                                    disabled={exercise.sets <= 1}
                                  >
                                    -
                                  </Button>
                                  <Input
                                    type="number"
                                    min="1"
                                    value={exercise.sets}
                                    onChange={(e) =>
                                      updateExerciseInDay(dayIndex, exerciseIndex, 'sets', parseInt(e.target.value) || 1)
                                    }
                                    className="text-center"
                                    required
                                  />
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      updateExerciseInDay(dayIndex, exerciseIndex, 'sets', exercise.sets + 1);
                                    }}
                                  >
                                    +
                                  </Button>
                                </div>
                              </div>

                              <div>
                                <label className="block text-sm font-medium text-gray-900 mb-1">
                                  Repetições *
                                </label>
                                <div className="flex items-center gap-2">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      if (exercise.reps > 1) {
                                        updateExerciseInDay(dayIndex, exerciseIndex, 'reps', exercise.reps - 1);
                                      }
                                    }}
                                    disabled={exercise.reps <= 1}
                                  >
                                    -
                                  </Button>
                                  <Input
                                    type="number"
                                    min="1"
                                    value={exercise.reps}
                                    onChange={(e) =>
                                      updateExerciseInDay(dayIndex, exerciseIndex, 'reps', parseInt(e.target.value) || 1)
                                    }
                                    className="text-center"
                                    required
                                  />
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      updateExerciseInDay(dayIndex, exerciseIndex, 'reps', exercise.reps + 1);
                                    }}
                                  >
                                    +
                                  </Button>
                                </div>
                              </div>

                              <div>
                                <label className="block text-sm font-medium text-gray-900 mb-1">
                                  Carga (kg)
                                </label>
                                <div className="flex items-center gap-2">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      const currentWeight = exercise.weight || 0;
                                      if (currentWeight > 0) {
                                        updateExerciseInDay(dayIndex, exerciseIndex, 'weight', Math.max(0, currentWeight - 2.5));
                                      }
                                    }}
                                    disabled={!exercise.weight || exercise.weight <= 0}
                                  >
                                    -
                                  </Button>
                                  <Input
                                    type="number"
                                    step="0.5"
                                    min="0"
                                    value={exercise.weight || ''}
                                    onChange={(e) =>
                                      updateExerciseInDay(
                                        dayIndex,
                                        exerciseIndex,
                                        'weight',
                                        e.target.value ? parseFloat(e.target.value) : undefined,
                                      )
                                    }
                                    className="text-center"
                                  />
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      const currentWeight = exercise.weight || 0;
                                      updateExerciseInDay(dayIndex, exerciseIndex, 'weight', currentWeight + 2.5);
                                    }}
                                  >
                                    +
                                  </Button>
                                </div>
                              </div>

                              <div>
                                <label className="block text-sm font-medium text-gray-900 mb-1">
                                  Descanso (seg)
                                </label>
                                <div className="flex items-center gap-2">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      const currentRest = exercise.restSeconds || 0;
                                      if (currentRest > 0) {
                                        updateExerciseInDay(dayIndex, exerciseIndex, 'restSeconds', Math.max(0, currentRest - 15));
                                      }
                                    }}
                                    disabled={!exercise.restSeconds || exercise.restSeconds <= 0}
                                  >
                                    -
                                  </Button>
                                  <Input
                                    type="number"
                                    min="0"
                                    step="15"
                                    value={exercise.restSeconds || ''}
                                    onChange={(e) =>
                                      updateExerciseInDay(
                                        dayIndex,
                                        exerciseIndex,
                                        'restSeconds',
                                        e.target.value ? parseInt(e.target.value) : undefined,
                                      )
                                    }
                                    className="text-center"
                                  />
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      const currentRest = exercise.restSeconds || 0;
                                      updateExerciseInDay(dayIndex, exerciseIndex, 'restSeconds', currentRest + 15);
                                    }}
                                  >
                                    +
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="flex gap-4">
            <Button type="submit" disabled={loading}>
              {loading ? 'Criando...' : 'Criar Treino'}
            </Button>
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Cancelar
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

