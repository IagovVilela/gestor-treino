'use client';

import { useEffect, useState } from 'react';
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
  TrendingUp,
  TrendingDown,
  Target,
  Calendar,
  AlertCircle,
  CheckCircle,
  BarChart3,
  UtensilsCrossed,
  Activity,
  Zap,
  Info
} from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

interface PlanDay {
  id: string;
  dayOfWeek: string;
  dailyCalories: number;
  dailyCarbs: number;
  dailyProteins: number;
  dailyFats: number;
}

interface Plan {
  id: string;
  dailyCalories: number;
  dailyCarbs: number;
  dailyProteins: number;
  dailyFats: number;
  startDate: string;
  endDate?: string;
  planDays: PlanDay[];
}

interface DailyData {
  date: string;
  caloriesConsumed: number;
  proteinsConsumed: number;
  carbsConsumed?: number;
  fatsConsumed?: number;
  adherencePercentage: number;
  alerts: string[];
}

interface AnalysisData {
  plan: Plan;
  period: {
    startDate: string;
    endDate: string;
    totalDays: number;
  };
  averages: {
    calories: number;
    proteins: number;
    adherence: number;
  };
  performance: {
    daysInTarget: number;
    daysOutOfTarget: number;
    adherenceRate: number;
  };
  dailyData: DailyData[];
}

const DAYS_OF_WEEK = [
  { value: 'MONDAY', label: 'Segunda' },
  { value: 'TUESDAY', label: 'Terça' },
  { value: 'WEDNESDAY', label: 'Quarta' },
  { value: 'THURSDAY', label: 'Quinta' },
  { value: 'FRIDAY', label: 'Sexta' },
  { value: 'SATURDAY', label: 'Sábado' },
  { value: 'SUNDAY', label: 'Domingo' },
];

