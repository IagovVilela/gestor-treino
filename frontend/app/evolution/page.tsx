'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  TrendingUp, 
  TrendingDown, 
  Plus, 
  Calendar,
  Weight,
  Ruler,
  Camera,
  BarChart3,
  Target,
  Award,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  X,
  ZoomIn,
  ZoomOut,
  Edit,
  Trash2
} from 'lucide-react';
import { HomeButton } from '@/components/navigation/HomeButton';
import AuthenticatedImage from '@/components/AuthenticatedImage';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts';

interface PhysicalEvolution {
  id: string;
  weight?: number;
  measurements?: {
    arm?: number;
    chest?: number;
    waist?: number;
    hip?: number;
    thigh?: number;
    calf?: number;
  };
  photos?: string[];
  photoPrivacy: boolean;
  recordedAt: string;
  createdAt: string;
}

interface ExerciseLoadHistory {
  id: string;
  weight: number;
  sets: number;
  reps: number;
  volume: number;
  recordedAt: string;
  exercise: {
    id: string;
    name: string;
  };
}

// Mapeamento de tradução das medidas
const measurementTranslations: Record<string, string> = {
  arm: 'Braço',
  chest: 'Peito',
  waist: 'Cintura',
  hip: 'Quadril',
  thigh: 'Coxa',
  calf: 'Panturrilha',
};

