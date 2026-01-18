'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  UtensilsCrossed, 
  Calendar, 
  TrendingUp, 
  Target, 
  AlertCircle,
  Plus,
  Eye,
  Calculator,
  RefreshCw,
  Clock,
  Utensils,
  Edit,
  Trash2
} from 'lucide-react';
import { HomeButton } from '@/components/navigation/HomeButton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

interface NutritionPlan {
  id: string;
  name: string;
  studentId: string;
  isActive: boolean;
  startDate: string;
  endDate?: string;
}

interface DailyAdherence {
  date: string;
  adherence: number;
  calories: {
    consumed: number;
    target: number;
  };
  macros: {
    protein: { consumed: number; target: number };
    carbs: { consumed: number; target: number };
    fats: { consumed: number; target: number };
  };
}

interface FoodConsumption {
  id: string;
  foodId: string;
  quantityInGrams: number;
  consumedAt: string;
  isExtra: boolean;
  isFreeMeal: boolean;
  mealId?: string;
  food: {
    id: string;
    name: string;
    caloriesPer100g: number;
    carbsPer100g: number;
    proteinsPer100g: number;
    fatsPer100g: number;
  };
  meal?: {
    id: string;
    name: string;
    mealOrder: number;
  };
}

interface DailyConsumption {
  consumptions: FoodConsumption[];
  totals: {
    calories: number;
    carbs: number;
    proteins: number;
    fats: number;
  };
}