export default function NutritionStudentAnalysisPage() {
  const router = useRouter();
  const params = useParams();
  const studentId = params.id as string;
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [analysis, setAnalysis] = useState<AnalysisData | null>(null);
  const [studentName, setStudentName] = useState<string>('');
  const [studentUserId, setStudentUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [foodConsumptions, setFoodConsumptions] = useState<Record<string, any>>({});
  const [loadingConsumptions, setLoadingConsumptions] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!isHydrated) return;

    if (!isAuthenticated || !user) {
      router.push('/login');
      return;
    }

    if (user.role !== 'PERSONAL' && user.role !== 'ADMIN') {
      router.push('/dashboard');
      return;
    }

    fetchAnalysis();
    fetchStudentName();
  }, [isAuthenticated, user, isHydrated, router, studentId]);

  useEffect(() => {
    if (analysis?.dailyData && analysis.dailyData.length > 0 && studentUserId) {
      // Buscar consumos para cada dia
      analysis.dailyData.forEach(day => {
        fetchDayConsumptions(day.date);
      });
    }
  }, [analysis, studentUserId]);

  const fetchStudentName = async () => {
    try {
      const response = await api.get(`/students/${studentId}/profile`);
      const data = response.data?.data || response.data;
      setStudentName(data.user?.name || 'Aluno');
      // O profile retorna o userId do aluno, que é o que precisamos para buscar consumos
      // Pode estar em data.userId ou data.user.id
      const userId = data.userId || data.user?.id || studentId;
      console.log('[NutritionAnalysis] Student profile carregado:', {
        studentName: data.user?.name,
        userId,
        studentId,
      });
      setStudentUserId(userId);
    } catch (err) {
      console.error('Erro ao buscar nome do aluno:', err);
    }
  };

  const fetchDayConsumptions = async (date: string) => {
    if (loadingConsumptions[date] || foodConsumptions[date]) return;
    
    // Aguardar até ter o studentUserId
    if (!studentUserId) {
      console.log('[NutritionAnalysis] Aguardando studentUserId...');
      return;
    }
    
    try {
      setLoadingConsumptions(prev => ({ ...prev, [date]: true }));
      
      // Formatar data corretamente (YYYY-MM-DD)
      const dateFormatted = date.includes('T') ? date.split('T')[0] : date;
      
      console.log(`[NutritionAnalysis] Buscando consumos para ${dateFormatted}, studentUserId: ${studentUserId}`);
      
      // Para PERSONAL, passar o userId do aluno como studentId
      const response = await api.get(`/food-consumption/daily?date=${dateFormatted}&studentId=${studentUserId}`);
      const data = response.data?.data || response.data;
      
      console.log(`[NutritionAnalysis] Consumos recebidos para ${dateFormatted}:`, {
        totalConsumptions: data?.consumptions?.length || 0,
        totals: data?.totals,
      });
      
      setFoodConsumptions(prev => ({
        ...prev,
        [date]: data,
      }));
    } catch (err: any) {
      console.error(`[NutritionAnalysis] Erro ao buscar consumos do dia ${date}:`, err);
      console.error(`[NutritionAnalysis] Detalhes do erro:`, {
        status: err.response?.status,
        message: err.response?.data?.message,
        data: err.response?.data,
        studentUserId,
        date,
        userRole: user?.role,
      });
      
      // Se for erro 403, pode ser problema de permissão ou aluno não vinculado
      if (err.response?.status === 403) {
        console.warn(`[NutritionAnalysis] Acesso negado para buscar consumos do dia ${date}. Aluno pode não estar vinculado ao personal trainer.`);
      }
      
      // Não mostrar erro, apenas não carregar os consumos
      setFoodConsumptions(prev => ({
        ...prev,
        [date]: { consumptions: [], totals: { calories: 0, carbs: 0, proteins: 0, fats: 0 } },
      }));
    } finally {
      setLoadingConsumptions(prev => ({ ...prev, [date]: false }));
    }
  };

  const fetchAnalysis = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get(`/nutrition-adherence/analysis/${studentId}`);
      const data = response.data?.data || response.data;
      
      // Verificar se há plano ativo
      if (data && !data.hasActivePlan) {
        setError('Nenhum plano nutricional ativo encontrado para este aluno.');
        setAnalysis(null);
      } else {
        setAnalysis(data);
      }
    } catch (err: any) {
      console.error('Erro ao buscar análise:', err);
      if (err.response?.status === 404) {
        setError('Nenhum plano nutricional ativo encontrado para este aluno.');
      } else if (err.response?.status === 403) {
        setError('Você não tem permissão para ver a análise deste aluno.');
      } else {
        setError(err.response?.data?.message || 'Erro ao carregar análise nutricional');
      }
    } finally {
      setLoading(false);
    }
  };

  const getDayLabel = (dayOfWeek: string) => {
    return DAYS_OF_WEEK.find(d => d.value === dayOfWeek)?.label || dayOfWeek;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR');
  };

  const getAdherenceColor = (adherence: number) => {
    if (adherence >= 80) return 'text-green-600 bg-green-50';
    if (adherence >= 60) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  const getAdherenceBadge = (adherence: number) => {
    if (adherence >= 80) return { label: 'Excelente', variant: 'default' as const };
    if (adherence >= 60) return { label: 'Bom', variant: 'secondary' as const };
    return { label: 'Precisa Melhorar', variant: 'destructive' as const };
  };

  // Calcular dados para gráficos
  const getChartData = () => {
    if (!analysis?.dailyData) return [];
    return analysis.dailyData.map(day => ({
      date: formatDate(day.date),
      dateShort: new Date(day.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
      calorias: day.caloriesConsumed,
      proteínas: day.proteinsConsumed,
      carboidratos: day.carbsConsumed || 0,
      gorduras: day.fatsConsumed || 0,
      aderência: day.adherencePercentage,
      metaCalorias: analysis.plan.dailyCalories,
      metaProteínas: analysis.plan.dailyProteins,
    }));
  };

  // Análise de padrões por dia da semana
  const getDayOfWeekAnalysis = () => {
    if (!analysis?.dailyData) return {};
    const byDay: Record<string, { total: number; count: number; adherence: number }> = {};
    
    analysis.dailyData.forEach(day => {
      const date = new Date(day.date);
      const dayName = date.toLocaleDateString('pt-BR', { weekday: 'long' });
      const dayKey = dayName.charAt(0).toUpperCase() + dayName.slice(1);
      
      if (!byDay[dayKey]) {
        byDay[dayKey] = { total: 0, count: 0, adherence: 0 };
      }
      byDay[dayKey].total += day.adherencePercentage;
      byDay[dayKey].count += 1;
    });

    Object.keys(byDay).forEach(day => {
      byDay[day].adherence = byDay[day].total / byDay[day].count;
    });

    return byDay;
  };

  // Calcular médias de macros
  const getMacroAverages = () => {
    if (!analysis?.dailyData || analysis.dailyData.length === 0) {
      return { carbs: 0, fats: 0 };
    }
    const totalCarbs = analysis.dailyData.reduce((acc, day) => acc + (day.carbsConsumed || 0), 0);
    const totalFats = analysis.dailyData.reduce((acc, day) => acc + (day.fatsConsumed || 0), 0);
    return {
      carbs: totalCarbs / analysis.dailyData.length,
      fats: totalFats / analysis.dailyData.length,
    };
  };

  // Gerar insights e recomendações
  const getInsights = () => {
    if (!analysis) return [];
    const insights: string[] = [];

    const avgAdherence = analysis.averages.adherence;
    const avgCalories = analysis.averages.calories;
    const targetCalories = analysis.plan.dailyCalories;
    const avgProteins = analysis.averages.proteins;
    const targetProteins = analysis.plan.dailyProteins;
    const macroAverages = getMacroAverages();

    // Análise de calorias
    const calorieDeficit = targetCalories - avgCalories;
    if (calorieDeficit > 500) {
      insights.push(`O aluno está consumindo ${calorieDeficit.toFixed(0)} kcal a menos que a meta diária. Considere aumentar o consumo calórico.`);
    } else if (calorieDeficit < -500) {
      insights.push(`O aluno está consumindo ${Math.abs(calorieDeficit).toFixed(0)} kcal a mais que a meta. Avalie se o objetivo é ganho ou perda de peso.`);
    }

    // Análise de proteínas
    const proteinDeficit = targetProteins - avgProteins;
    if (proteinDeficit > 30) {
      insights.push(`Déficit significativo de proteínas: ${proteinDeficit.toFixed(1)}g abaixo da meta. Fundamental para recuperação e ganho de massa.`);
    }

    // Análise de aderência
    if (avgAdherence < 50) {
      insights.push(`Aderência muito baixa (${avgAdherence.toFixed(1)}%). O aluno precisa de mais acompanhamento e motivação.`);
    } else if (avgAdherence < 70) {
      insights.push(`Aderência moderada (${avgAdherence.toFixed(1)}%). Há espaço para melhorias com pequenos ajustes.`);
    }

    // Análise de performance
    const adherenceRate = analysis.performance.adherenceRate;
    if (adherenceRate < 30) {
      insights.push(`Apenas ${adherenceRate.toFixed(0)}% dos dias estão dentro da meta. Revisão do plano pode ser necessária.`);
    }

    // Análise de carboidratos
    if (macroAverages.carbs > 0) {
      const targetCarbs = analysis.plan.dailyCarbs;
      const carbsDeficit = targetCarbs - macroAverages.carbs;
      if (carbsDeficit > 50) {
        insights.push(`Consumo de carboidratos abaixo da meta (${carbsDeficit.toFixed(0)}g). Pode afetar energia e performance.`);
      }
    }

    return insights;
  };

  // Calcular tendência
  const getTrend = () => {
    if (!analysis?.dailyData || analysis.dailyData.length < 7) return null;
    const recent = analysis.dailyData.slice(-7);
    const older = analysis.dailyData.slice(0, 7);
    
    const recentAvg = recent.reduce((acc, d) => acc + d.adherencePercentage, 0) / recent.length;
    const olderAvg = older.reduce((acc, d) => acc + d.adherencePercentage, 0) / older.length;
    
    return {
      value: recentAvg - olderAvg,
      isImproving: recentAvg > olderAvg,
    };
  };

  if (!isHydrated || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (!isAuthenticated || !user || (user.role !== 'PERSONAL' && user.role !== 'ADMIN')) {
    return null;
  }

  if (error && !analysis) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Button variant="outline" onClick={() => router.push('/dashboard/personal/students')} className="mb-6">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar
          </Button>
          <Card>
            <CardContent className="p-8 text-center">
              <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Erro ao carregar análise</h3>
              <p className="text-gray-600">{error}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!analysis) {
    return null;
  }

  const adherenceBadge = getAdherenceBadge(analysis.averages.adherence);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <HomeButton />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => router.push('/dashboard/personal/students')}
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Voltar
                </Button>
              </div>
              <h1 className="text-3xl font-bold text-gray-900">Análise Nutricional</h1>
              <p className="text-gray-600 mt-1">{studentName || 'Aluno'}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Período de Análise */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-gray-600" />
                <div>
                  <p className="text-sm text-gray-600">Período de Análise</p>
                  <p className="font-medium text-gray-900">
                    {formatDate(analysis.period.startDate)} - {formatDate(analysis.period.endDate)}
                  </p>
                </div>
              </div>
              <Badge variant="outline">
                {analysis.period.totalDays} dias
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Resumo Geral */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-gray-600">Aderência Média</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-3xl font-bold text-gray-900">
                    {analysis.averages.adherence.toFixed(1)}%
                  </p>
                  <Badge className={`mt-2 ${getAdherenceColor(analysis.averages.adherence)}`}>
                    {adherenceBadge.label}
                  </Badge>
                  {(() => {
                    const trend = getTrend();
                    if (trend) {
                      return (
                        <div className="flex items-center gap-1 mt-2 text-xs">
                          {trend.isImproving ? (
                            <TrendingUp className="w-3 h-3 text-green-600" />
                          ) : (
                            <TrendingDown className="w-3 h-3 text-red-600" />
                          )}
                          <span className={trend.isImproving ? 'text-green-600' : 'text-red-600'}>
                            {trend.isImproving ? '+' : ''}{trend.value.toFixed(1)}% vs semana anterior
                          </span>
                        </div>
                      );
                    }
                    return null;
                  })()}
                </div>
                {analysis.averages.adherence >= 80 ? (
                  <CheckCircle className="w-12 h-12 text-green-500" />
                ) : (
                  <AlertCircle className="w-12 h-12 text-yellow-500" />
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-gray-600">Calorias Médias</CardTitle>
            </CardHeader>
            <CardContent>
              <div>
                <p className="text-3xl font-bold text-gray-900">
                  {analysis.averages.calories.toFixed(0)}
                </p>
                <p className="text-sm text-gray-600 mt-1">kcal/dia</p>
                <div className="mt-2">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-500">Meta: {analysis.plan.dailyCalories} kcal</span>
                    <span className={analysis.averages.calories >= analysis.plan.dailyCalories * 0.9 ? 'text-green-600' : 'text-red-600'}>
                      {((analysis.averages.calories / analysis.plan.dailyCalories) * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full ${analysis.averages.calories >= analysis.plan.dailyCalories * 0.9 ? 'bg-green-600' : 'bg-red-600'}`}
                      style={{
                        width: `${Math.min((analysis.averages.calories / analysis.plan.dailyCalories) * 100, 100)}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-gray-600">Proteínas Médias</CardTitle>
            </CardHeader>
            <CardContent>
              <div>
                <p className="text-3xl font-bold text-gray-900">
                  {analysis.averages.proteins.toFixed(1)}
                </p>
                <p className="text-sm text-gray-600 mt-1">g/dia</p>
                <div className="mt-2">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-500">Meta: {analysis.plan.dailyProteins}g</span>
                    <span className={analysis.averages.proteins >= analysis.plan.dailyProteins * 0.8 ? 'text-green-600' : 'text-red-600'}>
                      {((analysis.averages.proteins / analysis.plan.dailyProteins) * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full ${analysis.averages.proteins >= analysis.plan.dailyProteins * 0.8 ? 'bg-green-600' : 'bg-red-600'}`}
                      style={{
                        width: `${Math.min((analysis.averages.proteins / analysis.plan.dailyProteins) * 100, 100)}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-gray-600">Macros Médias</CardTitle>
            </CardHeader>
            <CardContent>
              {(() => {
                const macroAvgs = getMacroAverages();
                return (
                  <div className="space-y-2">
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-600">Carboidratos:</span>
                        <span className="font-medium">{macroAvgs.carbs.toFixed(1)}g</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-1.5">
                        <div
                          className="bg-orange-500 h-1.5 rounded-full"
                          style={{
                            width: `${Math.min((macroAvgs.carbs / analysis.plan.dailyCarbs) * 100, 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-600">Gorduras:</span>
                        <span className="font-medium">{macroAvgs.fats.toFixed(1)}g</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-1.5">
                        <div
                          className="bg-green-500 h-1.5 rounded-full"
                          style={{
                            width: `${Math.min((macroAvgs.fats / analysis.plan.dailyFats) * 100, 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })()}
            </CardContent>
          </Card>
        </div>

        {/* Gráficos de Evolução */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5" />
                Evolução de Calorias e Aderência
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={getChartData()}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="dateShort" />
                  <YAxis yAxisId="left" />
                  <YAxis yAxisId="right" orientation="right" />
                  <Tooltip />
                  <Legend />
                  <Line 
                    yAxisId="left"
                    type="monotone" 
                    dataKey="calorias" 
                    stroke="#8884d8" 
                    name="Calorias (kcal)"
                    strokeWidth={2}
                  />
                  <Line 
                    yAxisId="left"
                    type="monotone" 
                    dataKey="metaCalorias" 
                    stroke="#82ca9d" 
                    name="Meta Calorias"
                    strokeDasharray="5 5"
                    strokeWidth={2}
                  />
                  <Line 
                    yAxisId="right"
                    type="monotone" 
                    dataKey="aderência" 
                    stroke="#ffc658" 
                    name="Aderência (%)"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                Comparação de Macros
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={getChartData().slice(-7)}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="dateShort" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="proteínas" fill="#8884d8" name="Proteínas (g)" />
                  <Bar dataKey="carboidratos" fill="#82ca9d" name="Carboidratos (g)" />
                  <Bar dataKey="gorduras" fill="#ffc658" name="Gorduras (g)" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Insights e Recomendações */}
        {getInsights().length > 0 && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Info className="w-5 h-5" />
                Insights e Recomendações
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {getInsights().map((insight, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <Zap className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-gray-700">{insight}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Análise por Dia da Semana */}
        {Object.keys(getDayOfWeekAnalysis()).length > 0 && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Aderência por Dia da Semana
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={Object.entries(getDayOfWeekAnalysis()).map(([day, data]) => ({
                  dia: day,
                  aderência: data.adherence.toFixed(1),
                }))}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="dia" />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Bar dataKey="aderência" fill="#8884d8" name="Aderência (%)">
                    {Object.entries(getDayOfWeekAnalysis()).map(([day, data], index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={data.adherence >= 80 ? '#10b981' : data.adherence >= 60 ? '#f59e0b' : '#ef4444'} 
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {/* Performance */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-600">Dias dentro da meta (≥80%)</span>
                  <Badge variant="default" className="bg-green-600">
                    {analysis.performance.daysInTarget}
                  </Badge>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-green-600 h-2 rounded-full"
                    style={{
                      width: `${(analysis.performance.daysInTarget / analysis.period.totalDays) * 100}%`,
                    }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-600">Dias fora da meta</span>
                  <Badge variant="destructive">
                    {analysis.performance.daysOutOfTarget}
                  </Badge>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-red-600 h-2 rounded-full"
                    style={{
                      width: `${(analysis.performance.daysOutOfTarget / analysis.period.totalDays) * 100}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Plano Ativo */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="w-5 h-5" />
              Plano Ativo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">Período do Plano</span>
                <Badge variant="outline">
                  {formatDate(analysis.plan.startDate)} - {analysis.plan.endDate ? formatDate(analysis.plan.endDate) : 'Sem término'}
                </Badge>
              </div>
            </div>

            {analysis.plan.planDays && analysis.plan.planDays.length > 0 ? (
              <div className="space-y-3">
                <h4 className="font-medium text-gray-900 mb-3">Metas por Dia da Semana</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {analysis.plan.planDays.map((day) => (
                    <div key={day.id} className="p-4 border border-gray-200 rounded-lg">
                      <h5 className="font-medium text-gray-900 mb-2">{getDayLabel(day.dayOfWeek)}</h5>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Calorias:</span>
                          <span className="font-medium">{day.dailyCalories} kcal</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Carboidratos:</span>
                          <span className="font-medium">{day.dailyCarbs}g</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Proteínas:</span>
                          <span className="font-medium">{day.dailyProteins}g</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Gorduras:</span>
                          <span className="font-medium">{day.dailyFats}g</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600">
                  Metas gerais: {analysis.plan.dailyCalories} kcal, 
                  {analysis.plan.dailyCarbs}g carboidratos, 
                  {analysis.plan.dailyProteins}g proteínas, 
                  {analysis.plan.dailyFats}g gorduras
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Dados Diários */}
        {analysis.dailyData && analysis.dailyData.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                Histórico Diário
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 max-h-[600px] overflow-y-auto">
                {analysis.dailyData.map((day, index) => {
                  const dayConsumptions = foodConsumptions[day.date];
                  const isLoading = loadingConsumptions[day.date];
                  
                  // Agrupar consumos por refeição
                  const groupedByMeal: Record<string, any[]> = {};
                  const freeConsumptions: any[] = [];
                  
                  if (dayConsumptions?.consumptions) {
                    dayConsumptions.consumptions.forEach((consumption: any) => {
                      if (consumption.meal) {
                        const mealName = consumption.meal.name || 'Refeição';
                        if (!groupedByMeal[mealName]) {
                          groupedByMeal[mealName] = [];
                        }
                        groupedByMeal[mealName].push(consumption);
                      } else {
                        freeConsumptions.push(consumption);
                      }
                    });
                  }

                  return (
                    <div key={index} className="p-4 border border-gray-200 rounded-lg bg-gray-50">
                      <div className="flex items-center justify-between mb-3">
                        <span className="font-medium text-gray-900 text-lg">{formatDate(day.date)}</span>
                        <Badge className={getAdherenceColor(day.adherencePercentage)}>
                          {day.adherencePercentage.toFixed(1)}% de aderência
                        </Badge>
                      </div>
                      
                      {/* Resumo de Macros */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm mb-4 p-3 bg-white rounded-lg">
                        <div>
                          <span className="text-gray-600">Calorias: </span>
                          <span className="font-medium">{day.caloriesConsumed.toFixed(0)} kcal</span>
                          <div className="text-xs text-gray-500">
                            Meta: {analysis.plan.dailyCalories} kcal
                            <span className={`ml-2 ${day.caloriesConsumed >= analysis.plan.dailyCalories * 0.9 ? 'text-green-600' : 'text-red-600'}`}>
                              ({((day.caloriesConsumed / analysis.plan.dailyCalories) * 100).toFixed(0)}%)
                            </span>
                          </div>
                        </div>
                        <div>
                          <span className="text-gray-600">Proteínas: </span>
                          <span className="font-medium">{day.proteinsConsumed.toFixed(1)}g</span>
                          <div className="text-xs text-gray-500">
                            Meta: {analysis.plan.dailyProteins}g
                            <span className={`ml-2 ${day.proteinsConsumed >= analysis.plan.dailyProteins * 0.8 ? 'text-green-600' : 'text-red-600'}`}>
                              ({((day.proteinsConsumed / analysis.plan.dailyProteins) * 100).toFixed(0)}%)
                            </span>
                          </div>
                        </div>
                        {day.carbsConsumed !== undefined && (
                          <div>
                            <span className="text-gray-600">Carboidratos: </span>
                            <span className="font-medium">{day.carbsConsumed.toFixed(1)}g</span>
                            <div className="text-xs text-gray-500">
                              Meta: {analysis.plan.dailyCarbs}g
                              <span className={`ml-2 ${day.carbsConsumed >= analysis.plan.dailyCarbs * 0.8 ? 'text-green-600' : 'text-red-600'}`}>
                                ({((day.carbsConsumed / analysis.plan.dailyCarbs) * 100).toFixed(0)}%)
                              </span>
                            </div>
                          </div>
                        )}
                        {day.fatsConsumed !== undefined && (
                          <div>
                            <span className="text-gray-600">Gorduras: </span>
                            <span className="font-medium">{day.fatsConsumed.toFixed(1)}g</span>
                            <div className="text-xs text-gray-500">
                              Meta: {analysis.plan.dailyFats}g
                              <span className={`ml-2 ${day.fatsConsumed >= analysis.plan.dailyFats * 0.8 ? 'text-green-600' : 'text-red-600'}`}>
                                ({((day.fatsConsumed / analysis.plan.dailyFats) * 100).toFixed(0)}%)
                              </span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Alimentos Consumidos */}
                      {isLoading ? (
                        <div className="text-center py-4 text-gray-500 text-sm">
                          Carregando alimentos consumidos...
                        </div>
                      ) : dayConsumptions?.consumptions && dayConsumptions.consumptions.length > 0 ? (
                        <div className="space-y-3">
                          {/* Consumos agrupados por refeição */}
                          {Object.entries(groupedByMeal).map(([mealName, consumptions]) => (
                            <div key={mealName} className="bg-white p-3 rounded-lg border border-gray-200">
                              <h4 className="font-medium text-gray-900 mb-2 flex items-center gap-2">
                                <UtensilsCrossed className="w-4 h-4" />
                                {mealName}
                              </h4>
                              <div className="space-y-2">
                                {consumptions.map((consumption: any) => {
                                  const ratio = consumption.quantityInGrams / 100;
                                  const calories = consumption.food.caloriesPer100g * ratio;
                                  const proteins = consumption.food.proteinsPer100g * ratio;
                                  const carbs = consumption.food.carbsPer100g * ratio;
                                  const fats = consumption.food.fatsPer100g * ratio;
                                  
                                  return (
                                    <div key={consumption.id} className="flex items-start justify-between p-2 bg-gray-50 rounded">
                                      <div className="flex-1">
                                        <div className="font-medium text-gray-900">{consumption.food.name}</div>
                                        <div className="text-xs text-gray-600 mt-1">
                                          {consumption.quantityInGrams}g • {calories.toFixed(0)} kcal
                                        </div>
                                        <div className="flex gap-3 text-xs text-gray-500 mt-1">
                                          <span>P: {proteins.toFixed(1)}g</span>
                                          <span>C: {carbs.toFixed(1)}g</span>
                                          <span>G: {fats.toFixed(1)}g</span>
                                        </div>
                                      </div>
                                      {consumption.isExtra && (
                                        <Badge variant="outline" className="ml-2">Extra</Badge>
                                      )}
                                      {consumption.isFreeMeal && (
                                        <Badge variant="outline" className="ml-2">Refeição Livre</Badge>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ))}

                          {/* Consumos livres (sem refeição) */}
                          {freeConsumptions.length > 0 && (
                            <div className="bg-white p-3 rounded-lg border border-gray-200">
                              <h4 className="font-medium text-gray-900 mb-2">Alimentos Livres</h4>
                              <div className="space-y-2">
                                {freeConsumptions.map((consumption: any) => {
                                  const ratio = consumption.quantityInGrams / 100;
                                  const calories = consumption.food.caloriesPer100g * ratio;
                                  const proteins = consumption.food.proteinsPer100g * ratio;
                                  const carbs = consumption.food.carbsPer100g * ratio;
                                  const fats = consumption.food.fatsPer100g * ratio;
                                  
                                  return (
                                    <div key={consumption.id} className="flex items-start justify-between p-2 bg-gray-50 rounded">
                                      <div className="flex-1">
                                        <div className="font-medium text-gray-900">{consumption.food.name}</div>
                                        <div className="text-xs text-gray-600 mt-1">
                                          {consumption.quantityInGrams}g • {calories.toFixed(0)} kcal
                                        </div>
                                        <div className="flex gap-3 text-xs text-gray-500 mt-1">
                                          <span>P: {proteins.toFixed(1)}g</span>
                                          <span>C: {carbs.toFixed(1)}g</span>
                                          <span>G: {fats.toFixed(1)}g</span>
                                        </div>
                                      </div>
                                      {consumption.isExtra && (
                                        <Badge variant="outline" className="ml-2">Extra</Badge>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-center py-4 text-gray-500 text-sm bg-white rounded-lg">
                          Nenhum alimento registrado neste dia
                        </div>
                      )}

                      {/* Alertas */}
                      {day.alerts && day.alerts.length > 0 && (
                        <div className="mt-3 space-y-1">
                          {day.alerts.map((alert, alertIndex) => (
                            <div key={alertIndex} className="text-xs text-yellow-700 bg-yellow-50 p-2 rounded border border-yellow-200">
                              <AlertCircle className="w-3 h-3 inline mr-1" />
                              {alert}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

