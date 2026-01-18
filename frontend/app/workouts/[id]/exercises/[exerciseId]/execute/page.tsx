'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { HomeButton } from '@/components/navigation/HomeButton';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  ArrowLeft,
  Save,
  AlertCircle,
  CheckCircle,
  Dumbbell,
  Weight,
  Repeat,
  Timer,
  Activity
} from 'lucide-react';

interface Exercise {
  id: string;
  name: string;
  description?: string;
}

interface WorkoutExercise {
  id: string;
  sets: number;
  reps: number;
  weight?: number;
  restSeconds?: number;
  exercise: Exercise;
}

export default function WorkoutExecutionPage() {
  const router = useRouter();
  const params = useParams();
  const workoutId = params.id as string;
  const exerciseId = params.exerciseId as string;
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [workoutExercise, setWorkoutExercise] = useState<WorkoutExercise | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    setsCompleted: 0,
    repsCompleted: 0,
    weightUsed: 0,
    rpe: 5,
    pain: false,
    observations: '',
  });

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

    fetchWorkoutExercise();
  }, [isAuthenticated, user, isHydrated, router, workoutId, exerciseId]);

  const fetchWorkoutExercise = async () => {
    try {
      setLoading(true);
      // Buscar treino completo para pegar o exercício
      const response = await api.get(`/workouts/${workoutId}`);
      const workoutData = response.data?.data || response.data;
      
      // Encontrar o exercício específico
      let foundExercise: WorkoutExercise | null = null;
      for (const day of workoutData.workoutDays || []) {
        const ex = day.workoutExercises?.find((we: WorkoutExercise) => we.id === exerciseId);
        if (ex) {
          foundExercise = ex;
          break;
        }
      }

      if (foundExercise) {
        setWorkoutExercise(foundExercise);
        // Preencher com valores sugeridos
        setFormData({
          setsCompleted: foundExercise.sets,
          repsCompleted: foundExercise.reps,
          weightUsed: foundExercise.weight || 0,
          rpe: 5,
          pain: false,
          observations: '',
        });
      } else {
        setError('Exercício não encontrado no treino');
      }
    } catch (err: any) {
      console.error('Erro ao buscar exercício:', err);
      setError(err.response?.data?.message || 'Erro ao carregar exercício');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      await api.post(`/workouts/${workoutId}/executions`, {
        workoutExerciseId: exerciseId,
        setsCompleted: formData.setsCompleted,
        repsCompleted: formData.repsCompleted,
        weightUsed: formData.weightUsed || undefined,
        rpe: formData.rpe,
        pain: formData.pain,
        observations: formData.observations || undefined,
      });

      setSuccess(true);
      setTimeout(() => {
        router.back();
      }, 2000);
    } catch (err: any) {
      console.error('Erro ao registrar execução:', err);
      setError(err.response?.data?.message || 'Erro ao registrar execução');
    } finally {
      setSaving(false);
    }
  };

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

  if (error && !workoutExercise) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Button variant="outline" onClick={() => router.back()} className="mb-6">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar
          </Button>
          <Card>
            <CardContent className="p-8 text-center">
              <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Erro</h3>
              <p className="text-gray-600">{error}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!workoutExercise) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b border-gray-200 bg-white">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center gap-4 mb-4">
            <HomeButton />
            <Button variant="outline" onClick={() => router.back()}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar
            </Button>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Registrar Execução</h1>
          <p className="text-gray-600 mt-1">{workoutExercise.exercise.name}</p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {success && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 bg-green-50 border border-green-300 text-green-900 rounded-lg"
          >
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5" />
              <span>Execução registrada com sucesso!</span>
            </div>
          </motion.div>
        )}

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 bg-red-50 border border-red-300 text-red-900 rounded-lg"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              <span>{error}</span>
            </div>
          </motion.div>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Dumbbell className="w-5 h-5" />
              {workoutExercise.exercise.name}
            </CardTitle>
            {workoutExercise.exercise.description && (
              <p className="text-sm text-gray-600 mt-2">{workoutExercise.exercise.description}</p>
            )}
          </CardHeader>
          <CardContent>
            {/* Valores Prescritos */}
            <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <h3 className="font-medium text-gray-900 mb-3">Valores Prescritos</h3>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <div className="flex items-center gap-2 text-sm text-gray-600 mb-1">
                    <Repeat className="w-4 h-4" />
                    Séries
                  </div>
                  <p className="font-semibold text-gray-900">{workoutExercise.sets}</p>
                </div>
                <div>
                  <div className="flex items-center gap-2 text-sm text-gray-600 mb-1">
                    <Dumbbell className="w-4 h-4" />
                    Repetições
                  </div>
                  <p className="font-semibold text-gray-900">{workoutExercise.reps}</p>
                </div>
                {workoutExercise.weight && (
                  <div>
                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-1">
                      <Weight className="w-4 h-4" />
                      Carga
                    </div>
                    <p className="font-semibold text-gray-900">{workoutExercise.weight} kg</p>
                  </div>
                )}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Séries Completadas */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Séries Completadas *
                </label>
                <div className="flex items-center gap-4">
                  <Input
                    type="number"
                    min="0"
                    max={workoutExercise.sets * 2}
                    value={formData.setsCompleted}
                    onChange={(e) => setFormData({ ...formData, setsCompleted: Number(e.target.value) })}
                    className="w-32"
                    required
                  />
                  <span className="text-sm text-gray-600">
                    de {workoutExercise.sets} prescritas
                  </span>
                </div>
              </div>

              {/* Repetições Completadas */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Repetições Completadas *
                </label>
                <div className="flex items-center gap-4">
                  <Input
                    type="number"
                    min="0"
                    value={formData.repsCompleted}
                    onChange={(e) => setFormData({ ...formData, repsCompleted: Number(e.target.value) })}
                    className="w-32"
                    required
                  />
                  <span className="text-sm text-gray-600">
                    por série (média)
                  </span>
                </div>
              </div>

              {/* Carga Utilizada */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Carga Utilizada (kg)
                </label>
                <Input
                  type="number"
                  min="0"
                  step="0.5"
                  value={formData.weightUsed}
                  onChange={(e) => setFormData({ ...formData, weightUsed: Number(e.target.value) })}
                  className="w-32"
                />
              </div>

              {/* RPE (Rate of Perceived Exertion) */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  RPE (Esforço Percebido) *
                </label>
                <div className="space-y-2">
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={formData.rpe}
                    onChange={(e) => setFormData({ ...formData, rpe: Number(e.target.value) })}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                    style={{
                      background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${(formData.rpe - 1) * 11.11}%, #e5e7eb ${(formData.rpe - 1) * 11.11}%, #e5e7eb 100%)`
                    }}
                  />
                  <div className="flex justify-between text-xs text-gray-600">
                    <span>1 - Muito Fácil</span>
                    <span className="font-semibold text-gray-900">{formData.rpe}</span>
                    <span>10 - Máximo</span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-500">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                      <span key={num}>{num}</span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Dor/Desconforto */}
              <div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.pain}
                    onChange={(e) => setFormData({ ...formData, pain: e.target.checked })}
                    className="w-4 h-4 rounded border-gray-300"
                  />
                  <span className="text-sm font-medium text-gray-900">
                    Senti dor ou desconforto durante o exercício
                  </span>
                </label>
              </div>

              {/* Observações */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Observações
                </label>
                <textarea
                  value={formData.observations}
                  onChange={(e) => setFormData({ ...formData, observations: e.target.value })}
                  className="w-full min-h-[100px] rounded-md border border-gray-300 px-3 py-2 text-sm"
                  placeholder="Ex: Senti dificuldade nas últimas repetições, precisarei reduzir a carga..."
                />
              </div>

              {/* Botões */}
              <div className="flex gap-4 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.back()}
                  className="flex-1"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={saving || success}
                  className="flex-1"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {saving ? 'Salvando...' : success ? 'Salvo!' : 'Salvar Execução'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}