export default function NutritionDashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [activePlan, setActivePlan] = useState<NutritionPlan | null>(null);
  const [todayAdherence, setTodayAdherence] = useState<DailyAdherence | null>(null);
  const [dailyConsumption, setDailyConsumption] = useState<DailyConsumption | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingConsumption, setEditingConsumption] = useState<FoodConsumption | null>(null);
  const [editQuantity, setEditQuantity] = useState<number>(0);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [weeklyConsumption, setWeeklyConsumption] = useState<WeeklyConsumption[]>([]);
  const [loadingWeekly, setLoadingWeekly] = useState(false);
  const [activeTab, setActiveTab] = useState<'today' | 'week'>('today');

  // Monitorar mudanças no estado para debug
  useEffect(() => {
    console.log('[Nutrition Dashboard] Estado todayAdherence mudou:', todayAdherence);
    if (todayAdherence) {
      console.log('[Nutrition Dashboard] Calorias consumidas:', todayAdherence.calories?.consumed);
      console.log('[Nutrition Dashboard] Proteínas consumidas:', todayAdherence.macros?.protein?.consumed);
    }
  }, [todayAdherence]);

  useEffect(() => {
    if (!isHydrated) return;

    if (!isAuthenticated || !user) {
      router.push('/login');
      return;
    }

    if (user.role !== 'ALUNO') {
      router.push('/dashboard');
      return;
    }

    // Verificar se há parâmetro de atualização na URL (vindo da página de simulação)
    const urlParams = new URLSearchParams(window.location.search);
    const shouldUpdate = urlParams.get('updated') === 'true';
    
    if (shouldUpdate) {
      // Remover o parâmetro da URL imediatamente
      window.history.replaceState({}, '', '/nutrition');
      // Aguardar mais tempo antes de buscar para garantir que o backend processou tudo
      console.log('[Nutrition Dashboard] Atualização solicitada via URL, aguardando processamento do backend...');
      // Primeiro, buscar após 1.5s
      setTimeout(() => {
        console.log('[Nutrition Dashboard] Buscando dados atualizados (primeira tentativa)...');
        fetchData();
      }, 1500);
      // E também buscar novamente após 2.5s para garantir (caso o backend precise de mais tempo)
      setTimeout(() => {
        console.log('[Nutrition Dashboard] Buscando dados atualizados (segunda tentativa para garantir)...');
        fetchData(false);
      }, 2500);
    } else {
      fetchData();
    }
  }, [isAuthenticated, user, isHydrated, router]);

  // Recarregar dados quando a página receber foco ou quando houver atualização de dados nutricionais
  useEffect(() => {
    if (!isAuthenticated || !user || user.role !== 'ALUNO') {
      return;
    }

    const handleFocus = () => {
      console.log('[Nutrition Dashboard] Página recebeu foco, atualizando dados');
      // Aguardar um pouco para garantir que qualquer processamento do backend foi concluído
      setTimeout(() => {
        fetchData(false);
      }, 500);
    };

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        console.log('[Nutrition Dashboard] Página ficou visível, atualizando dados');
        fetchData();
      }
    };

    const handleNutritionUpdate = (event: Event) => {
      console.log('[Nutrition Dashboard] Evento nutrition-data-updated recebido', event);
      // Aguardar mais tempo para garantir que o backend processou tudo (incluindo atualização de aderência)
      setTimeout(() => {
        console.log('[Nutrition Dashboard] Executando fetchData após evento');
        fetchData(false).then(() => {
          console.log('[Nutrition Dashboard] fetchData concluído após evento');
          // Se a aba semanal estiver ativa, atualizar também
          if (activeTab === 'week') {
            console.log('[Nutrition Dashboard] Atualizando histórico semanal após evento');
            fetchWeeklyData();
          }
        }).catch((err) => {
          console.error('[Nutrition Dashboard] Erro ao executar fetchData após evento:', err);
        });
      }, 1000); // Aumentado para 1s para dar mais tempo ao backend
    };

    // Handler para comunicação entre abas via localStorage
        const handleStorageChange = (e: StorageEvent) => {
          if (e.key === 'nutrition-data-updated') {
            console.log('[Nutrition Dashboard] Notificação recebida via localStorage (outra aba)');
            setTimeout(() => {
              console.log('[Nutrition Dashboard] Executando fetchData após notificação localStorage');
              fetchData(false);
              // Se a aba semanal estiver ativa, atualizar também
              if (activeTab === 'week') {
                console.log('[Nutrition Dashboard] Atualizando histórico semanal após notificação localStorage');
                fetchWeeklyData();
              }
            }, 1000); // Aumentado para 1s
          }
        };

    // Handler para verificar mudanças no localStorage (mesma aba)
    let lastUpdateTime = localStorage.getItem('nutrition-data-updated');
    const checkLocalStorage = () => {
      const currentUpdateTime = localStorage.getItem('nutrition-data-updated');
      if (currentUpdateTime && currentUpdateTime !== lastUpdateTime) {
        console.log('[Nutrition Dashboard] Mudança detectada no localStorage (mesma aba)');
        lastUpdateTime = currentUpdateTime;
        setTimeout(() => {
          console.log('[Nutrition Dashboard] Executando fetchData após mudança localStorage');
          fetchData(false).then(() => {
            // Se a aba semanal estiver ativa, atualizar também
            if (activeTab === 'week') {
              console.log('[Nutrition Dashboard] Atualizando histórico semanal após mudança localStorage');
              fetchWeeklyData();
            }
          });
        }, 1000); // Aumentado para 1s
      }
    };

    // Verificar localStorage a cada 1 segundo (polling leve)
    const storageInterval = setInterval(checkLocalStorage, 1000);

    // Adicionar listeners
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('nutrition-data-updated', handleNutritionUpdate);
    window.addEventListener('storage', handleStorageChange);

    console.log('[Nutrition Dashboard] Listeners de atualização configurados');

    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('nutrition-data-updated', handleNutritionUpdate);
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(storageInterval);
      console.log('[Nutrition Dashboard] Listeners de atualização removidos');
    };
  }, [isAuthenticated, user]);

  const fetchData = async (showLoading = true) => {
    console.log('[Nutrition Dashboard] fetchData chamado, showLoading:', showLoading);
    try {
      if (showLoading) {
        setLoading(true);
      }
      setError(null);

      // Usar userId diretamente (o endpoint espera userId, não Student.id)
      const userId = user?.id;
      
      if (!userId) {
        console.warn('[Nutrition Dashboard] userId não disponível');
        return;
      }
      
      console.log('[Nutrition Dashboard] Buscando dados para userId:', userId);

      try {
        const planResponse = await api.get(`/nutrition-plans/active/${userId}`);
        const planData = planResponse.data?.data || planResponse.data;
        console.log('[Nutrition Dashboard] Plano ativo recebido:', planData);
        setActivePlan(planData);

        // Buscar aderência de hoje (sempre buscar, mesmo sem plano)
        const today = new Date().toISOString().split('T')[0];
        try {
          const adherenceResponse = await api.get(
            `/nutrition-adherence/daily/${userId}?date=${today}`
          );
          const adherenceData = adherenceResponse.data?.data || adherenceResponse.data;
          console.log('[Nutrition Dashboard] Aderência recebida:', adherenceData);
          console.log('[Nutrition Dashboard] Aderência - Calorias consumidas:', adherenceData?.calories?.consumed);
          console.log('[Nutrition Dashboard] Aderência - Proteínas consumidas:', adherenceData?.macros?.protein?.consumed);
          setTodayAdherence(adherenceData);
          console.log('[Nutrition Dashboard] Estado todayAdherence atualizado');
        } catch (err: any) {
          // Se não houver aderência ainda, não é erro crítico
          if (err.response?.status !== 404) {
            console.error('Erro ao buscar aderência:', err);
          } else {
            // Mesmo com 404, tentar buscar apenas as metas do plano
            if (planData) {
              console.log('[Nutrition Dashboard] Nenhuma aderência encontrada, usando valores padrão');
              // Criar estrutura de aderência com zeros mas com metas do plano
              const dayOfWeek = new Date().getDay();
              const dayMap: Record<number, string> = {
                0: 'SUNDAY', 1: 'MONDAY', 2: 'TUESDAY', 3: 'WEDNESDAY',
                4: 'THURSDAY', 5: 'FRIDAY', 6: 'SATURDAY',
              };
              const currentDay = dayMap[dayOfWeek];
              const planDay = planData.planDays?.find((d: any) => d.dayOfWeek === currentDay) || planData.planDays?.[0];
              
              if (planDay) {
                setTodayAdherence({
                  date: today,
                  adherence: 0,
                  calories: {
                    consumed: 0,
                    target: planDay.dailyCalories || 0,
                  },
                  macros: {
                    protein: {
                      consumed: 0,
                      target: planDay.dailyProteins || 0,
                    },
                    carbs: {
                      consumed: 0,
                      target: planDay.dailyCarbs || 0,
                    },
                    fats: {
                      consumed: 0,
                      target: planDay.dailyFats || 0,
                    },
                  },
                });
              }
            }
          }
        }

        // Buscar consumo do dia para mostrar as refeições
        try {
          const consumptionResponse = await api.get(`/food-consumption/daily?date=${today}`);
          const consumptionData = consumptionResponse.data?.data || consumptionResponse.data;
          console.log('[Nutrition Dashboard] Consumo do dia recebido:', consumptionData);
          console.log('[Nutrition Dashboard] Número de consumos:', consumptionData?.consumptions?.length || 0);
          console.log('[Nutrition Dashboard] Totais:', consumptionData?.totals);
          if (consumptionData?.consumptions && consumptionData.consumptions.length > 0) {
            console.log('[Nutrition Dashboard] Todos os consumos recebidos:');
            consumptionData.consumptions.forEach((c: any, idx: number) => {
              console.log(`[Nutrition Dashboard] Consumo ${idx + 1}: ${c.food?.name || 'N/A'} (${c.quantityInGrams}g), data: ${c.consumedAt}`);
            });
          } else {
            console.log('[Nutrition Dashboard] Nenhum consumo encontrado para hoje');
          }
          setDailyConsumption(consumptionData);
        } catch (consumptionError: any) {
          // Se não houver consumo ainda, não é erro crítico
          if (consumptionError?.response?.status !== 404) {
            console.error('Erro ao buscar consumo:', consumptionError);
          } else {
            setDailyConsumption({
              consumptions: [],
              totals: { calories: 0, carbs: 0, proteins: 0, fats: 0 },
            });
          }
        }
      } catch (err: any) {
        // 404 significa que não há plano ativo - isso é normal, não é erro
        if (err.response?.status === 404) {
          setActivePlan(null);
          setTodayAdherence(null);
        } else {
          console.error('Erro ao buscar dados nutricionais:', err);
          setError(err.response?.data?.message || 'Erro ao carregar dados nutricionais');
        }
      }
    } catch (err: any) {
      console.error('Erro ao buscar dados nutricionais:', err);
      if (err.response?.status !== 404) {
        setError(err.response?.data?.message || 'Erro ao carregar dados nutricionais');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchWeeklyData = async () => {
    try {
      setLoadingWeekly(true);
      const today = new Date();
      // Calcular domingo da semana atual (UTC)
      const dayOfWeek = today.getUTCDay(); // 0 = domingo, 1 = segunda, etc.
      const startOfWeek = new Date(Date.UTC(
        today.getUTCFullYear(),
        today.getUTCMonth(),
        today.getUTCDate() - dayOfWeek,
        0, 0, 0, 0
      ));

      console.log('[Nutrition Dashboard] Buscando histórico semanal a partir de:', startOfWeek.toISOString());
      try {
        const response = await api.get(`/food-consumption/weekly?startDate=${startOfWeek.toISOString()}`);
        const data = response.data?.data || response.data;
        console.log('[Nutrition Dashboard] Dados semanais recebidos:', data);
        console.log('[Nutrition Dashboard] Número de dias no histórico:', Array.isArray(data) ? data.length : 0);
        if (Array.isArray(data) && data.length > 0) {
          data.forEach((day: any, idx: number) => {
            console.log(`[Nutrition Dashboard] Dia ${idx + 1}: ${day.date}, ${day.consumptions?.length || 0} consumos, ${Math.round(day.totals?.calories || 0)} kcal`);
            if (day.consumptions && day.consumptions.length > 0) {
              day.consumptions.forEach((c: any, cIdx: number) => {
                console.log(`[Nutrition Dashboard]   - Consumo ${cIdx + 1}: ${c.food?.name || 'N/A'} (${c.quantityInGrams}g)`);
              });
            }
          });
        }
        setWeeklyConsumption(Array.isArray(data) ? data : []);
      } catch (apiErr: any) {
        console.error('[Nutrition Dashboard] Erro na chamada da API semanal:', apiErr);
        if (apiErr.response) {
          console.error('[Nutrition Dashboard] Status:', apiErr.response.status);
          console.error('[Nutrition Dashboard] Data:', apiErr.response.data);
        } else if (apiErr.code === 'ERR_NETWORK') {
          console.error('[Nutrition Dashboard] Erro de rede - verifique se o servidor está rodando');
        }
        throw apiErr; // Re-throw para ser capturado pelo catch externo
      }
    } catch (err: any) {
      console.error('[Nutrition Dashboard] Erro ao buscar consumo semanal:', err);
      setWeeklyConsumption([]);
    } finally {
      setLoadingWeekly(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'week' && isAuthenticated && user) {
      fetchWeeklyData();
    }
  }, [activeTab, isAuthenticated, user]);

  const handleEdit = (consumption: FoodConsumption) => {
    setEditingConsumption(consumption);
    setEditQuantity(consumption.quantityInGrams);
    setIsEditDialogOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!editingConsumption || editQuantity <= 0) return;

    try {
      setLoading(true);
      await api.put(`/food-consumption/${editingConsumption.id}`, {
        quantityInGrams: editQuantity,
      });

      // Atualizar dados
      await fetchData();
      
      // Disparar evento de atualização
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('nutrition-data-updated'));
        localStorage.setItem('nutrition-data-updated', Date.now().toString());
      }, 500);

      setIsEditDialogOpen(false);
      setEditingConsumption(null);
    } catch (err: any) {
      console.error('Erro ao editar consumo:', err);
      setError(err.response?.data?.message || 'Erro ao editar consumo');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (consumptionId: string) => {
    if (!confirm('Tem certeza que deseja excluir este consumo?')) {
      return;
    }

    try {
      setIsDeleting(consumptionId);
      await api.delete(`/food-consumption/${consumptionId}`);

      // Atualizar dados
      await fetchData();
      
      // Disparar evento de atualização
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('nutrition-data-updated'));
        localStorage.setItem('nutrition-data-updated', Date.now().toString());
      }, 500);
    } catch (err: any) {
      console.error('Erro ao excluir consumo:', err);
      setError(err.response?.data?.message || 'Erro ao excluir consumo');
    } finally {
      setIsDeleting(null);
    }
  };

  if (!isHydrated || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <p className="text-gray-600">Carregando...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user || user.role !== 'ALUNO') {
    return null;
  }

  // Usar valores calculados em tempo real se disponíveis, senão usar aderência
  const consumedCalories = dailyConsumption?.totals?.calories ?? todayAdherence?.calories?.consumed ?? 0;
  const consumedProteins = dailyConsumption?.totals?.proteins ?? todayAdherence?.macros?.protein?.consumed ?? 0;
  const consumedCarbs = dailyConsumption?.totals?.carbs ?? todayAdherence?.macros?.carbs?.consumed ?? 0;
  const consumedFats = dailyConsumption?.totals?.fats ?? todayAdherence?.macros?.fats?.consumed ?? 0;
  
  const targetCalories = todayAdherence?.calories?.target ?? 0;
  const targetProteins = todayAdherence?.macros?.protein?.target ?? 0;
  const targetCarbs = todayAdherence?.macros?.carbs?.target ?? 0;
  const targetFats = todayAdherence?.macros?.fats?.target ?? 0;

  // Calcular aderência baseada nos valores reais
  const caloriesAdherence = targetCalories > 0 ? Math.min((consumedCalories / targetCalories) * 100, 100) : 0;
  const proteinsAdherence = targetProteins > 0 ? Math.min((consumedProteins / targetProteins) * 100, 100) : 0;
  const carbsAdherence = targetCarbs > 0 ? Math.min((consumedCarbs / targetCarbs) * 100, 100) : 0;
  const fatsAdherence = targetFats > 0 ? Math.min((consumedFats / targetFats) * 100, 100) : 0;
  
  const adherencePercentage = (caloriesAdherence + proteinsAdherence + carbsAdherence + fatsAdherence) / 4;
  const caloriesProgress = targetCalories > 0
    ? (consumedCalories / targetCalories) * 100 
    : 0;

  // Log para debug de renderização
  console.log('[Nutrition Dashboard] Renderizando com:', {
    adherencePercentage,
    caloriesProgress,
    caloriesConsumed: consumedCalories,
    caloriesTarget: targetCalories,
    proteinsConsumed: consumedProteins,
    proteinsTarget: targetProteins,
    carbsConsumed: consumedCarbs,
    carbsTarget: targetCarbs,
    dailyConsumptionTotals: dailyConsumption?.totals,
    todayAdherence: todayAdherence,
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <HomeButton />
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Nutrição</h1>
                <p className="text-gray-600 mt-1">Acompanhe seu progresso nutricional</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => fetchData()}
                disabled={loading}
                title="Atualizar dados"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Atualizar
              </Button>
              <Button
                variant="outline"
                onClick={() => router.push('/nutrition/simulate')}
              >
                <Calculator className="w-4 h-4 mr-2" />
                Simular
              </Button>
              <Button
                variant="outline"
                onClick={() => router.push('/nutrition/log')}
              >
                <Plus className="w-4 h-4 mr-2" />
                Registrar Consumo
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <p className="text-red-900">{error}</p>
            </div>
          </div>
        )}

        {!activePlan ? (
          <Card className="mb-6">
            <CardContent className="p-8 text-center">
              <UtensilsCrossed className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Nenhum plano nutricional ativo
              </h3>
              <p className="text-gray-600 mb-4">
                Entre em contato com seu personal trainer para receber um plano nutricional.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Plano Ativo */}
            <Card className="mb-6">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Target className="w-5 h-5" />
                      Plano Ativo
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {activePlan.name || 'Plano Nutricional'}
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => router.push('/nutrition/my-plan')}
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    Ver Detalhes
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4 text-sm text-gray-600">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    <span>
                      Início: {new Date(activePlan.startDate).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                  {activePlan.endDate && (
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      <span>
                        Término: {new Date(activePlan.endDate).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                  )}
                  <Badge variant={activePlan.isActive ? 'default' : 'secondary'}>
                    {activePlan.isActive ? 'Ativo' : 'Inativo'}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            {/* Aderência de Hoje */}
            {(todayAdherence || activePlan) && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-gray-600">
                      Aderência Geral
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-gray-900">
                      {adherencePercentage.toFixed(0)}%
                    </div>
                    <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${
                          adherencePercentage >= 80
                            ? 'bg-green-600'
                            : adherencePercentage >= 60
                            ? 'bg-yellow-600'
                            : 'bg-red-600'
                        }`}
                        style={{ width: `${Math.min(adherencePercentage, 100)}%` }}
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-gray-600">
                      Calorias
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-gray-900">
                      {Math.round(consumedCalories)}
                    </div>
                    <div className="text-sm text-gray-500 mt-1">
                      / {Math.round(targetCalories)} kcal
                    </div>
                    <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${
                          caloriesProgress >= 90 && caloriesProgress <= 110
                            ? 'bg-green-600'
                            : caloriesProgress >= 70 && caloriesProgress <= 130
                            ? 'bg-yellow-600'
                            : 'bg-red-600'
                        }`}
                        style={{ width: `${Math.min(caloriesProgress, 100)}%` }}
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-gray-600">
                      Proteínas
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-gray-900">
                      {Math.round(consumedProteins)}g
                    </div>
                    <div className="text-sm text-gray-500 mt-1">
                      / {Math.round(targetProteins)}g
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-gray-600">
                      Carboidratos
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-gray-900">
                      {Math.round(consumedCarbs)}g
                    </div>
                    <div className="text-sm text-gray-500 mt-1">
                      / {Math.round(targetCarbs)}g
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Tabs para Hoje/Semana */}
            <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'today' | 'week')} className="mb-6">
              <TabsList className="grid w-full max-w-md grid-cols-2">
                <TabsTrigger value="today">Hoje</TabsTrigger>
                <TabsTrigger value="week">Histórico Semanal</TabsTrigger>
              </TabsList>

              <TabsContent value="today" className="mt-6">
                {/* Refeições Consumidas Hoje */}
                {dailyConsumption && dailyConsumption.consumptions && dailyConsumption.consumptions.length > 0 ? (
                  <Card className="mb-6">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Utensils className="w-5 h-5" />
                        Refeições Consumidas Hoje
                      </CardTitle>
                      <CardDescription>
                        Alimentos e refeições que você consumiu hoje
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                  <div className="space-y-4">
                    {(() => {
                      // Agrupar consumos por refeição
                      const groupedByMeal: Record<string, FoodConsumption[]> = {};
                      const extras: FoodConsumption[] = [];
                      const freeMeals: FoodConsumption[] = [];

                      dailyConsumption.consumptions.forEach((consumption) => {
                        if (consumption.isFreeMeal) {
                          freeMeals.push(consumption);
                        } else if (consumption.isExtra) {
                          extras.push(consumption);
                        } else if (consumption.mealId && consumption.meal) {
                          const mealKey = consumption.mealId;
                          if (!groupedByMeal[mealKey]) {
                            groupedByMeal[mealKey] = [];
                          }
                          groupedByMeal[mealKey].push(consumption);
                        } else {
                          extras.push(consumption);
                        }
                      });

                      return (
                        <>
                          {/* Refeições do Plano */}
                          {Object.entries(groupedByMeal).map(([mealId, consumptions]) => {
                            const meal = consumptions[0].meal;
                            const mealTotals = consumptions.reduce(
                              (acc, c) => {
                                const ratio = c.quantityInGrams / 100;
                                return {
                                  calories: acc.calories + c.food.caloriesPer100g * ratio,
                                  carbs: acc.carbs + c.food.carbsPer100g * ratio,
                                  proteins: acc.proteins + c.food.proteinsPer100g * ratio,
                                  fats: acc.fats + c.food.fatsPer100g * ratio,
                                };
                              },
                              { calories: 0, carbs: 0, proteins: 0, fats: 0 }
                            );

                            return (
                              <div key={mealId} className="border border-gray-200 rounded-lg p-4">
                                <div className="flex items-center justify-between mb-3">
                                  <div className="flex items-center gap-2">
                                    <Clock className="w-4 h-4 text-gray-500" />
                                    <h3 className="font-semibold text-gray-900">
                                      {meal?.name || `Refeição ${meal?.mealOrder || ''}`}
                                    </h3>
                                  </div>
                                  <Badge variant="default">Plano</Badge>
                                </div>
                                <div className="space-y-2 mb-3">
                                  {consumptions.map((consumption) => {
                                    const ratio = consumption.quantityInGrams / 100;
                                    const calories = consumption.food.caloriesPer100g * ratio;
                                    const carbs = consumption.food.carbsPer100g * ratio;
                                    const proteins = consumption.food.proteinsPer100g * ratio;
                                    const fats = consumption.food.fatsPer100g * ratio;

                                    return (
                                      <div
                                        key={consumption.id}
                                        className="flex items-center justify-between p-2 bg-gray-50 rounded group"
                                      >
                                        <div className="flex-1">
                                          <p className="font-medium text-gray-900">
                                            {consumption.food.name}
                                          </p>
                                          <p className="text-sm text-gray-600">
                                            {consumption.quantityInGrams}g
                                          </p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                          <div className="text-right text-sm">
                                            <p className="font-medium text-gray-900">
                                              {Math.round(calories)} kcal
                                            </p>
                                            <p className="text-gray-600">
                                              P: {Math.round(proteins)}g | C: {Math.round(carbs)}g | G: {Math.round(fats)}g
                                            </p>
                                          </div>
                                          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <Button
                                              variant="ghost"
                                              size="sm"
                                              onClick={() => handleEdit(consumption)}
                                              className="h-8 w-8 p-0"
                                            >
                                              <Edit className="w-4 h-4" />
                                            </Button>
                                            <Button
                                              variant="ghost"
                                              size="sm"
                                              onClick={() => handleDelete(consumption.id)}
                                              disabled={isDeleting === consumption.id}
                                              className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                                            >
                                              <Trash2 className="w-4 h-4" />
                                            </Button>
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                                <div className="pt-2 border-t border-gray-200">
                                  <div className="flex items-center justify-between text-sm">
                                    <span className="font-medium text-gray-700">Total da Refeição:</span>
                                    <span className="font-semibold text-gray-900">
                                      {Math.round(mealTotals.calories)} kcal | P: {Math.round(mealTotals.proteins)}g | C: {Math.round(mealTotals.carbs)}g | G: {Math.round(mealTotals.fats)}g
                                    </span>
                                  </div>
                                </div>
                              </div>
                            );
                          })}

                          {/* Refeições Livres */}
                          {freeMeals.length > 0 && (
                            <div className="border border-yellow-200 rounded-lg p-4 bg-yellow-50">
                              <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-2">
                                  <Utensils className="w-4 h-4 text-yellow-600" />
                                  <h3 className="font-semibold text-gray-900">Refeições Livres</h3>
                                </div>
                                <Badge variant="outline" className="border-yellow-300 text-yellow-700">
                                  Livre
                                </Badge>
                              </div>
                              <div className="space-y-2">
                                {freeMeals.map((consumption) => {
                                  const ratio = consumption.quantityInGrams / 100;
                                  const calories = consumption.food.caloriesPer100g * ratio;
                                  const carbs = consumption.food.carbsPer100g * ratio;
                                  const proteins = consumption.food.proteinsPer100g * ratio;
                                  const fats = consumption.food.fatsPer100g * ratio;

                                  return (
                                    <div
                                      key={consumption.id}
                                      className="flex items-center justify-between p-2 bg-white rounded group"
                                    >
                                      <div className="flex-1">
                                        <p className="font-medium text-gray-900">
                                          {consumption.food.name}
                                        </p>
                                        <p className="text-sm text-gray-600">
                                          {consumption.quantityInGrams}g
                                        </p>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <div className="text-right text-sm">
                                          <p className="font-medium text-gray-900">
                                            {Math.round(calories)} kcal
                                          </p>
                                          <p className="text-gray-600">
                                            P: {Math.round(proteins)}g | C: {Math.round(carbs)}g | G: {Math.round(fats)}g
                                          </p>
                                        </div>
                                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => handleEdit(consumption)}
                                            className="h-8 w-8 p-0"
                                          >
                                            <Edit className="w-4 h-4" />
                                          </Button>
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => handleDelete(consumption.id)}
                                            disabled={isDeleting === consumption.id}
                                            className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                                          >
                                            <Trash2 className="w-4 h-4" />
                                          </Button>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Extras */}
                          {extras.length > 0 && (
                            <div className="border border-blue-200 rounded-lg p-4 bg-blue-50">
                              <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-2">
                                  <Plus className="w-4 h-4 text-blue-600" />
                                  <h3 className="font-semibold text-gray-900">Alimentos Extras</h3>
                                </div>
                                <Badge variant="outline" className="border-blue-300 text-blue-700">
                                  Extra
                                </Badge>
                              </div>
                              <div className="space-y-2">
                                {extras.map((consumption) => {
                                  const ratio = consumption.quantityInGrams / 100;
                                  const calories = consumption.food.caloriesPer100g * ratio;
                                  const carbs = consumption.food.carbsPer100g * ratio;
                                  const proteins = consumption.food.proteinsPer100g * ratio;
                                  const fats = consumption.food.fatsPer100g * ratio;

                                  return (
                                    <div
                                      key={consumption.id}
                                      className="flex items-center justify-between p-2 bg-white rounded group"
                                    >
                                      <div className="flex-1">
                                        <p className="font-medium text-gray-900">
                                          {consumption.food.name}
                                        </p>
                                        <p className="text-sm text-gray-600">
                                          {consumption.quantityInGrams}g
                                        </p>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <div className="text-right text-sm">
                                          <p className="font-medium text-gray-900">
                                            {Math.round(calories)} kcal
                                          </p>
                                          <p className="text-gray-600">
                                            P: {Math.round(proteins)}g | C: {Math.round(carbs)}g | G: {Math.round(fats)}g
                                          </p>
                                        </div>
                                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => handleEdit(consumption)}
                                            className="h-8 w-8 p-0"
                                          >
                                            <Edit className="w-4 h-4" />
                                          </Button>
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => handleDelete(consumption.id)}
                                            disabled={isDeleting === consumption.id}
                                            className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                                          >
                                            <Trash2 className="w-4 h-4" />
                                          </Button>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </CardContent>
              </Card>
                ) : (
                  <Card className="mb-6">
                    <CardContent className="py-12">
                      <div className="text-center text-gray-500">
                        <Utensils className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                        <p>Nenhum consumo registrado hoje</p>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              <TabsContent value="week" className="mt-6 space-y-6">
                {loadingWeekly ? (
                  <Card>
                    <CardContent className="py-12">
                      <div className="text-center text-gray-500">Carregando histórico semanal...</div>
                    </CardContent>
                  </Card>
                ) : weeklyConsumption.length === 0 ? (
                  <Card>
                    <CardContent className="py-12">
                      <div className="text-center text-gray-500">
                        <Calendar className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                        <p>Nenhum consumo registrado nesta semana</p>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <>
                    {/* Gráficos de Consumo Semanal */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Gráfico de Calorias */}
                      <Card>
                        <CardHeader>
                          <CardTitle>Calorias Consumidas (Semana)</CardTitle>
                          <CardDescription>Evolução diária de calorias</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <ResponsiveContainer width="100%" height={300}>
                            <LineChart data={weeklyConsumption.map(day => ({
                              date: new Date(day.date).toLocaleDateString('pt-BR', { weekday: 'short' }),
                              calorias: Math.round(day.totals.calories),
                              meta: activePlan ? (() => {
                                const dayOfWeek = new Date(day.date).getDay();
                                const dayMap: Record<number, string> = {
                                  0: 'SUNDAY', 1: 'MONDAY', 2: 'TUESDAY', 3: 'WEDNESDAY',
                                  4: 'THURSDAY', 5: 'FRIDAY', 6: 'SATURDAY',
                                };
                                const planDay = activePlan.planDays?.find((d: any) => d.dayOfWeek === dayMap[dayOfWeek]);
                                return planDay?.dailyCalories || activePlan.dailyCalories || 2000;
                              })() : 2000,
                            }))}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis dataKey="date" />
                              <YAxis />
                              <Tooltip />
                              <Legend />
                              <Line type="monotone" dataKey="calorias" stroke="#3b82f6" strokeWidth={2} name="Consumido" />
                              <Line type="monotone" dataKey="meta" stroke="#ef4444" strokeDasharray="5 5" name="Meta" />
                            </LineChart>
                          </ResponsiveContainer>
                        </CardContent>
                      </Card>

                      {/* Gráfico de Macros */}
                      <Card>
                        <CardHeader>
                          <CardTitle>Macronutrientes (Semana)</CardTitle>
                          <CardDescription>Distribuição de proteínas, carboidratos e gorduras</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={weeklyConsumption.map(day => ({
                              date: new Date(day.date).toLocaleDateString('pt-BR', { weekday: 'short' }),
                              Proteínas: Math.round(day.totals.proteins),
                              Carboidratos: Math.round(day.totals.carbs),
                              Gorduras: Math.round(day.totals.fats),
                            }))}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis dataKey="date" />
                              <YAxis />
                              <Tooltip />
                              <Legend />
                              <Bar dataKey="Proteínas" fill="#3b82f6" />
                              <Bar dataKey="Carboidratos" fill="#f59e0b" />
                              <Bar dataKey="Gorduras" fill="#10b981" />
                            </BarChart>
                          </ResponsiveContainer>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Tabela Detalhada da Semana */}
                    <Card>
                      <CardHeader>
                        <CardTitle>Detalhamento Diário</CardTitle>
                        <CardDescription>Consumo detalhado de cada dia da semana</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {weeklyConsumption.map((day) => {
                            const dayDate = new Date(day.date);
                            const dayName = dayDate.toLocaleDateString('pt-BR', { weekday: 'long' });
                            const formattedDate = dayDate.toLocaleDateString('pt-BR');
                            const isToday = dayDate.toISOString().split('T')[0] === new Date().toISOString().split('T')[0];

                            return (
                              <div
                                key={day.date}
                                className={`border rounded-lg p-4 ${isToday ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}
                              >
                                <div className="flex items-center justify-between mb-3">
                                  <div>
                                    <h3 className="font-semibold text-gray-900 capitalize">
                                      {dayName} {isToday && <Badge className="ml-2">Hoje</Badge>}
                                    </h3>
                                    <p className="text-sm text-gray-600">{formattedDate}</p>
                                  </div>
                                  <div className="text-right">
                                    <div className="text-2xl font-bold text-gray-900">
                                      {Math.round(day.totals.calories)} kcal
                                    </div>
                                    <div className="text-sm text-gray-600">
                                      P: {Math.round(day.totals.proteins)}g | C: {Math.round(day.totals.carbs)}g | G: {Math.round(day.totals.fats)}g
                                    </div>
                                  </div>
                                </div>
                                
                                {day.consumptions.length > 0 ? (
                                  <div className="mt-3 space-y-2">
                                    <div className="text-sm font-medium text-gray-700 mb-2">
                                      Alimentos ({day.consumptions.length}):
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                      {day.consumptions.map((consumption) => {
                                        const ratio = consumption.quantityInGrams / 100;
                                        const calories = consumption.food.caloriesPer100g * ratio;
                                        return (
                                          <div
                                            key={consumption.id}
                                            className="flex items-center justify-between p-2 bg-white rounded border border-gray-100"
                                          >
                                            <div className="flex-1">
                                              <p className="text-sm font-medium text-gray-900">
                                                {consumption.food.name}
                                              </p>
                                              <p className="text-xs text-gray-600">
                                                {consumption.quantityInGrams}g
                                              </p>
                                            </div>
                                            <div className="text-right text-xs">
                                              <p className="font-medium text-gray-900">
                                                {Math.round(calories)} kcal
                                              </p>
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                ) : (
                                  <p className="text-sm text-gray-500 italic mt-2">Nenhum consumo registrado neste dia</p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Resumo Semanal */}
                    <Card>
                      <CardHeader>
                        <CardTitle>Resumo Semanal</CardTitle>
                        <CardDescription>Totais e médias da semana</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div className="text-center p-4 bg-blue-50 rounded-lg">
                            <div className="text-2xl font-bold text-blue-900">
                              {Math.round(weeklyConsumption.reduce((acc, day) => acc + day.totals.calories, 0))}
                            </div>
                            <div className="text-sm text-blue-700">Total Calorias</div>
                          </div>
                          <div className="text-center p-4 bg-blue-50 rounded-lg">
                            <div className="text-2xl font-bold text-blue-900">
                              {Math.round(weeklyConsumption.reduce((acc, day) => acc + day.totals.proteins, 0))}g
                            </div>
                            <div className="text-sm text-blue-700">Total Proteínas</div>
                          </div>
                          <div className="text-center p-4 bg-orange-50 rounded-lg">
                            <div className="text-2xl font-bold text-orange-900">
                              {Math.round(weeklyConsumption.reduce((acc, day) => acc + day.totals.carbs, 0))}g
                            </div>
                            <div className="text-sm text-orange-700">Total Carboidratos</div>
                          </div>
                          <div className="text-center p-4 bg-green-50 rounded-lg">
                            <div className="text-2xl font-bold text-green-900">
                              {Math.round(weeklyConsumption.reduce((acc, day) => acc + day.totals.fats, 0))}g
                            </div>
                            <div className="text-sm text-green-700">Total Gorduras</div>
                          </div>
                        </div>
                        <div className="mt-4 pt-4 border-t border-gray-200">
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="text-center">
                              <div className="text-lg font-semibold text-gray-900">
                                {weeklyConsumption.length > 0 ? Math.round(weeklyConsumption.reduce((acc, day) => acc + day.totals.calories, 0) / weeklyConsumption.length) : 0}
                              </div>
                              <div className="text-xs text-gray-600">Média Calorias/dia</div>
                            </div>
                            <div className="text-center">
                              <div className="text-lg font-semibold text-gray-900">
                                {weeklyConsumption.length > 0 ? Math.round(weeklyConsumption.reduce((acc, day) => acc + day.totals.proteins, 0) / weeklyConsumption.length) : 0}g
                              </div>
                              <div className="text-xs text-gray-600">Média Proteínas/dia</div>
                            </div>
                            <div className="text-center">
                              <div className="text-lg font-semibold text-gray-900">
                                {weeklyConsumption.length > 0 ? Math.round(weeklyConsumption.reduce((acc, day) => acc + day.totals.carbs, 0) / weeklyConsumption.length) : 0}g
                              </div>
                              <div className="text-xs text-gray-600">Média Carboidratos/dia</div>
                            </div>
                            <div className="text-center">
                              <div className="text-lg font-semibold text-gray-900">
                                {weeklyConsumption.length > 0 ? Math.round(weeklyConsumption.reduce((acc, day) => acc + day.totals.fats, 0) / weeklyConsumption.length) : 0}g
                              </div>
                              <div className="text-xs text-gray-600">Média Gorduras/dia</div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </>
                )}
              </TabsContent>
            </Tabs>

            {/* Ações Rápidas */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card 
                className="cursor-pointer hover:border-gray-300 transition-colors"
                onClick={() => router.push('/nutrition/my-plan')}
              >
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Eye className="w-5 h-5" />
                    Ver Meu Plano
                  </CardTitle>
                  <CardDescription>
                    Visualize seu plano nutricional completo
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card 
                className="cursor-pointer hover:border-gray-300 transition-colors"
                onClick={() => router.push('/nutrition/simulate')}
              >
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calculator className="w-5 h-5" />
                    Simular Alimentos
                  </CardTitle>
                  <CardDescription>
                    Teste alimentos antes de consumir
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card 
                className="cursor-pointer hover:border-gray-300 transition-colors"
                onClick={() => router.push('/nutrition/log')}
              >
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Plus className="w-5 h-5" />
                    Registrar Consumo
                  </CardTitle>
                  <CardDescription>
                    Marque o que você consumiu hoje
                  </CardDescription>
                </CardHeader>
              </Card>
            </div>
          </>
        )}
      </div>

      {/* Modal de Edição */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Consumo</DialogTitle>
            <DialogDescription>
              Altere a quantidade do alimento consumido
            </DialogDescription>
          </DialogHeader>
          {editingConsumption && (
            <div className="space-y-4">
              <div>
                <Label>Alimento</Label>
                <p className="text-sm font-medium text-gray-900 mt-1">
                  {editingConsumption.food.name}
                </p>
              </div>
              <div>
                <Label htmlFor="quantity">Quantidade (gramas)</Label>
                <Input
                  id="quantity"
                  type="number"
                  min="1"
                  value={editQuantity}
                  onChange={(e) => setEditQuantity(Number(e.target.value))}
                  className="mt-1"
                />
                {editingConsumption.food && editQuantity > 0 && (
                  <div className="mt-2 p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm font-medium text-gray-700 mb-1">Valores nutricionais:</p>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-gray-600">Calorias: </span>
                        <span className="font-medium">
                          {Math.round((editingConsumption.food.caloriesPer100g * editQuantity) / 100)} kcal
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-600">Proteínas: </span>
                        <span className="font-medium">
                          {Math.round((editingConsumption.food.proteinsPer100g * editQuantity) / 100)}g
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-600">Carboidratos: </span>
                        <span className="font-medium">
                          {Math.round((editingConsumption.food.carbsPer100g * editQuantity) / 100)}g
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-600">Gorduras: </span>
                        <span className="font-medium">
                          {Math.round((editingConsumption.food.fatsPer100g * editQuantity) / 100)}g
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setIsEditDialogOpen(false)}
                >
                  Cancelar
                </Button>
                <Button
                  onClick={handleSaveEdit}
                  disabled={editQuantity <= 0 || loading}
                >
                  Salvar
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}




