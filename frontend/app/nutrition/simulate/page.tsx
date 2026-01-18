'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Calculator, 
  Search, 
  Plus, 
  X, 
  TrendingUp, 
  TrendingDown,
  Target,
  CheckCircle,
  AlertCircle
} from 'lucide-react';

interface Food {
  id: string;
  name: string;
  caloriesPer100g: number;
  carbsPer100g: number;
  proteinsPer100g: number;
  fatsPer100g: number;
  fibersPer100g?: number;
  unit: string;
}

interface CalculatedMacros {
  calories: number;
  carbs: number;
  proteins: number;
  fats: number;
  fibers?: number;
}

interface DailyTargets {
  calories: number;
  carbs: number;
  proteins: number;
  fats: number;
}

interface SimulatedFood {
  food: Food;
  quantity: number;
  macros: CalculatedMacros;
}

export default function NutritionSimulatePage() {
  const router = useRouter();
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [foods, setFoods] = useState<Food[]>([]);
  const [selectedFood, setSelectedFood] = useState<Food | null>(null);
  const [quantity, setQuantity] = useState<number>(100);
  const [calculatedMacros, setCalculatedMacros] = useState<CalculatedMacros | null>(null);
  const [dailyTargets, setDailyTargets] = useState<DailyTargets | null>(null);
  const [todayConsumed, setTodayConsumed] = useState<DailyTargets | null>(null);
  const [simulatedFoods, setSimulatedFoods] = useState<SimulatedFood[]>([]);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

    fetchDailyTargets();
    fetchTodayConsumed();
  }, [isAuthenticated, user, isHydrated, router]);

  useEffect(() => {
    if (selectedFood && quantity > 0) {
      // Se o alimento já tem valores nutricionais, calcular localmente primeiro
      if (selectedFood.caloriesPer100g > 0) {
        const ratio = quantity / 100;
        setCalculatedMacros({
          calories: Math.round(selectedFood.caloriesPer100g * ratio * 10) / 10,
          carbs: Math.round(selectedFood.carbsPer100g * ratio * 10) / 10,
          proteins: Math.round(selectedFood.proteinsPer100g * ratio * 10) / 10,
          fats: Math.round(selectedFood.fatsPer100g * ratio * 10) / 10,
        });
      } else {
        // Se não tem valores, buscar no backend
        calculateMacros();
      }
    } else {
      setCalculatedMacros(null);
    }
  }, [selectedFood, quantity]);

  const fetchDailyTargets = async () => {
    try {
      // Usar userId diretamente (o endpoint espera userId, não Student.id)
      const userId = user?.id;

      const planResponse = await api.get(`/nutrition-plans/active/${userId}`);
      const planData = planResponse.data?.data || planResponse.data;

      if (planData) {
        const today = new Date();
        const dayOfWeek = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'][today.getDay()];
        
        const dayPlan = planData.planDays?.find((d: any) => d.dayOfWeek === dayOfWeek);
        
        if (dayPlan) {
          setDailyTargets({
            calories: dayPlan.dailyCalories || planData.dailyCalories || 2000,
            carbs: dayPlan.dailyCarbs || planData.dailyCarbs || 200,
            proteins: dayPlan.dailyProteins || planData.dailyProteins || 150,
            fats: dayPlan.dailyFats || planData.dailyFats || 65,
          });
        } else {
          setDailyTargets({
            calories: planData.dailyCalories || 2000,
            carbs: planData.dailyCarbs || 200,
            proteins: planData.dailyProteins || 150,
            fats: planData.dailyFats || 65,
          });
        }
      } else {
        // Se não houver plano, usar valores padrão
        setDailyTargets({
          calories: 2000,
          carbs: 200,
          proteins: 150,
          fats: 65,
        });
      }
    } catch (err: any) {
      // 404 significa que não há plano ativo - usar valores padrão
      if (err.response?.status === 404) {
        setDailyTargets({
          calories: 2000,
          carbs: 200,
          proteins: 150,
          fats: 65,
        });
      } else {
        console.error('Erro ao buscar metas diárias:', err);
      }
    }
  };

  const fetchTodayConsumed = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const response = await api.get(`/food-consumption/daily?date=${today}`);
      const data = response.data?.data || response.data;

      if (data) {
        setTodayConsumed({
          calories: data.totalCalories || 0,
          carbs: data.totalCarbs || 0,
          proteins: data.totalProteins || 0,
          fats: data.totalFats || 0,
        });
      } else {
        setTodayConsumed({ calories: 0, carbs: 0, proteins: 0, fats: 0 });
      }
    } catch (err) {
      console.error('Erro ao buscar consumo de hoje:', err);
      setTodayConsumed({ calories: 0, carbs: 0, proteins: 0, fats: 0 });
    }
  };

  const searchFoods = useCallback(async (query: string) => {
    if (!query || query.length < 2) {
      setFoods([]);
      return;
    }

    setSearching(true);
    try {
      const response = await api.get(`/foods/search?q=${encodeURIComponent(query)}`);
      const data = response.data?.data || response.data;
      
      // Log para debug
      console.log('Resposta da busca:', data);
      
      // Verificar se há alimentos na resposta
      const foodsList = data?.foods || data || [];
      console.log('Alimentos encontrados:', foodsList.length);
      
      setFoods(Array.isArray(foodsList) ? foodsList : []);
    } catch (err: any) {
      console.error('Erro ao buscar alimentos:', err);
      console.error('Detalhes do erro:', err.response?.data);
      setFoods([]);
      setError(err.response?.data?.message || 'Erro ao buscar alimentos');
    } finally {
      setSearching(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery) {
        searchFoods(searchQuery);
      } else {
        setFoods([]);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchQuery, searchFoods]);

  const calculateMacros = async () => {
    if (!selectedFood || quantity <= 0) return;

    try {
      const response = await api.post('/foods/calculate', {
        foodId: selectedFood.id,
        quantityInGrams: quantity,
      });

      const data = response.data?.data || response.data;
      setCalculatedMacros(data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao calcular macros');
    }
  };

  const addToSimulation = () => {
    if (!selectedFood || !calculatedMacros || quantity <= 0) return;

    setSimulatedFoods((prev) => [
      ...prev,
      {
        food: selectedFood,
        quantity,
        macros: calculatedMacros,
      },
    ]);

    setSelectedFood(null);
    setQuantity(100);
    setCalculatedMacros(null);
    setSearchQuery('');
    setFoods([]);
  };

  const removeFromSimulation = (index: number) => {
    setSimulatedFoods((prev) => prev.filter((_, i) => i !== index));
  };

  const getTotalSimulated = () => {
    return simulatedFoods.reduce(
      (acc, item) => ({
        calories: acc.calories + item.macros.calories,
        carbs: acc.carbs + item.macros.carbs,
        proteins: acc.proteins + item.macros.proteins,
        fats: acc.fats + item.macros.fats,
      }),
      { calories: 0, carbs: 0, proteins: 0, fats: 0 }
    );
  };

  const getProjectedTotals = () => {
    const consumed = todayConsumed || { calories: 0, carbs: 0, proteins: 0, fats: 0 };
    const simulated = getTotalSimulated();
    return {
      calories: consumed.calories + simulated.calories,
      carbs: consumed.carbs + simulated.carbs,
      proteins: consumed.proteins + simulated.proteins,
      fats: consumed.fats + simulated.fats,
    };
  };

  const getProgressPercentage = (consumed: number, target: number) => {
    if (!target || target === 0) return 0;
    return Math.min((consumed / target) * 100, 100);
  };

  const getProgressColor = (percentage: number) => {
    if (percentage < 80) return 'bg-green-500';
    if (percentage < 100) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const addToConsumption = async () => {
    if (simulatedFoods.length === 0) return;

    setLoading(true);
    setError(null);

    try {
      console.log('[Nutrition Simulate] Iniciando adição de alimentos ao consumo. Total:', simulatedFoods.length);
      
      // Adicionar todos os alimentos ao consumo
      for (let i = 0; i < simulatedFoods.length; i++) {
        const item = simulatedFoods[i];
        console.log(`[Nutrition Simulate] Adicionando alimento ${i + 1}/${simulatedFoods.length}:`, {
          foodId: item.food.id,
          foodName: item.food.name,
          quantity: item.quantity,
        });
        
        try {
          // Usar a data de hoje no formato YYYY-MM-DD para evitar problemas de timezone
          const today = new Date();
          const todayDateString = today.toISOString().split('T')[0]; // YYYY-MM-DD
          const todayDateTime = new Date(todayDateString + 'T12:00:00'); // Meio-dia para evitar problemas de timezone
          
          const response = await api.post('/food-consumption', {
            foodId: item.food.id,
            quantityInGrams: item.quantity,
            consumedAt: todayDateTime.toISOString(),
          });
          console.log(`[Nutrition Simulate] Alimento ${i + 1} adicionado com sucesso:`, response.data);
        } catch (itemError: any) {
          console.error(`[Nutrition Simulate] Erro ao adicionar alimento ${i + 1}:`, itemError);
          throw itemError; // Re-throw para ser capturado pelo catch externo
        }
      }

      console.log('[Nutrition Simulate] Todos os alimentos foram adicionados ao consumo com sucesso');
      
      // Aguardar um pouco para garantir que o backend processou tudo (incluindo atualização de aderência)
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Atualizar consumo de hoje
      await fetchTodayConsumed();
      console.log('[Nutrition Simulate] Consumo de hoje atualizado');
      
      // Limpar simulação
      setSimulatedFoods([]);
      
      // Disparar evento customizado para atualizar outras páginas (mesma aba)
      window.dispatchEvent(new CustomEvent('nutrition-data-updated'));
      console.log('[Nutrition Simulate] Evento nutrition-data-updated disparado');
      
      // Notificar outras abas via localStorage (comunicação entre abas)
      localStorage.setItem('nutrition-data-updated', Date.now().toString());
      console.log('[Nutrition Simulate] Notificação enviada via localStorage');
      
      // Aguardar mais um pouco antes de redirecionar para garantir que tudo foi processado
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Redirecionar para a página de nutrição com parâmetro para forçar atualização
      console.log('[Nutrition Simulate] Redirecionando para /nutrition?updated=true');
      router.push('/nutrition?updated=true');
    } catch (err: any) {
      console.error('[Nutrition Simulate] Erro ao adicionar ao consumo:', err);
      setError(err.response?.data?.message || 'Erro ao adicionar ao consumo');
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

  if (!isAuthenticated || !user || user.role !== 'ALUNO') {
    return null;
  }

  const projected = getProjectedTotals();
  const targets = dailyTargets || { calories: 2000, carbs: 200, proteins: 150, fats: 65 };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <HomeButton />
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Simulação Nutricional</h1>
                <p className="text-gray-600 mt-1">Simule alimentos e veja o impacto nas suas metas</p>
              </div>
            </div>
            <Button variant="outline" onClick={() => router.push('/nutrition')}>
              Voltar
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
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

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Coluna Esquerda: Busca e Seleção */}
          <div className="lg:col-span-2 space-y-6">
            {/* Busca de Alimentos */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Search className="w-5 h-5" />
                  Buscar Alimento
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="relative">
                  <Input
                    type="text"
                    placeholder="Digite o nome do alimento..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pr-10"
                  />
                  {searching && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-gray-900"></div>
                    </div>
                  )}
                </div>

                {foods.length > 0 && (
                  <div className="border border-gray-200 rounded-lg max-h-60 overflow-y-auto">
                    {foods.map((food) => (
                      <button
                        key={food.id}
                        onClick={() => {
                          setSelectedFood(food);
                          setSearchQuery(food.name);
                          setFoods([]);
                        }}
                        className="w-full text-left p-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0 transition-colors"
                      >
                        <div className="font-medium text-gray-900">{food.name}</div>
                        <div className="text-sm text-gray-600">
                          {food.caloriesPer100g} kcal / 100g
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {selectedFood && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 bg-gray-50 rounded-lg border border-gray-200"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-semibold text-gray-900">{selectedFood.name}</h3>
                        <p className="text-sm text-gray-600">
                          {selectedFood.caloriesPer100g} kcal / 100g
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedFood(null);
                          setQuantity(100);
                          setCalculatedMacros(null);
                        }}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-900 mb-1">
                          Quantidade (gramas)
                        </label>
                        <div className="flex items-center gap-3">
                          <Input
                            type="number"
                            min="1"
                            value={quantity}
                            onChange={(e) => setQuantity(Number(e.target.value))}
                            className="flex-1"
                          />
                          <span className="text-sm text-gray-600">g</span>
                        </div>
                        <div className="mt-2">
                          <input
                            type="range"
                            min="1"
                            max="1000"
                            value={quantity}
                            onChange={(e) => setQuantity(Number(e.target.value))}
                            className="w-full"
                          />
                        </div>
                      </div>

                      {calculatedMacros && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4"
                        >
                          <div className="p-3 bg-blue-50 rounded-lg">
                            <div className="text-xs text-blue-600 font-medium">Calorias</div>
                            <div className="text-lg font-bold text-blue-900">
                              {calculatedMacros.calories.toFixed(0)}
                            </div>
                          </div>
                          <div className="p-3 bg-orange-50 rounded-lg">
                            <div className="text-xs text-orange-600 font-medium">Carboidratos</div>
                            <div className="text-lg font-bold text-orange-900">
                              {calculatedMacros.carbs.toFixed(1)}g
                            </div>
                          </div>
                          <div className="p-3 bg-blue-50 rounded-lg">
                            <div className="text-xs text-blue-600 font-medium">Proteínas</div>
                            <div className="text-lg font-bold text-blue-900">
                              {calculatedMacros.proteins.toFixed(1)}g
                            </div>
                          </div>
                          <div className="p-3 bg-green-50 rounded-lg">
                            <div className="text-xs text-green-600 font-medium">Gorduras</div>
                            <div className="text-lg font-bold text-green-900">
                              {calculatedMacros.fats.toFixed(1)}g
                            </div>
                          </div>
                        </motion.div>
                      )}

                      <Button
                        onClick={addToSimulation}
                        disabled={!calculatedMacros || quantity <= 0}
                        className="w-full"
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Adicionar à Simulação
                      </Button>
                    </div>
                  </motion.div>
                )}
              </CardContent>
            </Card>

            {/* Alimentos Simulados */}
            {simulatedFoods.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Alimentos Simulados</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {simulatedFoods.map((item, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200"
                      >
                        <div className="flex-1">
                          <div className="font-medium text-gray-900">{item.food.name}</div>
                          <div className="text-sm text-gray-600">
                            {item.quantity}g • {item.macros.calories.toFixed(0)} kcal
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeFromSimulation(index)}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Coluna Direita: Impacto nas Metas */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="w-5 h-5" />
                  Impacto nas Metas
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {['calories', 'carbs', 'proteins', 'fats'].map((macro) => {
                  const macroKey = macro as keyof DailyTargets;
                  const consumed = todayConsumed?.[macroKey] || 0;
                  const simulated = getTotalSimulated()[macroKey];
                  const projected = getProjectedTotals()[macroKey];
                  const target = targets[macroKey];
                  const progress = getProgressPercentage(projected, target);
                  const remaining = Math.max(0, target - projected);
                  const exceeded = projected > target;

                  const labels: Record<string, { name: string; color: string; bgColor: string }> = {
                    calories: { name: 'Calorias', color: 'text-blue-600', bgColor: 'bg-blue-50' },
                    carbs: { name: 'Carboidratos', color: 'text-orange-600', bgColor: 'bg-orange-50' },
                    proteins: { name: 'Proteínas', color: 'text-blue-600', bgColor: 'bg-blue-50' },
                    fats: { name: 'Gorduras', color: 'text-green-600', bgColor: 'bg-green-50' },
                  };

                  return (
                    <div key={macro} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-900">
                          {labels[macro].name}
                        </span>
                        <span className="text-sm text-gray-600">
                          {projected.toFixed(macro === 'calories' ? 0 : 1)}
                          {macro === 'calories' ? ' kcal' : 'g'} / {target.toFixed(macro === 'calories' ? 0 : 1)}
                          {macro === 'calories' ? ' kcal' : 'g'}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${getProgressColor(progress)}`}
                          style={{ width: `${Math.min(progress, 100)}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-600">
                          Já consumido: {consumed.toFixed(macro === 'calories' ? 0 : 1)}
                          {macro === 'calories' ? ' kcal' : 'g'}
                        </span>
                        {simulated > 0 && (
                          <span className="text-blue-600 font-medium">
                            +{simulated.toFixed(macro === 'calories' ? 0 : 1)}
                            {macro === 'calories' ? ' kcal' : 'g'} (simulado)
                          </span>
                        )}
                      </div>
                      {exceeded ? (
                        <div className="flex items-center gap-1 text-xs text-red-600">
                          <TrendingUp className="w-3 h-3" />
                          <span>Ultrapassou a meta em {Math.abs(remaining).toFixed(macro === 'calories' ? 0 : 1)}</span>
                        </div>
                      ) : remaining > 0 ? (
                        <div className="flex items-center gap-1 text-xs text-green-600">
                          <TrendingDown className="w-3 h-3" />
                          <span>Restante: {remaining.toFixed(macro === 'calories' ? 0 : 1)}</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 text-xs text-green-600">
                          <CheckCircle className="w-3 h-3" />
                          <span>Meta atingida!</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {simulatedFoods.length > 0 && (
              <Card>
                <CardContent className="pt-6">
                  <Button
                    onClick={addToConsumption}
                    disabled={loading}
                    className="w-full"
                    size="lg"
                  >
                    {loading ? (
                      'Adicionando...'
                    ) : (
                      <>
                        <Plus className="w-4 h-4 mr-2" />
                        Adicionar ao Consumo
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

