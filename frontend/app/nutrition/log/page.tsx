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
  UtensilsCrossed, 
  Plus, 
  Search, 
  CheckCircle, 
  X,
  Calendar,
  Target,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { HomeButton } from '@/components/navigation/HomeButton';

interface Food {
  id: string;
  name: string;
  caloriesPer100g: number;
  carbsPer100g: number;
  proteinsPer100g: number;
  fatsPer100g: number;
  unit: string;
}

interface MealFood {
  id: string;
  food: Food;
  quantityInGrams: number;
}

interface Meal {
  id: string;
  name: string;
  mealOrder: number;
  time?: string;
  dayOfWeek?: string;
  mealFoods: MealFood[];
}

interface Consumption {
  id: string;
  food: Food;
  quantityInGrams: number;
  consumedAt: string;
  mealId?: string;
  isExtra: boolean;
  isFreeMeal: boolean;
  replacedFoodId?: string;
}

interface DailyConsumption {
  totalCalories?: number;
  totalCarbs?: number;
  totalProteins?: number;
  totalFats?: number;
  consumptions?: Consumption[];
  totals?: {
    calories: number;
    carbs: number;
    proteins: number;
    fats: number;
  };
}

export default function NutritionLogPage() {
  const router = useRouter();
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [meals, setMeals] = useState<Meal[]>([]);
  const [dailyConsumption, setDailyConsumption] = useState<DailyConsumption | null>(null);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [searchQuery, setSearchQuery] = useState('');
  const [foods, setFoods] = useState<Food[]>([]);
  const [selectedFood, setSelectedFood] = useState<Food | null>(null);
  const [quantity, setQuantity] = useState<number>(100);
  const [selectedMealId, setSelectedMealId] = useState<string | null>(null);
  const [isExtra, setIsExtra] = useState(false);
  const [isFreeMeal, setIsFreeMeal] = useState(false);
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

    fetchData();
  }, [isAuthenticated, user, isHydrated, router, selectedDate]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Usar userId diretamente (o endpoint espera userId, não Student.id)
      const userId = user?.id;

      // Buscar plano ativo e refeições do dia
      try {
        const planResponse = await api.get(`/nutrition-plans/active/${userId}`);
        const planData = planResponse.data?.data || planResponse.data;

        if (planData) {
          const date = new Date(selectedDate);
          const dayOfWeek = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'][date.getDay()];
          
          const dayMeals = planData.meals?.filter((m: Meal) => 
            !m.dayOfWeek || m.dayOfWeek === dayOfWeek
          ) || [];
          
          setMeals(dayMeals.sort((a: Meal, b: Meal) => a.mealOrder - b.mealOrder));
        } else {
          setMeals([]);
        }
      } catch (err: any) {
        // 404 significa que não há plano ativo - isso é normal
        if (err.response?.status === 404) {
          setMeals([]);
        } else {
          console.error('Erro ao buscar plano:', err);
        }
      }

      // Buscar consumo do dia
      try {
        const consumptionResponse = await api.get(`/food-consumption/daily?date=${selectedDate}`);
        const consumptionData = consumptionResponse.data?.data || consumptionResponse.data;
        
        // O backend retorna { consumptions: [], totals: { calories, carbs, proteins, fats } }
        if (consumptionData) {
          setDailyConsumption({
            totalCalories: consumptionData.totals?.calories || 0,
            totalCarbs: consumptionData.totals?.carbs || 0,
            totalProteins: consumptionData.totals?.proteins || 0,
            totalFats: consumptionData.totals?.fats || 0,
            consumptions: consumptionData.consumptions || [],
          });
        } else {
          setDailyConsumption({
            totalCalories: 0,
            totalCarbs: 0,
            totalProteins: 0,
            totalFats: 0,
            consumptions: [],
          });
        }
      } catch (err: any) {
        // 404 significa que não há consumo ainda - isso é normal
        if (err.response?.status === 404) {
          setDailyConsumption({
            totalCalories: 0,
            totalCarbs: 0,
            totalProteins: 0,
            totalFats: 0,
            consumptions: [],
          });
        } else {
          console.error('Erro ao buscar consumo:', err);
          setDailyConsumption({
            totalCalories: 0,
            totalCarbs: 0,
            totalProteins: 0,
            totalFats: 0,
            consumptions: [],
          });
        }
      }
    } catch (err: any) {
      console.error('Erro ao buscar dados:', err);
      if (err.response?.status !== 404) {
        setError(err.response?.data?.message || 'Erro ao carregar dados');
      }
    } finally {
      setLoading(false);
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
      setFoods(data.foods || data || []);
    } catch (err) {
      console.error('Erro ao buscar alimentos:', err);
      setFoods([]);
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

  const isFoodConsumed = (mealFoodId: string, mealId: string) => {
    return dailyConsumption?.consumptions?.some(
      (c) => c.mealId === mealId && c.replacedFoodId === mealFoodId
    ) || false;
  };

  const markMealFoodAsConsumed = async (mealFood: MealFood, mealId: string) => {
    try {
      setLoading(true);
      setError(null);

      await api.post('/food-consumption', {
        foodId: mealFood.food.id,
        quantityInGrams: mealFood.quantityInGrams,
        mealId: mealId,
        consumedAt: new Date(selectedDate).toISOString(),
      });

      await fetchData();
      
      // Aguardar um pouco para garantir que o backend processou tudo
      setTimeout(() => {
        // Disparar evento customizado para atualizar outras páginas (mesma aba)
        window.dispatchEvent(new CustomEvent('nutrition-data-updated'));
        console.log('[Nutrition Log] Evento nutrition-data-updated disparado (markMealFoodAsConsumed)');
        
        // Notificar outras abas via localStorage (comunicação entre abas)
        localStorage.setItem('nutrition-data-updated', Date.now().toString());
        console.log('[Nutrition Log] Notificação enviada via localStorage (markMealFoodAsConsumed)');
      }, 500);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao registrar consumo');
    } finally {
      setLoading(false);
    }
  };

  const addConsumption = async () => {
    if (!selectedFood || quantity <= 0) return;

    try {
      setLoading(true);
      setError(null);

      await api.post('/food-consumption', {
        foodId: selectedFood.id,
        quantityInGrams: quantity,
        mealId: selectedMealId || undefined,
        consumedAt: new Date(selectedDate).toISOString(),
        isExtra: isExtra,
        isFreeMeal: isFreeMeal,
      });

      // Limpar formulário
      setSelectedFood(null);
      setQuantity(100);
      setSelectedMealId(null);
      setIsExtra(false);
      setIsFreeMeal(false);
      setSearchQuery('');
      setFoods([]);

      await fetchData();
      
      // Aguardar um pouco para garantir que o backend processou tudo
      setTimeout(() => {
        // Disparar evento customizado para atualizar outras páginas (mesma aba)
        window.dispatchEvent(new CustomEvent('nutrition-data-updated'));
        console.log('[Nutrition Log] Evento nutrition-data-updated disparado (markMealFoodAsConsumed)');
        
        // Notificar outras abas via localStorage (comunicação entre abas)
        localStorage.setItem('nutrition-data-updated', Date.now().toString());
        console.log('[Nutrition Log] Notificação enviada via localStorage (markMealFoodAsConsumed)');
      }, 500);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao adicionar consumo');
    } finally {
      setLoading(false);
    }
  };

  const removeConsumption = async (consumptionId: string) => {
    if (!confirm('Deseja remover este registro de consumo?')) return;

    try {
      setLoading(true);
      setError(null);

      await api.delete(`/food-consumption/${consumptionId}`);

      await fetchData();
      
      // Aguardar um pouco para garantir que o backend processou tudo
      setTimeout(() => {
        // Disparar evento customizado para atualizar outras páginas (mesma aba)
        window.dispatchEvent(new CustomEvent('nutrition-data-updated'));
        console.log('[Nutrition Log] Evento nutrition-data-updated disparado (removeConsumption)');
        
        // Notificar outras abas via localStorage (comunicação entre abas)
        localStorage.setItem('nutrition-data-updated', Date.now().toString());
        console.log('[Nutrition Log] Notificação enviada via localStorage (removeConsumption)');
      }, 500);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao remover consumo');
    } finally {
      setLoading(false);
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

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <HomeButton />
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Registrar Consumo</h1>
                <p className="text-gray-600 mt-1">Registre o que você consumiu hoje</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => router.push('/nutrition')}>
                Voltar
              </Button>
            </div>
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

        {/* Seletor de Data */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <Calendar className="w-5 h-5 text-gray-600" />
              <label className="text-sm font-medium text-gray-900">Data:</label>
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-auto"
              />
              <Button variant="outline" size="sm" onClick={fetchData}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Atualizar
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Coluna Esquerda: Refeições Prescritas */}
          <div className="lg:col-span-2 space-y-6">
            {meals.length > 0 ? (
              meals.map((meal) => (
                <Card key={meal.id}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <UtensilsCrossed className="w-5 h-5" />
                      {meal.name}
                      {meal.time && (
                        <Badge variant="outline" className="ml-auto">
                          {meal.time}
                        </Badge>
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {meal.mealFoods.length > 0 ? (
                      <div className="space-y-2">
                        {meal.mealFoods.map((mealFood) => {
                          const consumed = isFoodConsumed(mealFood.id, meal.id);
                          return (
                            <div
                              key={mealFood.id}
                              className={`flex items-center justify-between p-3 rounded-lg border ${
                                consumed
                                  ? 'bg-green-50 border-green-200'
                                  : 'bg-gray-50 border-gray-200'
                              }`}
                            >
                              <div className="flex-1">
                                <div className="font-medium text-gray-900">
                                  {mealFood.food.name}
                                </div>
                                <div className="text-sm text-gray-600">
                                  {mealFood.quantityInGrams}g •{' '}
                                  {(
                                    (mealFood.food.caloriesPer100g * mealFood.quantityInGrams) /
                                    100
                                  ).toFixed(0)}{' '}
                                  kcal
                                </div>
                              </div>
                              {consumed ? (
                                <Badge variant="default" className="bg-green-600">
                                  <CheckCircle className="w-3 h-3 mr-1" />
                                  Consumido
                                </Badge>
                              ) : (
                                <Button
                                  size="sm"
                                  onClick={() => markMealFoodAsConsumed(mealFood, meal.id)}
                                  disabled={loading}
                                >
                                  Marcar como Consumido
                                </Button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-gray-600 text-sm">Nenhum alimento prescrito nesta refeição</p>
                    )}
                  </CardContent>
                </Card>
              ))
            ) : (
              <Card>
                <CardContent className="py-12 text-center">
                  <UtensilsCrossed className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">Nenhum plano nutricional ativo encontrado</p>
                </CardContent>
              </Card>
            )}

            {/* Consumo Registrado */}
            {dailyConsumption && dailyConsumption.consumptions && dailyConsumption.consumptions.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Consumo Registrado</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {dailyConsumption.consumptions.map((consumption) => (
                      <div
                        key={consumption.id}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200"
                      >
                        <div className="flex-1">
                          <div className="font-medium text-gray-900">
                            {consumption.food.name}
                            {consumption.isExtra && (
                              <Badge variant="secondary" className="ml-2">Extra</Badge>
                            )}
                            {consumption.isFreeMeal && (
                              <Badge variant="default" className="ml-2">Refeição Livre</Badge>
                            )}
                          </div>
                          <div className="text-sm text-gray-600">
                            {consumption.quantityInGrams}g •{' '}
                            {(
                              (consumption.food.caloriesPer100g * consumption.quantityInGrams) /
                              100
                            ).toFixed(0)}{' '}
                            kcal
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeConsumption(consumption.id)}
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

          {/* Coluna Direita: Adicionar Alimento */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Plus className="w-5 h-5" />
                  Adicionar Alimento
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">
                    Buscar Alimento
                  </label>
                  <div className="relative">
                    <Input
                      type="text"
                      placeholder="Digite o nome do alimento..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searching && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-gray-900"></div>
                      </div>
                    )}
                  </div>

                  {foods.length > 0 && (
                    <div className="mt-2 border border-gray-200 rounded-lg max-h-48 overflow-y-auto">
                      {foods.map((food) => (
                        <button
                          key={food.id}
                          onClick={() => {
                            setSelectedFood(food);
                            setSearchQuery(food.name);
                            setFoods([]);
                          }}
                          className="w-full text-left p-2 hover:bg-gray-50 border-b border-gray-100 last:border-b-0 transition-colors"
                        >
                          <div className="font-medium text-gray-900 text-sm">{food.name}</div>
                          <div className="text-xs text-gray-600">
                            {food.caloriesPer100g} kcal / 100g
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {selectedFood && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-3 p-3 bg-gray-50 rounded-lg border border-gray-200"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="font-medium text-gray-900">{selectedFood.name}</div>
                        <div className="text-sm text-gray-600">
                          {selectedFood.caloriesPer100g} kcal / 100g
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedFood(null);
                          setQuantity(100);
                        }}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-1">
                        Quantidade (gramas)
                      </label>
                      <Input
                        type="number"
                        min="1"
                        value={quantity}
                        onChange={(e) => setQuantity(Number(e.target.value))}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-1">
                        Adicionar à Refeição
                      </label>
                      <select
                        className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                        value={selectedMealId || ''}
                        onChange={(e) => setSelectedMealId(e.target.value || null)}
                      >
                        <option value="">Nenhuma (alimento extra)</option>
                        {meals.map((meal) => (
                          <option key={meal.id} value={meal.id}>
                            {meal.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={isExtra}
                          onChange={(e) => setIsExtra(e.target.checked)}
                          className="rounded"
                        />
                        <span className="text-sm text-gray-900">Marcar como extra</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={isFreeMeal}
                          onChange={(e) => setIsFreeMeal(e.target.checked)}
                          className="rounded"
                        />
                        <span className="text-sm text-gray-900">Refeição livre</span>
                      </label>
                    </div>

                    <Button
                      onClick={addConsumption}
                      disabled={loading || quantity <= 0}
                      className="w-full"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Adicionar
                    </Button>
                  </motion.div>
                )}
              </CardContent>
            </Card>

            {/* Resumo do Dia */}
            {dailyConsumption && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="w-5 h-5" />
                    Resumo do Dia
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">Calorias</span>
                      <span className="font-medium text-gray-900">
                        {(dailyConsumption?.totalCalories || 0).toFixed(0)} kcal
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">Carboidratos</span>
                      <span className="font-medium text-gray-900">
                        {(dailyConsumption?.totalCarbs || 0).toFixed(1)}g
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">Proteínas</span>
                      <span className="font-medium text-gray-900">
                        {(dailyConsumption?.totalProteins || 0).toFixed(1)}g
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">Gorduras</span>
                      <span className="font-medium text-gray-900">
                        {(dailyConsumption?.totalFats || 0).toFixed(1)}g
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

