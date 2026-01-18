'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Download, Play, Image as ImageIcon, Target, FileText, AlertCircle } from 'lucide-react';
import { HomeButton } from '@/components/navigation/HomeButton';
import AuthenticatedImage from '@/components/AuthenticatedImage';

interface ExerciseDBExercise {
  id: string;
  name: string;
  description?: string;
  targetMuscles: string[];
  equipment?: string;
  level: string;
  gifUrl?: string;
  instructions?: string[];
  instructions_en?: string[];
  difficulty?: string;
  category?: string;
  bodyPart?: string;
  target?: string;
  secondaryMuscles?: string[];
  exercisedbId: string;
}

export default function ExerciseDBDetailPage() {
  const router = useRouter();
  const params = useParams();
  const exercisedbId = params.id as string;
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [exercise, setExercise] = useState<ExerciseDBExercise | null>(null);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [activeTab, setActiveTab] = useState<'image' | 'muscle' | 'description'>('image');
  const [error, setError] = useState<string>('');
  const canImport = user?.role === 'PERSONAL' || user?.role === 'ADMIN';

  useEffect(() => {
    if (!isHydrated) return;

    if (!isAuthenticated || !user) {
      router.push('/login');
      return;
    }

    fetchExercise();
  }, [isAuthenticated, user, isHydrated, router, exercisedbId]);

  const fetchExercise = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await api.get(`/exercises/exercisedb/exercise/${exercisedbId}`);
      const data = response.data?.data || response.data;
      setExercise(data);
    } catch (error: any) {
      console.error('Erro ao buscar exercício do ExerciseDB:', error);
      
      let errorMessage = 'Erro ao buscar exercício do ExerciseDB';
      
      if (error.response?.status === 404) {
        errorMessage = 'Exercício não encontrado na biblioteca ExerciseDB. O ID pode ser inválido ou o exercício pode ter sido removido.';
      } else if (error.response?.status === 500) {
        errorMessage = 'Erro interno do servidor ao buscar exercício. Tente novamente mais tarde.';
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = `Erro: ${error.message}`;
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleImportExercise = async () => {
    if (!exercise) return;

    try {
      setImporting(true);
      const response = await api.post(`/exercises/exercisedb/${exercisedbId}/import`);
      const data = response.data?.data || response.data;
      
      // Se importou com sucesso, redirecionar para o exercício importado
      if (data.id) {
        router.push(`/exercises/${data.id}`);
      } else if (data.exercise?.id) {
        router.push(`/exercises/${data.exercise.id}`);
      } else {
        // Se já existe, mostrar mensagem e redirecionar
        const message = data.message || 'Exercício importado com sucesso!';
        alert(message);
        // Tentar buscar o exercício existente pelo exercisedbId
        router.push(`/exercises?exercisedbId=${exercisedbId}`);
      }
    } catch (error: any) {
      console.error('Erro ao importar exercício:', error);
      
      let errorMessage = 'Erro ao importar exercício';
      
      // Network Error - backend não está acessível
      if (error.message === 'Network Error' || error.code === 'ERR_NETWORK' || !error.response) {
        errorMessage = 'Erro de conexão: O servidor não está acessível. Verifique se o backend está rodando em http://localhost:3001';
        console.error('Network Error - Backend pode não estar rodando ou URL incorreta:', {
          baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001',
          url: `/exercises/exercisedb/${exercisedbId}/import`,
          fullError: error,
        });
      } else if (error.response?.status === 409) {
        errorMessage = 'Este exercício já foi importado anteriormente.';
        // Tentar buscar o exercício existente
        router.push(`/exercises?exercisedbId=${exercisedbId}`);
      } else if (error.response?.status === 500) {
        errorMessage = 'Erro interno do servidor ao importar exercício. Tente novamente.';
      } else if (error.response?.status === 404) {
        errorMessage = 'Exercício não encontrado no ExerciseDB.';
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = `Erro: ${error.message}`;
      }
      
      alert(errorMessage);
    } finally {
      setImporting(false);
    }
  };

  const handleOpenYouTubeVideo = async () => {
    if (!exercise) return;

    try {
      // Se o exercício já foi importado, usar o endpoint normal
      // Caso contrário, precisamos buscar o vídeo de outra forma
      // Por enquanto, vamos tentar buscar diretamente pelo nome
      const exerciseName = exercise.name;
      // Redirecionar para busca do YouTube com o nome do exercício
      const searchQuery = encodeURIComponent(`${exerciseName} tutorial`);
      window.open(`https://www.youtube.com/results?search_query=${searchQuery}`, '_blank');
    } catch (error: any) {
      console.error('Erro ao abrir vídeo do YouTube:', error);
      alert('Erro ao abrir vídeo do YouTube. Tente novamente.');
    }
  };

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

  if (error && !exercise) {
    return (
      <div className="min-h-screen bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card>
            <CardContent className="py-12 text-center">
              <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">{error}</p>
              <Button onClick={() => router.push('/exercises')}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Voltar para Exercícios
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!exercise) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <p className="text-gray-600">Exercício não encontrado</p>
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-white">
      <div className="border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <HomeButton />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push('/exercises')}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Voltar
              </Button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">{exercise.name}</h1>
                <p className="text-gray-600 mt-1">Exercício da Biblioteca ExerciseDB</p>
              </div>
            </div>
            {canImport && (
              <Button
                onClick={handleImportExercise}
                disabled={importing}
                className="bg-green-600 hover:bg-green-700"
              >
                {importing ? (
                  'Importando...'
                ) : (
                  <>
                    <Download className="w-4 h-4 mr-2" />
                    Importar Exercício
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Coluna Esquerda - Informações Básicas */}
          <div className="lg:col-span-1 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Informações</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {exercise.equipment && (
                  <div>
                    <span className="text-sm font-medium text-gray-900">Equipamento:</span>
                    <p className="text-sm text-gray-600 mt-1">{exercise.equipment}</p>
                  </div>
                )}
                <div>
                  <span className="text-sm font-medium text-gray-900">Nível:</span>
                  <p className="text-sm text-gray-600 mt-1 capitalize">{exercise.level}</p>
                </div>
                {exercise.difficulty && (
                  <div>
                    <span className="text-sm font-medium text-gray-900">Dificuldade:</span>
                    <p className="text-sm text-gray-600 mt-1 capitalize">{exercise.difficulty}</p>
                  </div>
                )}
                {exercise.category && (
                  <div>
                    <span className="text-sm font-medium text-gray-900">Categoria:</span>
                    <p className="text-sm text-gray-600 mt-1 capitalize">{exercise.category}</p>
                  </div>
                )}
                {exercise.bodyPart && (
                  <div>
                    <span className="text-sm font-medium text-gray-900">Parte do Corpo:</span>
                    <p className="text-sm text-gray-600 mt-1 capitalize">{exercise.bodyPart}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {exercise.targetMuscles && exercise.targetMuscles.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="w-5 h-5" />
                    Músculos Alvo
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {exercise.targetMuscles.map((muscle, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800"
                      >
                        {muscle}
                      </span>
                    ))}
                  </div>
                  {exercise.secondaryMuscles && exercise.secondaryMuscles.length > 0 && (
                    <div className="mt-4">
                      <p className="text-sm font-medium text-gray-900 mb-2">Músculos Secundários:</p>
                      <div className="flex flex-wrap gap-2">
                        {exercise.secondaryMuscles.map((muscle, index) => (
                          <span
                            key={index}
                            className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800"
                          >
                            {muscle}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Coluna Direita - Conteúdo Principal */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as any)}>
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="image" className="flex items-center gap-2">
                      <ImageIcon className="w-4 h-4" />
                      Imagem
                    </TabsTrigger>
                    <TabsTrigger value="muscle" className="flex items-center gap-2">
                      <Target className="w-4 h-4" />
                      Músculos
                    </TabsTrigger>
                    <TabsTrigger value="description" className="flex items-center gap-2">
                      <FileText className="w-4 h-4" />
                      Descrição
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="image" className="mt-6">
                    {exercise.gifUrl ? (
                      <div className="flex justify-center">
                        <AuthenticatedImage
                          src={exercise.gifUrl}
                          alt={exercise.name}
                          className="max-w-full h-auto rounded-lg"
                        />
                      </div>
                    ) : (
                      <div className="text-center py-12">
                        <ImageIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-600">Nenhuma imagem disponível para este exercício</p>
                      </div>
                    )}
                    {exercise.gifUrl && (
                      <div className="mt-4 flex justify-center">
                        <Button
                          variant="outline"
                          onClick={handleOpenYouTubeVideo}
                        >
                          <Play className="w-4 h-4 mr-2" />
                          Ver Vídeo no YouTube
                        </Button>
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="muscle" className="mt-6">
                    {exercise.targetMuscles && exercise.targetMuscles.length > 0 ? (
                      <div className="space-y-4">
                        <div>
                          <h3 className="text-lg font-semibold mb-3">Músculos Principais</h3>
                          <div className="flex flex-wrap gap-2">
                            {exercise.targetMuscles.map((muscle, index) => (
                              <span
                                key={index}
                                className="inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium bg-blue-100 text-blue-800"
                              >
                                {muscle}
                              </span>
                            ))}
                          </div>
                        </div>
                        {exercise.secondaryMuscles && exercise.secondaryMuscles.length > 0 && (
                          <div>
                            <h3 className="text-lg font-semibold mb-3">Músculos Secundários</h3>
                            <div className="flex flex-wrap gap-2">
                              {exercise.secondaryMuscles.map((muscle, index) => (
                                <span
                                  key={index}
                                  className="inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium bg-gray-100 text-gray-800"
                                >
                                  {muscle}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-12">
                        <Target className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-600">Informações de músculos não disponíveis</p>
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="description" className="mt-6">
                    {exercise.description ? (
                      <div className="prose max-w-none">
                        <p className="text-gray-700 whitespace-pre-line">{exercise.description}</p>
                      </div>
                    ) : exercise.instructions && exercise.instructions.length > 0 ? (
                      <div className="space-y-4">
                        <h3 className="text-lg font-semibold">Instruções:</h3>
                        <ol className="list-decimal list-inside space-y-2">
                          {exercise.instructions.map((instruction, index) => (
                            <li key={index} className="text-gray-700">
                              {instruction}
                            </li>
                          ))}
                        </ol>
                      </div>
                    ) : (
                      <div className="text-center py-12">
                        <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-600">Nenhuma descrição disponível para este exercício</p>
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </CardHeader>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}