export default function EvolutionPage() {
  const router = useRouter();
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [studentId, setStudentId] = useState<string | null>(null);
  const [evolutions, setEvolutions] = useState<PhysicalEvolution[]>([]);
  const [loadHistory, setLoadHistory] = useState<ExerciseLoadHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [chartData, setChartData] = useState<any>(null);
  const [chartType, setChartType] = useState<'weight' | 'measurements' | 'loads'>('weight');
  const [formData, setFormData] = useState({
    weight: '',
    arm: '',
    chest: '',
    waist: '',
    hip: '',
    thigh: '',
    calf: '',
    photoPrivacy: false,
    recordedAt: new Date().toISOString().split('T')[0],
  });
  const [submitting, setSubmitting] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [selectedPhotos, setSelectedPhotos] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [uploadedPhotoUrls, setUploadedPhotoUrls] = useState<string[]>([]);
  const [selectedEvolutionForComparison, setSelectedEvolutionForComparison] = useState<string | null>(null);
  const [showPhotoGallery, setShowPhotoGallery] = useState(false);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);
  const [photoZoom, setPhotoZoom] = useState(100);
  const [allPhotos, setAllPhotos] = useState<Array<{ evolution: PhysicalEvolution; photo: string; idx: number }>>([]);
  const [showComparison, setShowComparison] = useState(false);
  const [comparisonPhoto1, setComparisonPhoto1] = useState<string | null>(null);
  const [comparisonPhoto2, setComparisonPhoto2] = useState<string | null>(null);
  const [comparisonSlider, setComparisonSlider] = useState(50);
  const [weightGoal, setWeightGoal] = useState<number | null>(null);
  const [showGoalDialog, setShowGoalDialog] = useState(false);
  const [historyFilters, setHistoryFilters] = useState({
    startDate: '',
    endDate: '',
    hasWeight: false,
    hasMeasurements: false,
    hasPhotos: false,
  });
  const [filteredEvolutions, setFilteredEvolutions] = useState<PhysicalEvolution[]>([]);
  const [studentName, setStudentName] = useState<string>('');
  const [editingEvolutionId, setEditingEvolutionId] = useState<string | null>(null);
  const [deletingEvolutionId, setDeletingEvolutionId] = useState<string | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);

  useEffect(() => {
    if (!isHydrated) return;

    if (!isAuthenticated || !user) {
      router.push('/login');
      return;
    }

    // Verificar se há studentId na query string (para personal trainer)
    const urlParams = new URLSearchParams(window.location.search);
    const studentIdParam = urlParams.get('studentId');
    
    if (studentIdParam && (user.role === 'PERSONAL' || user.role === 'ADMIN')) {
      // Personal trainer visualizando evolução de aluno
      setStudentId(studentIdParam);
    } else {
      // Aluno visualizando sua própria evolução
      fetchStudentId();
    }
  }, [isAuthenticated, user, isHydrated, router]);

  // Buscar nome do aluno se for personal trainer
  useEffect(() => {
    if (studentId && user && (user.role === 'PERSONAL' || user.role === 'ADMIN')) {
      const urlParams = new URLSearchParams(window.location.search);
      const studentIdParam = urlParams.get('studentId');
      
      if (studentIdParam) {
        api.get(`/students/${studentIdParam}/profile`)
          .then((response) => {
            const data = response.data?.data || response.data;
            if (data?.user?.name) {
              setStudentName(data.user.name);
            }
          })
          .catch((error) => {
            console.error('Erro ao buscar dados do aluno:', error);
          });
      }
    }
  }, [studentId, user]);

  useEffect(() => {
    if (studentId) {
      fetchEvolutionHistory();
      fetchLoadHistory();
      fetchChartData();
      // Carregar meta de peso do localStorage
      const savedGoal = localStorage.getItem(`weightGoal_${studentId}`);
      if (savedGoal) {
        setWeightGoal(parseFloat(savedGoal));
      }
    }
  }, [studentId, chartType]);

  useEffect(() => {
    // Aplicar filtros ao histórico
    let filtered = [...evolutions];
    
    if (historyFilters.startDate) {
      filtered = filtered.filter(e => new Date(e.recordedAt) >= new Date(historyFilters.startDate));
    }
    
    if (historyFilters.endDate) {
      filtered = filtered.filter(e => new Date(e.recordedAt) <= new Date(historyFilters.endDate + 'T23:59:59'));
    }
    
    if (historyFilters.hasWeight) {
      filtered = filtered.filter(e => e.weight !== null && e.weight !== undefined);
    }
    
    if (historyFilters.hasMeasurements) {
      filtered = filtered.filter(e => e.measurements && Object.keys(e.measurements).length > 0);
    }
    
    if (historyFilters.hasPhotos) {
      filtered = filtered.filter(e => e.photos && e.photos.length > 0);
    }
    
    setFilteredEvolutions(filtered);
  }, [evolutions, historyFilters]);

  const fetchStudentId = async () => {
    try {
      // Usar userId diretamente - o backend vai tratar de buscar o Student.id
      setStudentId(user.id);
    } catch (error) {
      console.error('Erro ao buscar studentId:', error);
    }
  };

  const fetchEvolutionHistory = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/evolution/${studentId}/history`);
      const data = response.data?.data || response.data;
      const evolutionsData = Array.isArray(data) ? data : [];
      
      // Parsear fotos e medidas se vierem como string JSON
      const parsedEvolutions = evolutionsData.map((evolution: any) => {
        let photos = evolution.photos;
        if (typeof photos === 'string') {
          try {
            photos = photos ? JSON.parse(photos) : [];
          } catch (e) {
            console.error('Erro ao parsear photos:', e, photos);
            photos = [];
          }
        }
        if (!Array.isArray(photos)) {
          photos = photos ? [photos] : [];
        }
        
        let measurements = evolution.measurements;
        if (typeof measurements === 'string') {
          try {
            measurements = measurements ? JSON.parse(measurements) : null;
          } catch (e) {
            console.error('Erro ao parsear measurements:', e, measurements);
            measurements = null;
          }
        }
        
        return {
          ...evolution,
          photos: photos || [],
          measurements: measurements || null,
        };
      });
      
      console.log('Evolutions parsed:', parsedEvolutions);
      setEvolutions(parsedEvolutions);
    } catch (error) {
      console.error('Erro ao buscar histórico de evolução:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchLoadHistory = async () => {
    try {
      const response = await api.get(`/evolution/${studentId}/loads`);
      const data = response.data?.data || response.data;
      setLoadHistory(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Erro ao buscar histórico de cargas:', error);
    }
  };

  const fetchChartData = async () => {
    try {
      const response = await api.get(`/evolution/${studentId}/charts?type=${chartType}`);
      const data = response.data?.data || response.data;
      setChartData(data);
    } catch (error) {
      console.error('Erro ao buscar dados do gráfico:', error);
    }
  };

  const getLatestWeight = () => {
    const withWeight = evolutions.filter(e => e.weight);
    if (withWeight.length === 0) return null;
    return withWeight.sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())[0].weight;
  };

  const getLatestMeasurements = () => {
    const withMeasurements = evolutions.filter(e => e.measurements);
    if (withMeasurements.length === 0) return null;
    return withMeasurements.sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())[0].measurements;
  };

  const calculateWeightChange = () => {
    const withWeight = evolutions.filter(e => e.weight).sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime());
    if (withWeight.length < 2) return null;
    const first = withWeight[0].weight!;
    const last = withWeight[withWeight.length - 1].weight!;
    return {
      change: last - first,
      percent: ((last - first) / first) * 100,
    };
  };

  // Calcular conquistas e recordes
  const calculateAchievements = () => {
    const achievements: Array<{ type: string; title: string; description: string; icon: string }> = [];
    const records: Record<string, any> = {};

    // Recordes de peso
    const weights = evolutions.filter(e => e.weight).map(e => e.weight!);
    if (weights.length > 0) {
      records.maxWeight = Math.max(...weights);
      records.minWeight = Math.min(...weights);
      const latestWeight = getLatestWeight();
      if (latestWeight && weightGoal) {
        if (latestWeight >= weightGoal * 0.95) {
          achievements.push({
            type: 'goal',
            title: 'Meta de Peso Atingida!',
            description: `Parabéns! Você atingiu sua meta de ${weightGoal}kg`,
            icon: '🎯',
          });
        } else if (latestWeight >= weightGoal * 0.9) {
          achievements.push({
            type: 'progress',
            title: 'Quase lá!',
            description: `Você está a ${(weightGoal - latestWeight).toFixed(1)}kg da sua meta`,
            icon: '🔥',
          });
        }
      }
    }

    // Recordes de medidas
    const allMeasurements = evolutions
      .filter(e => e.measurements)
      .flatMap(e => Object.entries(e.measurements || {}));
    
    allMeasurements.forEach(([key, value]) => {
      if (!records[key]) {
        records[key] = { max: value, min: value };
      } else {
        records[key].max = Math.max(records[key].max, value);
        records[key].min = Math.min(records[key].min, value);
      }
    });

    // Recordes de carga
    if (loadHistory.length > 0) {
      records.maxLoad = Math.max(...loadHistory.map(l => l.weight));
      records.maxVolume = Math.max(...loadHistory.map(l => l.volume));
    }

    // Conquistas baseadas em consistência
    if (evolutions.length >= 10) {
      achievements.push({
        type: 'consistency',
        title: 'Dedicação!',
        description: 'Você já registrou 10+ evoluções',
        icon: '💪',
      });
    }

    if (evolutions.length >= 30) {
      achievements.push({
        type: 'consistency',
        title: 'Mestre da Consistência!',
        description: '30+ registros de evolução',
        icon: '🏆',
      });
    }

    // Conquista de progresso de peso
    const weightChange = calculateWeightChange();
    if (weightChange && Math.abs(weightChange.change) >= 5) {
      achievements.push({
        type: 'progress',
        title: weightChange.change > 0 ? 'Ganho de Massa!' : 'Perda de Peso!',
        description: `${Math.abs(weightChange.change).toFixed(1)}kg de ${weightChange.change > 0 ? 'ganho' : 'perda'}`,
        icon: weightChange.change > 0 ? '📈' : '📉',
      });
    }

    return { achievements, records };
  };

  const handleSetWeightGoal = () => {
    if (weightGoal && studentId) {
      localStorage.setItem(`weightGoal_${studentId}`, weightGoal.toString());
      setShowGoalDialog(false);
    }
  };

  const openComparison = (photo1: string, photo2: string) => {
    setComparisonPhoto1(photo1);
    setComparisonPhoto2(photo2);
    setComparisonSlider(50);
    setShowComparison(true);
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 5) {
      alert('Você pode selecionar no máximo 5 fotos');
      return;
    }
    setSelectedPhotos(files);
    const previews = files.map((file) => URL.createObjectURL(file));
    setPhotoPreviews(previews);
  };

  const handlePhotoUpload = async () => {
    if (selectedPhotos.length === 0) return;
    setUploadingPhotos(true);
    try {
      const formDataUpload = new FormData();
      selectedPhotos.forEach((photo) => {
        formDataUpload.append('photos', photo);
      });
      const response = await api.post('/evolution/upload-photos', formDataUpload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const urls = response.data?.photos || response.data?.data?.photos || [];
      setUploadedPhotoUrls(urls);
      photoPreviews.forEach((preview) => URL.revokeObjectURL(preview));
      setPhotoPreviews([]);
      setSelectedPhotos([]);
    } catch (error: any) {
      console.error('Erro ao fazer upload das fotos:', error);
      alert(error.response?.data?.message || 'Erro ao fazer upload das fotos. Tente novamente.');
    } finally {
      setUploadingPhotos(false);
    }
  };

  const removePhoto = (index: number) => {
    const newPhotos = selectedPhotos.filter((_, i) => i !== index);
    const newPreviews = photoPreviews.filter((_, i) => i !== index);
    URL.revokeObjectURL(photoPreviews[index]);
    setSelectedPhotos(newPhotos);
    setPhotoPreviews(newPreviews);
  };

  const handleEdit = (evolution: PhysicalEvolution) => {
    setEditingEvolutionId(evolution.id);
    setIsEditMode(true);
    setFormData({
      weight: evolution.weight?.toString() || '',
      arm: evolution.measurements?.arm?.toString() || '',
      chest: evolution.measurements?.chest?.toString() || '',
      waist: evolution.measurements?.waist?.toString() || '',
      hip: evolution.measurements?.hip?.toString() || '',
      thigh: evolution.measurements?.thigh?.toString() || '',
      calf: evolution.measurements?.calf?.toString() || '',
      photoPrivacy: evolution.photoPrivacy || false,
      recordedAt: new Date(evolution.recordedAt).toISOString().split('T')[0],
    });
    setUploadedPhotoUrls(evolution.photos || []);
    setSelectedPhotos([]);
    setPhotoPreviews([]);
    setShowForm(true);
  };

  const handleDelete = async () => {
    if (!deletingEvolutionId) return;
    
    try {
      await api.delete(`/evolution/${deletingEvolutionId}`);
      setDeletingEvolutionId(null);
      await fetchEvolutionHistory();
      await fetchChartData();
    } catch (error: any) {
      console.error('Erro ao deletar evolução:', error);
      alert(error.response?.data?.message || 'Erro ao deletar registro. Tente novamente.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId) {
      alert('Erro: ID do aluno não encontrado');
      return;
    }

    const hasWeight = formData.weight && parseFloat(formData.weight) > 0;
    const hasMeasurements = 
      (formData.arm && parseFloat(formData.arm) > 0) ||
      (formData.chest && parseFloat(formData.chest) > 0) ||
      (formData.waist && parseFloat(formData.waist) > 0) ||
      (formData.hip && parseFloat(formData.hip) > 0) ||
      (formData.thigh && parseFloat(formData.thigh) > 0) ||
      (formData.calf && parseFloat(formData.calf) > 0);

    if (!hasWeight && !hasMeasurements && uploadedPhotoUrls.length === 0 && selectedPhotos.length === 0) {
      alert('Por favor, preencha pelo menos o peso, uma medida corporal ou adicione fotos.');
      return;
    }

    setSubmitting(true);
    try {
      if (selectedPhotos.length > 0 && uploadedPhotoUrls.length === 0) {
        await handlePhotoUpload();
        await new Promise((resolve) => setTimeout(resolve, 500));
      }

      const measurements: any = {};
      if (formData.arm) measurements.arm = parseFloat(formData.arm);
      if (formData.chest) measurements.chest = parseFloat(formData.chest);
      if (formData.waist) measurements.waist = parseFloat(formData.waist);
      if (formData.hip) measurements.hip = parseFloat(formData.hip);
      if (formData.thigh) measurements.thigh = parseFloat(formData.thigh);
      if (formData.calf) measurements.calf = parseFloat(formData.calf);

      const payload: any = {
        recordedAt: new Date(formData.recordedAt + 'T12:00:00').toISOString(),
        photoPrivacy: formData.photoPrivacy,
      };

      if (formData.weight) {
        payload.weight = parseFloat(formData.weight);
      }

      if (Object.keys(measurements).length > 0) {
        payload.measurements = measurements;
      }

      if (uploadedPhotoUrls.length > 0) {
        payload.photos = uploadedPhotoUrls;
      }

      if (isEditMode && editingEvolutionId) {
        // Atualizar registro existente
        await api.put(`/evolution/${editingEvolutionId}`, payload);
      } else {
        // Criar novo registro
        await api.post(`/evolution?studentId=${studentId}`, payload);
      }

      setFormData({
        weight: '',
        arm: '',
        chest: '',
        waist: '',
        hip: '',
        thigh: '',
        calf: '',
        photoPrivacy: false,
        recordedAt: new Date().toISOString().split('T')[0],
      });
      setSelectedPhotos([]);
      setPhotoPreviews([]);
      setUploadedPhotoUrls([]);
      setShowForm(false);
      setIsEditMode(false);
      setEditingEvolutionId(null);
      
      await fetchEvolutionHistory();
      await fetchChartData();
    } catch (error: any) {
      console.error('Erro ao salvar evolução:', error);
      alert(error.response?.data?.message || 'Erro ao salvar evolução. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setIsEditMode(false);
    setEditingEvolutionId(null);
    setFormData({
      weight: '',
      arm: '',
      chest: '',
      waist: '',
      hip: '',
      thigh: '',
      calf: '',
      photoPrivacy: false,
      recordedAt: new Date().toISOString().split('T')[0],
    });
    setSelectedPhotos([]);
    setPhotoPreviews([]);
    setUploadedPhotoUrls([]);
  };

  if (!isHydrated || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  const latestWeight = getLatestWeight();
  const latestMeasurements = getLatestMeasurements();
  const weightChange = calculateWeightChange();
  
  // Verificar se está visualizando como personal trainer
  const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const isViewingAsPersonal = urlParams?.get('studentId') && (user?.role === 'PERSONAL' || user?.role === 'ADMIN');

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <HomeButton />
              <div>
                <h1 className="text-3xl font-bold text-gray-900">
                  {isViewingAsPersonal ? `Evolução de ${studentName || 'Aluno'}` : 'Minha Evolução'}
                </h1>
                <p className="text-gray-600 mt-1">
                  {isViewingAsPersonal ? 'Acompanhe a evolução física do seu aluno' : 'Acompanhe seu progresso físico e de cargas'}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              {!isViewingAsPersonal && (
                <Button onClick={() => setShowForm(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Registrar Evolução
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Dashboard Motivacional */}
        {(() => {
          const { achievements, records } = calculateAchievements();
          return (
            <div className="mb-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold text-gray-900">Conquistas e Recordes</h2>
                {!isViewingAsPersonal && (
                  <Button variant="outline" size="sm" onClick={() => setShowGoalDialog(true)}>
                    <Target className="w-4 h-4 mr-2" />
                    Definir Meta de Peso
                  </Button>
                )}
              </div>
              
              {achievements.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                  {achievements.map((achievement, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <Card className="border-2 border-yellow-400 bg-gradient-to-br from-yellow-50 to-orange-50">
                        <CardContent className="p-4">
                          <div className="flex items-center gap-3">
                            <span className="text-4xl">{achievement.icon}</span>
                            <div>
                              <h3 className="font-bold text-gray-900">{achievement.title}</h3>
                              <p className="text-sm text-gray-600">{achievement.description}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              )}

              {/* Recordes Pessoais */}
              <Card className="mb-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Award className="w-5 h-5" />
                    Recordes Pessoais
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {records.maxWeight && (
                      <div className="text-center p-3 bg-blue-50 rounded">
                        <div className="text-2xl font-bold text-blue-600">{records.maxWeight.toFixed(1)} kg</div>
                        <div className="text-sm text-gray-600">Maior Peso</div>
                      </div>
                    )}
                    {records.minWeight && (
                      <div className="text-center p-3 bg-green-50 rounded">
                        <div className="text-2xl font-bold text-green-600">{records.minWeight.toFixed(1)} kg</div>
                        <div className="text-sm text-gray-600">Menor Peso</div>
                      </div>
                    )}
                    {records.maxLoad && (
                      <div className="text-center p-3 bg-purple-50 rounded">
                        <div className="text-2xl font-bold text-purple-600">{records.maxLoad.toFixed(1)} kg</div>
                        <div className="text-sm text-gray-600">Maior Carga</div>
                      </div>
                    )}
                    {records.maxVolume && (
                      <div className="text-center p-3 bg-orange-50 rounded">
                        <div className="text-2xl font-bold text-orange-600">{records.maxVolume.toFixed(0)}</div>
                        <div className="text-sm text-gray-600">Maior Volume</div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          );
        })()}

        {/* Cards de Métricas Principais */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Peso Atual</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-gray-900">
                  {latestWeight ? `${latestWeight.toFixed(1)} kg` : '--'}
                </span>
                {weightChange && (
                  <Badge variant={weightChange.change > 0 ? 'default' : 'secondary'}>
                    {weightChange.change > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                    {weightChange.change > 0 ? '+' : ''}{weightChange.change.toFixed(1)} kg
                  </Badge>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Última Medida</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900">
                {evolutions.length > 0 
                  ? new Date(evolutions[0].recordedAt).toLocaleDateString('pt-BR')
                  : '--'}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Registros</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900">{evolutions.length}</div>
              <p className="text-sm text-gray-600 mt-1">Total de registros</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Histórico de Cargas</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900">{loadHistory.length}</div>
              <p className="text-sm text-gray-600 mt-1">Registros de carga</p>
            </CardContent>
          </Card>
        </div>

        {/* Gráficos */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Evolução de Peso</CardTitle>
                <div className="flex gap-2">
                  <Button
                    variant={chartType === 'weight' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setChartType('weight')}
                  >
                    Peso
                  </Button>
                  <Button
                    variant={chartType === 'measurements' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setChartType('measurements')}
                  >
                    Medidas
                  </Button>
                  <Button
                    variant={chartType === 'loads' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setChartType('loads')}
                  >
                    Cargas
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
                {chartData && chartType === 'weight' && chartData.data && (
                  <>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={chartData.data.map((d: any) => ({ ...d, goal: weightGoal }))}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Line type="monotone" dataKey="value" stroke="#8884d8" strokeWidth={2} name="Peso (kg)" dot={{ r: 4 }} />
                        {weightGoal && (
                          <Line 
                            type="monotone" 
                            dataKey="goal" 
                            stroke="#ff6b6b" 
                            strokeWidth={2} 
                            strokeDasharray="5 5"
                            name={`Meta: ${weightGoal}kg`}
                            dot={false}
                          />
                        )}
                      </LineChart>
                    </ResponsiveContainer>
                    {chartData.stats && (
                      <div className="mt-4 grid grid-cols-3 gap-4 text-sm">
                        <div>
                          <span className="text-gray-600">Mínimo:</span> <span className="font-semibold">{chartData.stats.min?.toFixed(1)} kg</span>
                        </div>
                        <div>
                          <span className="text-gray-600">Máximo:</span> <span className="font-semibold">{chartData.stats.max?.toFixed(1)} kg</span>
                        </div>
                        <div>
                          <span className="text-gray-600">Média:</span> <span className="font-semibold">{chartData.stats.avg?.toFixed(1)} kg</span>
                        </div>
                        {chartData.stats.change && (
                          <div className="col-span-3">
                            <span className="text-gray-600">Variação desde o início:</span>{' '}
                            <span className={`font-semibold ${chartData.stats.change > 0 ? 'text-green-600' : 'text-red-600'}`}>
                              {chartData.stats.change > 0 ? '+' : ''}{chartData.stats.change.toFixed(1)} kg ({chartData.stats.changePercent?.toFixed(1)}%)
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
                {chartData && chartType === 'measurements' && chartData.data && (
                  <>
                    <div className="mb-4">
                      <Label className="text-sm font-medium">Selecione as medidas para visualizar:</Label>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {chartData.availableMeasurements?.map((measurement: string) => (
                          <Badge key={measurement} variant="outline" className="cursor-pointer">
                            {measurementTranslations[measurement] || measurement}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        {Object.entries(chartData.data).map(([key, data]: [string, any], index) => (
                          <Line 
                            key={key}
                            type="monotone" 
                            dataKey="value" 
                            data={data}
                            stroke={`hsl(${index * 60}, 70%, 50%)`}
                            name={measurementTranslations[key] || key}
                            strokeWidth={2}
                            dot={{ r: 4 }}
                          />
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                    {chartData.stats && (
                      <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                        {Object.entries(chartData.stats)
                          .filter(([key, stats]: [string, any]) => stats && typeof stats === 'object' && stats.change !== undefined)
                          .map(([key, stats]: [string, any]) => (
                            <div key={key} className="border rounded p-2">
                              <div className="font-semibold mb-1">{measurementTranslations[key] || key}</div>
                              {stats && stats.change !== undefined && (
                                <div className="text-xs text-gray-600">
                                  Variação: <span className={stats.change > 0 ? 'text-green-600' : 'text-red-600'}>{stats.change > 0 ? '+' : ''}{stats.change} cm</span>
                                </div>
                              )}
                            </div>
                          ))}
                      </div>
                    )}
                  </>
                )}
                {chartData && chartType === 'loads' && chartData.byExercise && (
                  <>
                    <div className="mb-4">
                      <Label className="text-sm font-medium">Exercícios disponíveis:</Label>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {chartData.availableExercises?.map((exercise: string) => (
                          <Badge key={exercise} variant="outline">{exercise}</Badge>
                        ))}
                      </div>
                    </div>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        {Object.entries(chartData.byExercise).slice(0, 5).map(([exercise, data]: [string, any], index) => (
                          <Bar 
                            key={exercise}
                            dataKey="volume" 
                            data={data}
                            fill={`hsl(${index * 60}, 70%, 50%)`}
                            name={exercise}
                          />
                        ))}
                      </BarChart>
                    </ResponsiveContainer>
                  </>
                )}
                {(!chartData || (chartType === 'weight' && (!chartData.data || chartData.data.length === 0))) && (
                  <div className="h-[300px] flex items-center justify-center text-gray-500">
                    Nenhum dado disponível para exibir
                  </div>
                )}
              </CardContent>
            </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Histórico de Registros</CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setHistoryFilters({
                    startDate: '',
                    endDate: '',
                    hasWeight: false,
                    hasMeasurements: false,
                    hasPhotos: false,
                  })}
                >
                  Limpar Filtros
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {/* Filtros */}
              <div className="mb-4 p-4 bg-gray-50 rounded-lg space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs">Data Inicial</Label>
                    <Input
                      type="date"
                      value={historyFilters.startDate}
                      onChange={(e) => setHistoryFilters({ ...historyFilters, startDate: e.target.value })}
                      className="h-8 text-sm"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Data Final</Label>
                    <Input
                      type="date"
                      value={historyFilters.endDate}
                      onChange={(e) => setHistoryFilters({ ...historyFilters, endDate: e.target.value })}
                      className="h-8 text-sm"
                    />
                  </div>
                </div>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={historyFilters.hasWeight}
                      onChange={(e) => setHistoryFilters({ ...historyFilters, hasWeight: e.target.checked })}
                      className="h-4 w-4"
                    />
                    Com peso
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={historyFilters.hasMeasurements}
                      onChange={(e) => setHistoryFilters({ ...historyFilters, hasMeasurements: e.target.checked })}
                      className="h-4 w-4"
                    />
                    Com medidas
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={historyFilters.hasPhotos}
                      onChange={(e) => setHistoryFilters({ ...historyFilters, hasPhotos: e.target.checked })}
                      className="h-4 w-4"
                    />
                    Com fotos
                  </label>
                </div>
              </div>

              {filteredEvolutions.length === 0 ? (
                <div className="text-center py-12">
                  <Weight className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">Nenhum registro de evolução ainda</p>
                  <Button className="mt-4" onClick={() => setShowForm(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Registrar Primeira Evolução
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredEvolutions.slice(0, 10).map((evolution, index) => (
                    <div key={evolution.id} className="border-b border-gray-200 pb-4 last:border-0">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-gray-900">
                          {new Date(evolution.recordedAt).toLocaleDateString('pt-BR')}
                        </span>
                        <div className="flex items-center gap-2">
                          {evolution.weight && (
                            <Badge variant="outline">
                              <Weight className="w-3 h-3 mr-1" />
                              {evolution.weight.toFixed(1)} kg
                            </Badge>
                          )}
                          {!isViewingAsPersonal && (
                            <div className="flex gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEdit(evolution)}
                                className="h-8 w-8 p-0"
                              >
                                <Edit className="w-4 h-4 text-blue-600" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setDeletingEvolutionId(evolution.id)}
                                className="h-8 w-8 p-0"
                              >
                                <Trash2 className="w-4 h-4 text-red-600" />
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                        {evolution.measurements && (
                          <div className="grid grid-cols-3 gap-2 text-sm text-gray-600 mb-2">
                            {Object.entries(evolution.measurements).map(([key, value]) => (
                              <div key={key}>
                                <span>{measurementTranslations[key] || key}:</span> {value} cm
                              </div>
                            ))}
                          </div>
                        )}
                      {evolution.photos && evolution.photos.length > 0 && (
                        <div className="mt-3">
                          <div className="grid grid-cols-3 gap-2 mb-2">
                            {evolution.photos.slice(0, 3).map((photo, photoIndex) => {
                              const allPhotosList = evolutions.flatMap((e) => 
                                (e.photos || []).map((p, idx) => ({ evolution: e, photo: p, idx }))
                              );
                              const globalIndex = allPhotosList.findIndex(
                                (item) => item.evolution.id === evolution.id && item.idx === photoIndex
                              );
                              
                              return (
                                <div 
                                  key={photoIndex} 
                                  className="relative group w-full h-32 rounded-lg overflow-hidden bg-gray-100 border-2 border-gray-200 cursor-pointer transition-all duration-200 hover:border-blue-400 hover:shadow-lg"
                                  onClick={() => {
                                    setAllPhotos(allPhotosList);
                                    setSelectedPhotoIndex(globalIndex >= 0 ? globalIndex : 0);
                                    setShowPhotoGallery(true);
                                    setPhotoZoom(100);
                                  }}
                                >
                                  <AuthenticatedImage
                                    src={photo}
                                    alt={`Foto ${photoIndex + 1}`}
                                    className="w-full h-full object-cover"
                                    loading="lazy"
                                  />
                                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 rounded-lg transition-all duration-200 flex items-center justify-center pointer-events-none z-10">
                                    <Camera className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                                  </div>
                                </div>
                              );
                            })}
                            {evolution.photos.length > 3 && (
                              <div 
                                className="w-full h-32 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg flex flex-col items-center justify-center text-xs text-gray-600 cursor-pointer hover:from-gray-200 hover:to-gray-300 transition-all duration-200 border-2 border-gray-300"
                                onClick={() => {
                                  const allPhotosList = evolutions.flatMap((e) => 
                                    (e.photos || []).map((p, idx) => ({ evolution: e, photo: p, idx }))
                                  );
                                  setAllPhotos(allPhotosList);
                                  const firstPhotoOfThisEvolution = allPhotosList.findIndex(
                                    (item) => item.evolution.id === evolution.id
                                  );
                                  setSelectedPhotoIndex(firstPhotoOfThisEvolution >= 0 ? firstPhotoOfThisEvolution : 0);
                                  setShowPhotoGallery(true);
                                  setPhotoZoom(100);
                                }}
                              >
                                <Camera className="w-6 h-6 mb-1" />
                                <span className="font-semibold">+{evolution.photos.length - 3}</span>
                                <span>mais fotos</span>
                              </div>
                            )}
                          </div>
                          {evolution.photos.length >= 2 && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="w-full text-xs"
                              onClick={() => {
                                const photos = evolution.photos || [];
                                if (photos.length >= 2) {
                                  openComparison(photos[0], photos[photos.length - 1]);
                                }
                              }}
                            >
                              <BarChart3 className="w-3 h-3 mr-1" />
                              Comparar Antes/Depois
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Dialog de Confirmação de Exclusão */}
      <Dialog open={deletingEvolutionId !== null} onOpenChange={(open) => !open && setDeletingEvolutionId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar Exclusão</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir este registro de evolução? Esta ação não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeletingEvolutionId(null)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Excluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog de Registro/Edição de Evolução - Apenas para aluno */}
      {!isViewingAsPersonal && (
        <Dialog open={showForm} onOpenChange={(open) => !open && handleCloseForm()}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{isEditMode ? 'Editar Evolução Física' : 'Registrar Evolução Física'}</DialogTitle>
            <DialogDescription>
              {isEditMode ? 'Edite seu registro de evolução física' : 'Registre seu peso, medidas corporais e fotos de evolução'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4 py-4">
              {/* Data do Registro */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="recordedAt">Data do Registro</Label>
                  <Input
                    id="recordedAt"
                    type="date"
                    value={formData.recordedAt}
                    onChange={(e) => setFormData({ ...formData, recordedAt: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="weight">Peso (kg)</Label>
                  <Input
                    id="weight"
                    type="number"
                    step="0.1"
                    min="0"
                    placeholder="Ex: 75.5"
                    value={formData.weight}
                    onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                  />
                </div>
              </div>

              {/* Medidas Corporais */}
              <div>
                <Label className="mb-2 block">Medidas Corporais (cm)</Label>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="arm" className="text-sm">Braço</Label>
                    <Input
                      id="arm"
                      type="number"
                      step="0.1"
                      min="0"
                      placeholder="Ex: 30"
                      value={formData.arm}
                      onChange={(e) => setFormData({ ...formData, arm: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="chest" className="text-sm">Peito</Label>
                    <Input
                      id="chest"
                      type="number"
                      step="0.1"
                      min="0"
                      placeholder="Ex: 100"
                      value={formData.chest}
                      onChange={(e) => setFormData({ ...formData, chest: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="waist" className="text-sm">Cintura</Label>
                    <Input
                      id="waist"
                      type="number"
                      step="0.1"
                      min="0"
                      placeholder="Ex: 80"
                      value={formData.waist}
                      onChange={(e) => setFormData({ ...formData, waist: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="hip" className="text-sm">Quadril</Label>
                    <Input
                      id="hip"
                      type="number"
                      step="0.1"
                      min="0"
                      placeholder="Ex: 95"
                      value={formData.hip}
                      onChange={(e) => setFormData({ ...formData, hip: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="thigh" className="text-sm">Coxa</Label>
                    <Input
                      id="thigh"
                      type="number"
                      step="0.1"
                      min="0"
                      placeholder="Ex: 60"
                      value={formData.thigh}
                      onChange={(e) => setFormData({ ...formData, thigh: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="calf" className="text-sm">Panturrilha</Label>
                    <Input
                      id="calf"
                      type="number"
                      step="0.1"
                      min="0"
                      placeholder="Ex: 35"
                      value={formData.calf}
                      onChange={(e) => setFormData({ ...formData, calf: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* Upload de Fotos */}
              <div>
                <Label className="mb-2 block">Fotos de Evolução</Label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                  <input
                    type="file"
                    id="photos"
                    accept="image/*"
                    multiple
                    onChange={handlePhotoSelect}
                    className="hidden"
                  />
                  <label
                    htmlFor="photos"
                    className="cursor-pointer flex flex-col items-center justify-center py-4"
                  >
                    <Camera className="w-12 h-12 text-gray-400 mb-2" />
                    <span className="text-sm text-gray-600">
                      Clique para selecionar fotos (máx. 5)
                    </span>
                    <span className="text-xs text-gray-500 mt-1">
                      JPG, PNG ou WEBP (máx. 10MB cada)
                    </span>
                  </label>
                  
                  {photoPreviews.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 mt-4">
                      {photoPreviews.map((preview, index) => (
                        <div key={index} className="relative group">
                          <img
                            src={preview}
                            alt={`Preview ${index + 1}`}
                            className="w-full h-24 object-cover rounded"
                          />
                          <button
                            type="button"
                            onClick={() => removePhoto(index)}
                            className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {uploadedPhotoUrls.length > 0 && (
                    <div className="mt-4">
                      <p className="text-sm text-gray-600 mb-2">Fotos enviadas:</p>
                      <div className="grid grid-cols-3 gap-2">
                        {uploadedPhotoUrls.map((url, index) => (
                          <img
                            key={index}
                            src={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}${url}`}
                            alt={`Foto ${index + 1}`}
                            className="w-full h-24 object-cover rounded"
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedPhotos.length > 0 && uploadedPhotoUrls.length === 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handlePhotoUpload}
                      disabled={uploadingPhotos}
                      className="mt-4"
                    >
                      {uploadingPhotos ? 'Enviando...' : 'Enviar Fotos'}
                    </Button>
                  )}
                </div>
              </div>

              {/* Privacidade das Fotos */}
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="photoPrivacy"
                  checked={formData.photoPrivacy}
                  onChange={(e) => setFormData({ ...formData, photoPrivacy: e.target.checked })}
                  className="h-4 w-4 rounded border-gray-300"
                />
                <Label htmlFor="photoPrivacy" className="text-sm font-normal">
                  Manter fotos privadas (apenas você pode ver)
                </Label>
              </div>

              <p className="text-sm text-gray-500">
                * Preencha pelo menos o peso, uma medida corporal ou adicione fotos
              </p>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={handleCloseForm}
                disabled={submitting}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Salvando...' : isEditMode ? 'Atualizar Evolução' : 'Salvar Evolução'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      )}

      {/* Dialog de Galeria de Fotos - Melhorado */}
      {showPhotoGallery && selectedPhotoIndex !== null && allPhotos.length > 0 && (
        <Dialog open={showPhotoGallery} onOpenChange={setShowPhotoGallery}>
          <DialogContent className="max-w-6xl max-h-[90vh] p-0">
            <DialogHeader className="sr-only">
              <DialogTitle>Galeria de Fotos de Evolução</DialogTitle>
            </DialogHeader>
            <div className="relative bg-black rounded-lg overflow-hidden">
              {/* Header */}
              <div className="absolute top-0 left-0 right-0 z-10 bg-gradient-to-b from-black/80 to-transparent p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-white font-semibold text-lg">
                      Foto {selectedPhotoIndex + 1} de {allPhotos.length}
                    </h3>
                    <p className="text-white/80 text-sm">
                      {new Date(allPhotos[selectedPhotoIndex]?.evolution.recordedAt).toLocaleDateString('pt-BR', {
                        day: '2-digit',
                        month: 'long',
                        year: 'numeric'
                      })}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-white hover:bg-white/20"
                      onClick={() => setPhotoZoom(Math.max(50, photoZoom - 25))}
                      disabled={photoZoom <= 50}
                    >
                      <ZoomOut className="w-5 h-5" />
                    </Button>
                    <span className="text-white text-sm min-w-[60px] text-center">{photoZoom}%</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-white hover:bg-white/20"
                      onClick={() => setPhotoZoom(Math.min(200, photoZoom + 25))}
                      disabled={photoZoom >= 200}
                    >
                      <ZoomIn className="w-5 h-5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-white hover:bg-white/20"
                      onClick={() => setShowPhotoGallery(false)}
                    >
                      <X className="w-5 h-5" />
                    </Button>
                  </div>
                </div>
              </div>

              {/* Imagem Principal */}
              <div className="flex items-center justify-center min-h-[500px] max-h-[80vh] p-4 pt-20 pb-20 overflow-auto bg-gray-900">
                {allPhotos[selectedPhotoIndex] && (
                  <div 
                    key={`photo-${selectedPhotoIndex}-${allPhotos[selectedPhotoIndex].photo}`}
                    className="relative max-w-full max-h-full transition-transform duration-300"
                    style={{ transform: `scale(${photoZoom / 100})` }}
                  >
                    <AuthenticatedImage
                      key={`img-${selectedPhotoIndex}-${allPhotos[selectedPhotoIndex].photo}`}
                      src={allPhotos[selectedPhotoIndex].photo}
                      alt={`Foto de ${new Date(allPhotos[selectedPhotoIndex].evolution.recordedAt).toLocaleDateString('pt-BR')}`}
                      className="max-w-full max-h-full object-contain rounded-lg shadow-2xl bg-transparent"
                      loading="eager"
                    />
                  </div>
                )}
              </div>

              {/* Navegação */}
              {allPhotos.length > 1 && (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute left-4 top-1/2 -translate-y-1/2 z-10 bg-white/10 hover:bg-white/20 text-white border border-white/20"
                    onClick={() => {
                      const newIndex = selectedPhotoIndex > 0 ? selectedPhotoIndex - 1 : allPhotos.length - 1;
                      setSelectedPhotoIndex(newIndex);
                      setPhotoZoom(100);
                    }}
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute right-4 top-1/2 -translate-y-1/2 z-10 bg-white/10 hover:bg-white/20 text-white border border-white/20"
                    onClick={() => {
                      const newIndex = selectedPhotoIndex < allPhotos.length - 1 ? selectedPhotoIndex + 1 : 0;
                      setSelectedPhotoIndex(newIndex);
                      setPhotoZoom(100);
                    }}
                  >
                    <ChevronRight className="w-6 h-6" />
                  </Button>
                </>
              )}

              {/* Thumbnails na parte inferior */}
              {allPhotos.length > 1 && (
                <div className="absolute bottom-0 left-0 right-0 z-10 bg-gradient-to-t from-black/90 to-transparent p-4">
                  <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-white/20 scrollbar-track-transparent">
                    {allPhotos.map((item, index) => (
                      <button
                        key={index}
                        onClick={() => {
                          setSelectedPhotoIndex(index);
                          setPhotoZoom(100);
                        }}
                        className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all duration-200 bg-gray-800 ${
                          index === selectedPhotoIndex
                            ? 'border-blue-400 shadow-lg shadow-blue-400/50 scale-110'
                            : 'border-white/30 hover:border-white/60 opacity-70 hover:opacity-100'
                        }`}
                      >
                        <AuthenticatedImage
                          src={item.photo}
                          alt={`Thumbnail ${index + 1}`}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Dialog de Comparação Antes/Depois */}
      {showComparison && comparisonPhoto1 && comparisonPhoto2 && (
        <Dialog open={showComparison} onOpenChange={setShowComparison}>
          <DialogContent className="max-w-5xl">
            <DialogHeader>
              <DialogTitle>Comparação Antes/Depois</DialogTitle>
              <DialogDescription>
                Arraste o slider para comparar as fotos
              </DialogDescription>
            </DialogHeader>
            <div className="relative w-full h-[600px] overflow-hidden rounded-lg border-2 border-gray-300">
              {/* Foto Antes (esquerda) */}
              <div 
                className="absolute inset-0 bg-cover bg-center"
                style={{
                  backgroundImage: `url(${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}${comparisonPhoto1})`,
                  clipPath: `inset(0 ${100 - comparisonSlider}% 0 0)`,
                }}
              />
              
              {/* Foto Depois (direita) */}
              <div 
                className="absolute inset-0 bg-cover bg-center"
                style={{
                  backgroundImage: `url(${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}${comparisonPhoto2})`,
                  clipPath: `inset(0 0 0 ${comparisonSlider}%)`,
                }}
              />
              
              {/* Slider */}
              <div 
                className="absolute top-0 bottom-0 w-1 bg-white shadow-lg cursor-ew-resize z-10"
                style={{ left: `${comparisonSlider}%` }}
              >
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full shadow-lg flex items-center justify-center">
                  <div className="w-4 h-4 border-2 border-gray-400 rounded-full"></div>
                </div>
              </div>
              
              {/* Labels */}
              <div className="absolute top-4 left-4 bg-black/50 text-white px-3 py-1 rounded text-sm">
                Antes
              </div>
              <div className="absolute top-4 right-4 bg-black/50 text-white px-3 py-1 rounded text-sm">
                Depois
              </div>
            </div>
            
            {/* Controle do Slider */}
            <div className="mt-4">
              <input
                type="range"
                min="0"
                max="100"
                value={comparisonSlider}
                onChange={(e) => setComparisonSlider(parseInt(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                style={{
                  background: `linear-gradient(to right, #8884d8 0%, #8884d8 ${comparisonSlider}%, #e5e7eb ${comparisonSlider}%, #e5e7eb 100%)`
                }}
              />
              <div className="flex justify-between text-xs text-gray-600 mt-1">
                <span>Antes</span>
                <span>{comparisonSlider}%</span>
                <span>Depois</span>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Dialog de Meta de Peso - Apenas para aluno */}
      {!isViewingAsPersonal && (
        <Dialog open={showGoalDialog} onOpenChange={setShowGoalDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Definir Meta de Peso</DialogTitle>
            <DialogDescription>
              Defina sua meta de peso para acompanhar seu progresso
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Label htmlFor="weightGoal">Meta de Peso (kg)</Label>
            <Input
              id="weightGoal"
              type="number"
              step="0.1"
              min="0"
              placeholder="Ex: 70.0"
              value={weightGoal || ''}
              onChange={(e) => setWeightGoal(e.target.value ? parseFloat(e.target.value) : null)}
            />
            {weightGoal && getLatestWeight() && (
              <div className="mt-4 p-3 bg-blue-50 rounded">
                <div className="text-sm text-gray-600">Progresso atual:</div>
                <div className="text-2xl font-bold text-blue-600">
                  {getLatestWeight()?.toFixed(1)} / {weightGoal} kg
                </div>
                <div className="text-sm text-gray-600 mt-1">
                  {getLatestWeight()! >= weightGoal 
                    ? 'Meta atingida! 🎉' 
                    : `Faltam ${(weightGoal - getLatestWeight()!).toFixed(1)} kg`}
                </div>
                <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all"
                    style={{
                      width: `${Math.min((getLatestWeight()! / weightGoal) * 100, 100)}%`
                    }}
                  />
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowGoalDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSetWeightGoal} disabled={!weightGoal}>
              Salvar Meta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      )}
    </div>
  );
}

