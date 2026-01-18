'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Upload, X, Video, Eye, EyeOff } from 'lucide-react';
import { HomeButton } from '@/components/navigation/HomeButton';

export default function CreateExercisePage() {
  const router = useRouter();
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string>('');
  const [showPreview, setShowPreview] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    equipment: '',
    level: 'iniciante',
    category: '',
    videoUrl: '',
    targetMuscles: '',
    commonMistakes: '',
    contraindications: '',
  });

  useEffect(() => {
    if (!isHydrated) return;

    if (!isAuthenticated || !user) {
      router.push('/login');
      return;
    }

    if (user.role !== 'ADMIN' && user.role !== 'PERSONAL') {
      router.push('/exercises');
      return;
    }
  }, [isAuthenticated, user, isHydrated, router]);

  const handleVideoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validar tipo de arquivo
      const allowedTypes = ['video/mp4', 'video/mpeg', 'video/quicktime', 'video/x-msvideo', 'video/webm'];
      if (!allowedTypes.includes(file.type)) {
        setError('Tipo de arquivo não permitido. Use MP4, MOV, AVI ou WEBM.');
        return;
      }
      
      // Validar tamanho (100MB)
      if (file.size > 100 * 1024 * 1024) {
        setError('Arquivo muito grande. Tamanho máximo: 100MB.');
        return;
      }
      
      setSelectedVideo(file);
      setError('');
      
      // Criar preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setVideoPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleVideoUpload = async () => {
    if (!selectedVideo) return;

    setUploadingVideo(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('video', selectedVideo);

      const response = await api.post('/exercises/upload-video', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const data = response.data?.data || response.data;
      setFormData((prev) => ({
        ...prev,
        videoUrl: data.videoUrl,
      }));
      
      // Limpar seleção após upload bem-sucedido
      setSelectedVideo(null);
      setVideoPreview('');
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Erro ao fazer upload do vídeo';
      setError(errorMessage);
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleRemoveVideo = () => {
    setSelectedVideo(null);
    setVideoPreview('');
    setFormData((prev) => ({
      ...prev,
      videoUrl: '',
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const exerciseData = {
        name: formData.name,
        description: formData.description || undefined,
        equipment: formData.equipment || undefined,
        level: formData.level,
        category: formData.category || undefined,
        videoUrl: formData.videoUrl || undefined,
        targetMuscles: formData.targetMuscles
          .split(',')
          .map((m) => m.trim())
          .filter((m) => m.length > 0),
        commonMistakes: formData.commonMistakes
          ? formData.commonMistakes.split(',').map((m) => m.trim()).filter((m) => m.length > 0)
          : undefined,
        contraindications: formData.contraindications
          ? formData.contraindications.split(',').map((c) => c.trim()).filter((c) => c.length > 0)
          : undefined,
      };

      const response = await api.post('/exercises', exerciseData);
      router.push(`/exercises/${response.data?.data?.id || response.data?.id}`);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Erro ao criar exercício';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (!isHydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <p className="text-gray-600">Carregando...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user || (user.role !== 'ADMIN' && user.role !== 'PERSONAL')) {
    return null;
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <HomeButton />
              <h1 className="text-3xl font-bold text-gray-900">Criar Exercício</h1>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowPreview(!showPreview)}
              className="flex items-center gap-2"
            >
              {showPreview ? (
                <>
                  <EyeOff className="w-4 h-4" />
                  Ocultar Preview
                </>
              ) : (
                <>
                  <Eye className="w-4 h-4" />
                  Mostrar Preview
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className={`grid gap-6 ${showPreview ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'}`}>
          <Card>
            <CardHeader>
              <CardTitle>Informações do Exercício</CardTitle>
            </CardHeader>
            <CardContent>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-4 p-3 bg-red-50 border border-red-300 text-red-900 rounded"
                >
                  {error}
                </motion.div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-900 mb-1">
                  Nome do Exercício *
                </label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  placeholder="Ex: Supino Reto"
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
                  placeholder="Descrição do exercício..."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="equipment" className="block text-sm font-medium text-gray-900 mb-1">
                    Equipamento
                  </label>
                  <Input
                    id="equipment"
                    value={formData.equipment}
                    onChange={(e) => setFormData({ ...formData, equipment: e.target.value })}
                    placeholder="Ex: barra, halteres..."
                  />
                </div>

                <div>
                  <label htmlFor="level" className="block text-sm font-medium text-gray-900 mb-1">
                    Nível *
                  </label>
                  <select
                    id="level"
                    className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                    value={formData.level}
                    onChange={(e) => setFormData({ ...formData, level: e.target.value })}
                    required
                  >
                    <option value="iniciante">Iniciante</option>
                    <option value="intermediario">Intermediário</option>
                    <option value="avancado">Avançado</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="category" className="block text-sm font-medium text-gray-900 mb-1">
                    Categoria
                  </label>
                  <select
                    id="category"
                    className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  >
                    <option value="">Selecione uma categoria</option>
                    <option value="força">Força</option>
                    <option value="hipertrofia">Hipertrofia</option>
                    <option value="cardio">Cardio</option>
                    <option value="mobilidade">Mobilidade</option>
                    <option value="equilíbrio">Equilíbrio</option>
                    <option value="alongamento">Alongamento</option>
                    <option value="pliometria">Pliometria</option>
                    <option value="reabilitação">Reabilitação</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="targetMuscles" className="block text-sm font-medium text-gray-900 mb-1">
                  Músculos Alvo * (separados por vírgula)
                </label>
                <Input
                  id="targetMuscles"
                  value={formData.targetMuscles}
                  onChange={(e) => setFormData({ ...formData, targetMuscles: e.target.value })}
                  required
                  placeholder="Ex: peitoral, triceps, ombro anterior"
                />
                {formData.targetMuscles && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {formData.targetMuscles
                      .split(',')
                      .map((m) => m.trim())
                      .filter((m) => m.length > 0)
                      .map((muscle, index) => (
                        <Badge key={index} variant="secondary" className="text-sm">
                          {muscle}
                        </Badge>
                      ))}
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="videoUrl" className="block text-sm font-medium text-gray-900 mb-1">
                  Vídeo Demonstrativo
                </label>
                <div className="space-y-3">
                  {/* Upload de vídeo */}
                  <div>
                    <label
                      htmlFor="video-upload"
                      className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <Upload className="w-8 h-8 mb-2 text-gray-500" />
                        <p className="mb-2 text-sm text-gray-500">
                          <span className="font-semibold">Clique para fazer upload</span> ou arraste o arquivo
                        </p>
                        <p className="text-xs text-gray-500">MP4, MOV, AVI ou WEBM (máx. 100MB)</p>
                      </div>
                      <input
                        id="video-upload"
                        type="file"
                        accept="video/mp4,video/mpeg,video/quicktime,video/x-msvideo,video/webm"
                        className="hidden"
                        onChange={handleVideoSelect}
                      />
                    </label>
                    
                    {selectedVideo && (
                      <div className="mt-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Video className="w-5 h-5 text-gray-600" />
                            <span className="text-sm text-gray-700">{selectedVideo.name}</span>
                            <span className="text-xs text-gray-500">
                              ({(selectedVideo.size / 1024 / 1024).toFixed(2)} MB)
                            </span>
                          </div>
                          <div className="flex gap-2">
                            {!formData.videoUrl && (
                              <Button
                                type="button"
                                size="sm"
                                onClick={handleVideoUpload}
                                disabled={uploadingVideo}
                              >
                                {uploadingVideo ? 'Enviando...' : 'Enviar Vídeo'}
                              </Button>
                            )}
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={handleRemoveVideo}
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                        {videoPreview && (
                          <video
                            src={videoPreview}
                            controls
                            className="mt-3 w-full rounded-lg max-h-64"
                          />
                        )}
                      </div>
                    )}
                    
                    {formData.videoUrl && !selectedVideo && (
                      <div className="mt-3 p-3 bg-green-50 rounded-lg border border-green-200">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Video className="w-5 h-5 text-green-600" />
                            <span className="text-sm text-green-700">Vídeo enviado com sucesso</span>
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={handleRemoveVideo}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                        <video
                          src={`${api.defaults.baseURL}${formData.videoUrl}`}
                          controls
                          className="mt-3 w-full rounded-lg max-h-64"
                        />
                      </div>
                    )}
                  </div>
                  
                  {/* Ou URL do YouTube */}
                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-gray-300"></div>
                    </div>
                    <div className="relative flex justify-center text-sm">
                      <span className="px-2 bg-white text-gray-500">ou</span>
                    </div>
                  </div>
                  
                  <Input
                    id="videoUrl"
                    type="url"
                    value={formData.videoUrl}
                    onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
                    placeholder="https://youtube.com/watch?v=..."
                  />
                </div>
              </div>

              <div>
                <label htmlFor="commonMistakes" className="block text-sm font-medium text-gray-900 mb-1">
                  Erros Comuns (separados por vírgula)
                </label>
                <Input
                  id="commonMistakes"
                  value={formData.commonMistakes}
                  onChange={(e) => setFormData({ ...formData, commonMistakes: e.target.value })}
                  placeholder="Ex: Arquear muito as costas, Não controlar a descida"
                />
              </div>

              <div>
                <label htmlFor="contraindications" className="block text-sm font-medium text-gray-900 mb-1">
                  Contraindicações (separadas por vírgula)
                </label>
                <Input
                  id="contraindications"
                  value={formData.contraindications}
                  onChange={(e) => setFormData({ ...formData, contraindications: e.target.value })}
                  placeholder="Ex: ombro, cotovelo"
                />
              </div>

              <div className="flex gap-4">
                <Button type="submit" disabled={loading}>
                  {loading ? 'Criando...' : 'Criar Exercício'}
                </Button>
                <Button type="button" variant="outline" onClick={() => router.back()}>
                  Cancelar
                </Button>
              </div>
            </form>
            </CardContent>
          </Card>

        {/* Preview em Tempo Real */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={showPreview ? { opacity: 1, x: 0 } : { opacity: 0, x: 20 }}
          className={`lg:sticky lg:top-8 h-fit ${showPreview ? 'block' : 'hidden'}`}
        >
          <Card>
            <CardHeader>
              <CardTitle>Preview do Exercício</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {formData.name ? (
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">{formData.name}</h3>
                    {formData.description && (
                      <p className="text-gray-600 text-sm mb-4">{formData.description}</p>
                    )}
                  </div>
                ) : (
                  <p className="text-gray-400 text-sm">Digite o nome do exercício para ver o preview</p>
                )}

                <div className="flex flex-wrap gap-2">
                  {formData.equipment && (
                    <Badge variant="outline">{formData.equipment}</Badge>
                  )}
                  {formData.level && (
                    <Badge variant="secondary" className="capitalize">
                      {formData.level}
                    </Badge>
                  )}
                  {formData.category && (
                    <Badge variant="default">{formData.category}</Badge>
                  )}
                </div>

                {formData.targetMuscles && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-900 mb-2">Músculos Alvo</h4>
                    <div className="flex flex-wrap gap-2">
                      {formData.targetMuscles
                        .split(',')
                        .map((m) => m.trim())
                        .filter((m) => m.length > 0)
                        .map((muscle, index) => (
                          <Badge key={index} variant="secondary">
                            {muscle}
                          </Badge>
                        ))}
                    </div>
                  </div>
                )}

                {formData.videoUrl && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-900 mb-2">Vídeo</h4>
                    <div className="aspect-video bg-gray-100 rounded-lg flex items-center justify-center">
                      {formData.videoUrl.includes('youtube.com') || formData.videoUrl.includes('youtu.be') ? (
                        <p className="text-sm text-gray-600">Vídeo do YouTube</p>
                      ) : (
                        <video
                          src={`${api.defaults.baseURL}${formData.videoUrl}`}
                          controls
                          className="w-full h-full rounded-lg"
                        />
                      )}
                    </div>
                  </div>
                )}

                {formData.commonMistakes && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-900 mb-2">Erros Comuns</h4>
                    <ul className="list-disc list-inside space-y-1 text-sm text-gray-600">
                      {formData.commonMistakes
                        .split(',')
                        .map((m) => m.trim())
                        .filter((m) => m.length > 0)
                        .map((mistake, index) => (
                          <li key={index}>{mistake}</li>
                        ))}
                    </ul>
                  </div>
                )}

                {formData.contraindications && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-900 mb-2">Contraindicações</h4>
                    <div className="flex flex-wrap gap-2">
                      {formData.contraindications
                        .split(',')
                        .map((c) => c.trim())
                        .filter((c) => c.length > 0)
                        .map((contraindication, index) => (
                          <Badge key={index} variant="destructive">
                            {contraindication}
                          </Badge>
                        ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  );
}


