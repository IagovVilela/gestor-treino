'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Edit, Play, AlertTriangle, RefreshCw, Image as ImageIcon, Target, FileText } from 'lucide-react';
import { HomeButton } from '@/components/navigation/HomeButton';
import AuthenticatedImage from '@/components/AuthenticatedImage';

interface Exercise {
  id: string;
  name: string;
  description?: string;
  biomechanics?: Record<string, any>;
  targetMuscles: string[];
  equipment?: string;
  level: string;
  category?: string;
  videoUrl?: string;
  commonMistakes?: string[];
  contraindications?: string[];
  images?: string[];
  exercisedbId?: string;
}

interface SimilarExercise {
  id: string;
  name: string;
  description?: string;
  similarityScore?: number;
}

interface Substitution {
  id: string;
  name: string;
  description?: string;
  automatic?: boolean;
  reason?: string;
}

interface ContraindicationWarning {
  injury: string;
  type: string;
  severity: string;
  description?: string;
  message: string;
}

export default function ExerciseDetailPage() {
  const router = useRouter();
  const params = useParams();
  const exerciseId = params.id as string;
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [loading, setLoading] = useState(true);
  const [similarExercises, setSimilarExercises] = useState<SimilarExercise[]>([]);
  const [substitutions, setSubstitutions] = useState<Substitution[]>([]);
  const [contraindications, setContraindications] = useState<{
    hasContraindications: boolean;
    warnings: ContraindicationWarning[];
  } | null>(null);
  const [activeTab, setActiveTab] = useState<'image' | 'muscle' | 'description'>('image');
  const [loadingYouTubeVideo, setLoadingYouTubeVideo] = useState(false);

  const handleOpenYouTubeVideo = async () => {
    if (!exercise) return;

    try {
      setLoadingYouTubeVideo(true);
      const response = await api.get(`/exercises/${exercise.id}/youtube-video`);
      const video = response.data?.data || response.data;

      if (video && video.url) {
        window.open(video.url, '_blank');
      } else {
        alert('Vídeo do YouTube não encontrado para este exercício.');
      }
    } catch (error: any) {
      console.error('Erro ao buscar vídeo do YouTube:', error);
      const errorMessage = error.response?.data?.message || 'Erro ao buscar vídeo do YouTube. Tente novamente.';
      alert(errorMessage);
    } finally {
      setLoadingYouTubeVideo(false);
    }
  };

  useEffect(() => {
    if (!isHydrated) return;

    if (!isAuthenticated || !user) {
      router.push('/login');
      return;
    }

    fetchExercise();
  }, [isAuthenticated, user, isHydrated, router, exerciseId]);

  const fetchExercise = async () => {
    try {
      const [exerciseRes, similarRes, substitutionsRes] = await Promise.all([
        api.get(`/exercises/${exerciseId}`),
        api.get(`/exercises/${exerciseId}/similar`),
        api.get(`/exercises/${exerciseId}/substitutions${user?.id ? `?studentId=${user.id}` : ''}`),
      ]);

      const exerciseData = exerciseRes.data?.data || exerciseRes.data;
      setExercise(exerciseData);
      setSimilarExercises(similarRes.data?.data || similarRes.data || []);
      setSubstitutions(substitutionsRes.data?.data || substitutionsRes.data || []);

      // Verificar contraindicações se for aluno
      if (user?.role === 'ALUNO' && user?.id) {
        try {
          const contraRes = await api.get(`/exercises/${exerciseId}/contraindications`);
          setContraindications(contraRes.data?.data || contraRes.data);
        } catch (error) {
          // Ignorar erro se não houver contraindicações
        }
      }
    } catch (error) {
      console.error('Erro ao buscar exercício:', error);
    } finally {
      setLoading(false);
    }
  };

  const canEdit = user?.role === 'ADMIN' || user?.role === 'PERSONAL';

  if (!isHydrated || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <p className="text-gray-600">Carregando...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user || !exercise) {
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
            {canEdit && (
              <Button onClick={() => router.push(`/exercises/${exerciseId}/edit`)}>
                <Edit className="w-4 h-4 mr-2" />
                Editar
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{exercise.name}</h1>
          <div className="flex flex-wrap items-center gap-3 mt-3">
            {exercise.category && (
              <Badge variant="default" className="text-sm">
                {exercise.category}
              </Badge>
            )}
            {exercise.level && (
              <Badge variant="secondary" className="text-sm capitalize">
                {exercise.level}
              </Badge>
            )}
            {exercise.equipment && (
              <Badge variant="outline" className="text-sm">
                {exercise.equipment}
              </Badge>
            )}
            {exercise.targetMuscles && exercise.targetMuscles.length > 0 && (
              <Badge variant="outline" className="text-sm">
                {exercise.targetMuscles[0]}
              </Badge>
            )}
          </div>
        </motion.div>

        {/* Abas de Visualização */}
        <Card className="mb-6">
          <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'image' | 'muscle' | 'description')}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="image" className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4" />
                Imagem
              </TabsTrigger>
              <TabsTrigger value="muscle" className="flex items-center gap-2">
                <Target className="w-4 h-4" />
                Músculo
              </TabsTrigger>
              <TabsTrigger value="description" className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Descrição
              </TabsTrigger>
            </TabsList>

            <TabsContent value="image" className="mt-4">
              <div className="space-y-4">
                {/* Debug: verificar dados */}
                {process.env.NODE_ENV === 'development' && (
                  <div className="text-xs text-gray-500 p-2 bg-gray-50 rounded mb-2">
                    Debug: images={JSON.stringify(exercise.images)}, videoUrl={exercise.videoUrl}
                  </div>
                )}
                {/* Verificar se há imagens ou videoUrl com GIF */}
                {(() => {
                  // PRIORIDADE 1: Se o exercício tem exercisedbId mas não tem images, buscar GIF do proxy
                  if (exercise.exercisedbId && (!exercise.images || exercise.images.length === 0) && !exercise.videoUrl) {
                    const gifUrl = `/exercises/exercisedb/${exercise.exercisedbId}/gif?resolution=360`;
                    return (
                      <div className="relative w-full aspect-square bg-gray-100 rounded-lg overflow-hidden border border-gray-200">
                        <AuthenticatedImage
                          src={gifUrl}
                          alt={`${exercise.name} - Demonstração GIF`}
                          className="w-full h-full object-contain p-4"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'none';
                            const parent = target.parentElement;
                            if (parent) {
                              parent.innerHTML = `
                                <div class="flex items-center justify-center h-full">
                                  <div class="text-center">
                                    <p class="text-gray-500 text-sm">GIF não disponível</p>
                                  </div>
                                </div>
                              `;
                            }
                          }}
                          loading="lazy"
                        />
                      </div>
                    );
                  }
                  
                  // PRIORIDADE 2: Se não houver images mas houver videoUrl com GIF, usar videoUrl
                  if ((!exercise.images || exercise.images.length === 0) && exercise.videoUrl && (exercise.videoUrl.includes('.gif') || exercise.videoUrl.endsWith('.gif') || exercise.videoUrl.includes('/gif'))) {
                    const needsAuth = exercise.videoUrl.startsWith('/exercises/exercisedb/');
                    return (
                      <div className="relative w-full aspect-square bg-gray-100 rounded-lg overflow-hidden border border-gray-200">
                        {needsAuth ? (
                          <AuthenticatedImage
                            src={exercise.videoUrl}
                            alt={`${exercise.name} - Demonstração GIF`}
                            className="w-full h-full object-contain p-4"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.style.display = 'none';
                              const parent = target.parentElement;
                              if (parent) {
                                parent.innerHTML = `
                                  <div class="flex items-center justify-center h-full">
                                    <div class="text-center">
                                      <p class="text-gray-500 text-sm">GIF não disponível</p>
                                    </div>
                                  </div>
                                `;
                              }
                            }}
                            loading="lazy"
                          />
                        ) : (
                          <img
                            src={exercise.videoUrl}
                            alt={`${exercise.name} - Demonstração GIF`}
                            className="w-full h-full object-contain p-4"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.style.display = 'none';
                              const parent = target.parentElement;
                              if (parent) {
                                parent.innerHTML = `
                                  <div class="flex items-center justify-center h-full">
                                    <div class="text-center">
                                      <p class="text-gray-500 text-sm">GIF não disponível</p>
                                    </div>
                                  </div>
                                `;
                              }
                            }}
                            loading="lazy"
                          />
                        )}
                      </div>
                    );
                  }
                  
                  // Se houver images, exibir normalmente
                  if (exercise.images && exercise.images.length > 0) {
                    return (
                      <div className="grid grid-cols-1 gap-4">
                        {exercise.images.map((imageUrl, index) => {
                      // URLs do ExerciseDB podem ser relativas (proxy) ou absolutas
                      const fullImageUrl = imageUrl?.startsWith('http') 
                        ? imageUrl 
                        : imageUrl?.startsWith('/exercises/exercisedb/')
                        ? imageUrl // URL do proxy do backend
                        : imageUrl?.startsWith('/')
                        ? `https://wger.de${imageUrl}`
                        : `https://wger.de/${imageUrl}`;
                      
                      // Verificar se é um GIF
                      const isGif = fullImageUrl.toLowerCase().endsWith('.gif') 
                        || fullImageUrl.includes('.gif')
                        || fullImageUrl.includes('/gif');
                      
                      // Verificar se precisa de autenticação (URLs do proxy do backend)
                      const needsAuth = fullImageUrl.startsWith('/exercises/exercisedb/');
                      
                      return (
                        <div key={index} className="relative w-full aspect-square bg-gray-100 rounded-lg overflow-hidden border border-gray-200">
                          {needsAuth ? (
                            <AuthenticatedImage
                              src={fullImageUrl}
                              alt={`${exercise.name} - ${isGif ? 'GIF' : 'Imagem'} ${index + 1}`}
                              className="w-full h-full object-contain p-4"
                              onError={(e) => {
                                const target = e.target as HTMLImageElement;
                                target.style.display = 'none';
                                const parent = target.parentElement;
                                if (parent) {
                                  parent.innerHTML = `
                                    <div class="flex items-center justify-center h-full">
                                      <div class="text-center">
                                        <p class="text-gray-500 text-sm">${isGif ? 'GIF' : 'Imagem'} não disponível</p>
                                      </div>
                                    </div>
                                  `;
                                }
                              }}
                              loading="lazy"
                            />
                          ) : (
                            <img
                              src={fullImageUrl}
                              alt={`${exercise.name} - ${isGif ? 'GIF' : 'Imagem'} ${index + 1}`}
                              className="w-full h-full object-contain p-4"
                              onError={(e) => {
                                const target = e.target as HTMLImageElement;
                                target.style.display = 'none';
                                const parent = target.parentElement;
                                if (parent) {
                                  parent.innerHTML = `
                                    <div class="flex items-center justify-center h-full">
                                      <div class="text-center">
                                        <p class="text-gray-500 text-sm">${isGif ? 'GIF' : 'Imagem'} não disponível</p>
                                      </div>
                                    </div>
                                  `;
                                }
                              }}
                              loading="lazy"
                            />
                          )}
                        </div>
                      );
                    })}
                      </div>
                    );
                  }
                  
                  // Fallback para videoUrl não-GIF
                  if (exercise.videoUrl && !exercise.videoUrl.includes('.gif') && !exercise.videoUrl.endsWith('.gif')) {
                    return (
                      <div className="aspect-video bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden">
                        <Button
                          variant="outline"
                          onClick={handleOpenYouTubeVideo}
                          disabled={loadingYouTubeVideo}
                          className="flex items-center gap-2"
                        >
                          <Play className="w-4 h-4" />
                          {loadingYouTubeVideo ? 'Buscando vídeo...' : 'Assistir Vídeo de Demonstração'}
                        </Button>
                      </div>
                    );
                  }
                  
                  // Nenhuma imagem ou vídeo disponível
                  return (
                    <div className="aspect-square bg-gray-100 rounded-lg flex items-center justify-center">
                      <div className="text-center">
                        <ImageIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-600">Nenhuma imagem disponível</p>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </TabsContent>

            <TabsContent value="muscle" className="mt-4">
              <div className="space-y-6">
                {exercise.targetMuscles && exercise.targetMuscles.length > 0 ? (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.1 }}
                  >
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Músculos Alvo</h3>
                    <div className="flex flex-wrap gap-2">
                      {exercise.targetMuscles.map((muscle, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: index * 0.05 }}
                        >
                          <Badge variant="secondary" className="px-4 py-2 text-sm font-medium">
                            {muscle}
                          </Badge>
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                ) : (
                  <p className="text-gray-600">Nenhum músculo especificado</p>
                )}
                
                {exercise.equipment && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Equipamento</h3>
                    <Badge variant="outline">{exercise.equipment}</Badge>
                  </div>
                )}
                
                {exercise.level && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Nível</h3>
                    <Badge variant="secondary" className="capitalize">{exercise.level}</Badge>
                  </div>
                )}

                {exercise.category && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Categoria</h3>
                    <Badge variant="default">{exercise.category}</Badge>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="description" className="mt-4">
              <div className="space-y-6">
                {exercise.description ? (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Descrição</h3>
                    <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">{exercise.description}</p>
                  </div>
                ) : (
                  <p className="text-gray-600">Nenhuma descrição disponível</p>
                )}
                
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Vídeo de Demonstração</h3>
                  <Button
                    variant="outline"
                    onClick={handleOpenYouTubeVideo}
                    disabled={loadingYouTubeVideo}
                    className="flex items-center gap-2"
                  >
                    <Play className="w-4 h-4" />
                    {loadingYouTubeVideo ? 'Buscando vídeo...' : 'Assistir Vídeo no YouTube'}
                  </Button>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <Card>
            <CardHeader>
              <CardTitle>Informações Básicas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {exercise.equipment && (
                <div>
                  <span className="text-sm font-medium text-gray-900">Equipamento:</span>
                  <p className="text-gray-600">{exercise.equipment}</p>
                </div>
              )}
              <div>
                <span className="text-sm font-medium text-gray-900">Nível:</span>
                <p className="text-gray-600 capitalize">{exercise.level}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Vídeo</CardTitle>
            </CardHeader>
            <CardContent>
              <Button
                variant="outline"
                onClick={handleOpenYouTubeVideo}
                disabled={loadingYouTubeVideo}
                className="w-full"
              >
                <Play className="w-4 h-4 mr-2" />
                {loadingYouTubeVideo ? 'Buscando vídeo...' : 'Assistir Vídeo no YouTube'}
              </Button>
            </CardContent>
          </Card>
        </div>

        {exercise.targetMuscles && exercise.targetMuscles.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="w-5 h-5" />
                  Músculos Alvo
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {exercise.targetMuscles.map((muscle, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: index * 0.05 }}
                      whileHover={{ scale: 1.05 }}
                    >
                      <Badge variant="secondary" className="px-3 py-1 text-sm">
                        {muscle}
                      </Badge>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Vídeo Destacado */}
        {exercise.videoUrl && !exercise.videoUrl.includes('.gif') && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mb-6"
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Play className="w-5 h-5" />
                  Vídeo de Execução
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="aspect-video bg-gray-900 rounded-lg overflow-hidden flex items-center justify-center">
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={handleOpenYouTubeVideo}
                    disabled={loadingYouTubeVideo}
                    className="bg-white hover:bg-gray-100"
                  >
                    <Play className="w-5 h-5 mr-2" />
                    {loadingYouTubeVideo ? 'Buscando vídeo...' : 'Assistir Vídeo no YouTube'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Biomecânica Detalhada */}
        {exercise.biomechanics && Object.keys(exercise.biomechanics).length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="mb-6"
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="w-5 h-5" />
                  Biomecânica
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Object.entries(exercise.biomechanics).map(([key, value], index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: index * 0.05 }}
                      className="p-4 bg-gray-50 rounded-lg border border-gray-200"
                    >
                      <div className="text-sm font-medium text-gray-900 capitalize mb-1">
                        {key.replace(/([A-Z])/g, ' $1').trim()}
                      </div>
                      <div className="text-sm text-gray-600">
                        {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Erros Comuns - Cards de Alerta */}
        {exercise.commonMistakes && exercise.commonMistakes.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mb-6"
          >
            <Card className="border-yellow-300 bg-yellow-50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-yellow-900">
                  <AlertTriangle className="w-5 h-5" />
                  Erros Comuns
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {exercise.commonMistakes.map((mistake, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="p-4 bg-white rounded-lg border border-yellow-200"
                    >
                      <div className="flex items-start gap-3">
                        <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                        <p className="text-sm text-yellow-900">{mistake}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Contraindicações Gerais */}
        {exercise.contraindications && exercise.contraindications.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="mb-6"
          >
            <Card className="border-orange-300 bg-orange-50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-orange-900">
                  <AlertTriangle className="w-5 h-5" />
                  Contraindicações Gerais
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {exercise.contraindications.map((contraindication, index) => (
                    <div
                      key={index}
                      className="p-3 bg-white rounded-lg border border-orange-200 text-sm text-orange-900"
                    >
                      {contraindication}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Avisos de Contraindicação para o Aluno */}
        {contraindications && contraindications.hasContraindications && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4 }}
            className="mb-6"
          >
            <Card className="border-red-500 bg-red-50 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center text-red-900 text-xl">
                  <AlertTriangle className="w-6 h-6 mr-2" />
                  ⚠️ Aviso Importante: Contraindicações para Você
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <p className="text-red-800 font-medium mb-4">
                    Este exercício pode agravar suas lesões. Consulte seu personal trainer antes de realizar.
                  </p>
                  {contraindications.warnings.map((warning, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="p-4 bg-white rounded-lg border-2 border-red-300"
                    >
                      <div className="flex items-start gap-3">
                        <AlertTriangle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
                        <div className="flex-1">
                          <p className="font-semibold text-red-900 mb-2">{warning.message}</p>
                          <div className="space-y-1 text-sm">
                            <p className="text-red-700">
                              <span className="font-medium">Lesão:</span> {warning.injury}
                            </p>
                            <p className="text-red-700">
                              <span className="font-medium">Tipo:</span> {warning.type}
                            </p>
                            <p className="text-red-700">
                              <span className="font-medium">Severidade:</span> {warning.severity}
                            </p>
                            {warning.description && (
                              <p className="text-red-600 mt-2 italic">{warning.description}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {similarExercises.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card>
              <CardHeader>
                <CardTitle>Exercícios Similares</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {similarExercises.map((similar, index) => (
                    <motion.div
                      key={similar.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      whileHover={{ scale: 1.02 }}
                    >
                      <Card
                        className="cursor-pointer hover:border-gray-300 transition-colors"
                        onClick={() => router.push(`/exercises/${similar.id}`)}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between">
                            <div>
                              <h4 className="font-medium text-gray-900">{similar.name}</h4>
                              {similar.description && (
                                <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                                  {similar.description}
                                </p>
                              )}
                            </div>
                            {similar.similarityScore !== undefined && (
                              <Badge variant="secondary" className="text-xs font-medium">
                                {Math.round(similar.similarityScore)}%
                              </Badge>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {substitutions.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <RefreshCw className="w-5 h-5 mr-2" />
                Substituições Sugeridas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {substitutions.map((sub) => (
                  <Card
                    key={sub.id}
                    className="cursor-pointer hover:border-gray-300 transition-colors"
                    onClick={() => router.push(`/exercises/${sub.id}`)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium text-gray-900">{sub.name}</h4>
                            {sub.automatic && (
                              <span className="px-2 py-1 bg-gray-100 text-gray-900 rounded text-xs">
                                Automática
                              </span>
                            )}
                          </div>
                          {sub.description && (
                            <p className="text-sm text-gray-600 mt-1">{sub.description}</p>
                          )}
                          {sub.reason && (
                            <p className="text-sm text-gray-500 mt-1 italic">{sub.reason}</p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

