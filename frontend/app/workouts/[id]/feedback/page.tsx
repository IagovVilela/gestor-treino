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
  Send,
  CheckCircle,
  AlertCircle,
  Activity,
  Heart,
  MessageSquare
} from 'lucide-react';

interface Workout {
  id: string;
  name: string;
  description?: string;
}

export default function WorkoutFeedbackPage() {
  const router = useRouter();
  const params = useParams();
  const workoutId = params.id as string;
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    overallRpe: 5,
    difficulty: 5,
    pain: false,
    painAreas: [] as string[],
    energy: 5,
    motivation: 5,
    observations: '',
  });

  const painAreasOptions = [
    'Ombros',
    'Costas',
    'Pernas',
    'Braços',
    'Peito',
    'Pescoço',
    'Joelhos',
    'Tornozelos',
    'Outro',
  ];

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

    fetchWorkout();
  }, [isAuthenticated, user, isHydrated, router, workoutId]);

  const fetchWorkout = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/workouts/${workoutId}`);
      const data = response.data?.data || response.data;
      setWorkout(data);
    } catch (err: any) {
      console.error('Erro ao buscar treino:', err);
      setError(err.response?.data?.message || 'Erro ao carregar treino');
    } finally {
      setLoading(false);
    }
  };

  const togglePainArea = (area: string) => {
    setFormData({
      ...formData,
      painAreas: formData.painAreas.includes(area)
        ? formData.painAreas.filter(a => a !== area)
        : [...formData.painAreas, area],
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      await api.post(`/workouts/${workoutId}/feedback`, {
        overallRpe: formData.overallRpe,
        difficulty: formData.difficulty,
        pain: formData.pain,
        painAreas: formData.painAreas,
        energy: formData.energy,
        motivation: formData.motivation,
        observations: formData.observations || undefined,
      });
      
      setSuccess(true);
      setTimeout(() => {
        router.push(`/workouts/${workoutId}`);
      }, 2000);
    } catch (err: any) {
      console.error('Erro ao enviar feedback:', err);
      setError(err.response?.data?.message || 'Erro ao enviar feedback');
    } finally {
      setSaving(false);
    }
  };

  const getRpeColor = (value: number) => {
    if (value <= 3) return 'bg-green-500';
    if (value <= 5) return 'bg-yellow-500';
    if (value <= 7) return 'bg-orange-500';
    return 'bg-red-500';
  };

  const getRpeLabel = (value: number) => {
    if (value <= 2) return 'Muito Fácil';
    if (value <= 4) return 'Fácil';
    if (value <= 6) return 'Moderado';
    if (value <= 8) return 'Difícil';
    return 'Muito Difícil';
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

  if (error && !workout) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Button variant="outline" onClick={() => router.push('/workouts')} className="mb-6">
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

  if (!workout) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b border-gray-200 bg-white">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center gap-4 mb-4">
            <HomeButton />
            <Button variant="outline" onClick={() => router.push(`/workouts/${workoutId}`)}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar
            </Button>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Feedback do Treino</h1>
          <p className="text-gray-600 mt-1">{workout.name}</p>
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
              <span>Feedback enviado com sucesso! Obrigado!</span>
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

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* RPE Geral do Treino */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5" />
                Esforço Percebido Geral (RPE)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-600">Como foi o esforço geral do treino?</span>
                  <Badge className={getRpeColor(formData.overallRpe)}>
                    {formData.overallRpe} - {getRpeLabel(formData.overallRpe)}
                  </Badge>
                </div>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={formData.overallRpe}
                  onChange={(e) => setFormData({ ...formData, overallRpe: Number(e.target.value) })}
                  className="w-full h-3 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  style={{
                    background: `linear-gradient(to right, ${getRpeColor(formData.overallRpe)} 0%, ${getRpeColor(formData.overallRpe)} ${(formData.overallRpe - 1) * 11.11}%, #e5e7eb ${(formData.overallRpe - 1) * 11.11}%, #e5e7eb 100%)`
                  }}
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>1 - Muito Fácil</span>
                  <span>10 - Máximo</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Dificuldade */}
          <Card>
            <CardHeader>
              <CardTitle>Dificuldade do Treino</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-600">Quão difícil foi o treino?</span>
                  <Badge variant="outline">{formData.difficulty}/10</Badge>
                </div>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={formData.difficulty}
                  onChange={(e) => setFormData({ ...formData, difficulty: Number(e.target.value) })}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-xs text-gray-500">
                  <span>Muito Fácil</span>
                  <span>Muito Difícil</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Energia e Motivação */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Activity className="w-4 h-4" />
                  Nível de Energia
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={formData.energy}
                    onChange={(e) => setFormData({ ...formData, energy: Number(e.target.value) })}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  />
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>Baixo</span>
                    <Badge variant="outline">{formData.energy}/10</Badge>
                    <span>Alto</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Heart className="w-4 h-4" />
                  Motivação
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={formData.motivation}
                    onChange={(e) => setFormData({ ...formData, motivation: Number(e.target.value) })}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  />
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>Baixa</span>
                    <Badge variant="outline">{formData.motivation}/10</Badge>
                    <span>Alta</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Dor/Desconforto */}
          <Card>
            <CardHeader>
              <CardTitle>Dor ou Desconforto</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.pain}
                  onChange={(e) => setFormData({ ...formData, pain: e.target.checked, painAreas: e.target.checked ? formData.painAreas : [] })}
                  className="w-4 h-4 rounded border-gray-300"
                />
                <span className="text-sm font-medium text-gray-900">
                  Senti dor ou desconforto durante ou após o treino
                </span>
              </label>

              {formData.pain && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="pt-4 border-t border-gray-200"
                >
                  <p className="text-sm text-gray-600 mb-3">Onde sentiu dor ou desconforto?</p>
                  <div className="flex flex-wrap gap-2">
                    {painAreasOptions.map((area) => (
                      <button
                        key={area}
                        type="button"
                        onClick={() => togglePainArea(area)}
                        className={`px-3 py-1 rounded-full text-sm transition-colors ${
                          formData.painAreas.includes(area)
                            ? 'bg-red-100 text-red-900 border-2 border-red-500'
                            : 'bg-gray-100 text-gray-700 border-2 border-transparent hover:bg-gray-200'
                        }`}
                      >
                        {area}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </CardContent>
          </Card>

          {/* Observações */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5" />
                Observações
              </CardTitle>
            </CardHeader>
            <CardContent>
              <textarea
                value={formData.observations}
                onChange={(e) => setFormData({ ...formData, observations: e.target.value })}
                className="w-full min-h-[150px] rounded-md border border-gray-300 px-3 py-2 text-sm"
                placeholder="Compartilhe suas observações sobre o treino: como se sentiu, o que funcionou bem, o que pode ser melhorado, etc..."
              />
            </CardContent>
          </Card>

          {/* Botões */}
          <div className="flex gap-4 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push(`/workouts/${workoutId}`)}
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={saving || success}
              className="flex-1"
            >
              <Send className="w-4 h-4 mr-2" />
              {saving ? 'Enviando...' : success ? 'Enviado!' : 'Enviar Feedback'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

