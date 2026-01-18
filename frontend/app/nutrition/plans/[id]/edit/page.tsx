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
  Plus, 
  X, 
  Save, 
  Calendar,
  UtensilsCrossed,
  Search,
  Trash2,
  AlertCircle,
  ChevronRight,
  ArrowLeft,
  Loader2
} from 'lucide-react';

interface Food {
  id: string;
  name: string;
  caloriesPer100g: number;
  carbsPer100g: number;
  proteinsPer100g: number;
  fatsPer100g: number;
}

interface MealFood {
  foodId: string;
  quantityInGrams: number;
  food?: Food;
  isCustom?: boolean;
  customName?: string;
  id?: string; // ID do MealFood existente
}

interface Meal {
  id?: string; // ID da Meal existente
  name: string;
  mealOrder: number;
  time?: string;
  dayOfWeek?: string;
  foods: MealFood[];
}

interface PlanDay {
  id?: string; // ID do PlanDay existente
  dayOfWeek: string;
  dailyCalories: number;
  dailyCarbs: number;
  dailyProteins: number;
  dailyFats: number;
}

const DAYS_OF_WEEK = [
  { value: 'MONDAY', label: 'Segunda-feira' },
  { value: 'TUESDAY', label: 'Terça-feira' },
  { value: 'WEDNESDAY', label: 'Quarta-feira' },
  { value: 'THURSDAY', label: 'Quinta-feira' },
  { value: 'FRIDAY', label: 'Sexta-feira' },
  { value: 'SATURDAY', label: 'Sábado' },
  { value: 'SUNDAY', label: 'Domingo' },
];

const DEFAULT_MEALS = [
  { name: 'Café da Manhã', mealOrder: 1, time: '08:00' },
  { name: 'Lanche da Manhã', mealOrder: 2, time: '10:00' },
  { name: 'Almoço', mealOrder: 3, time: '12:00' },
  { name: 'Lanche da Tarde', mealOrder: 4, time: '15:00' },
  { name: 'Jantar', mealOrder: 5, time: '19:00' },
  { name: 'Ceia', mealOrder: 6, time: '21:00' },
];

export default function EditNutritionPlanPage() {
  const router = useRouter();
  const params = useParams();
  const { user, isAuthenticated, isHydrated } = useAuth();
  const planId = params?.id as string;
  
  const [foods, setFoods] = useState<Food[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSearchMealIndex, setActiveSearchMealIndex] = useState<number | null>(null);
  const [activeSearchDay, setActiveSearchDay] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedDays, setExpandedDays] = useState<Set<string>>(new Set(['MONDAY']));

  const [formData, setFormData] = useState({
    name: '',
    startDate: '',
    endDate: '',
    planDays: [] as PlanDay[],
    meals: [] as Meal[],
  });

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

    if (planId) {
      fetchPlan();
      fetchFoods();
    }
  }, [isAuthenticated, user, isHydrated, router, planId]);

  const fetchPlan = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await api.get(`/nutrition-plans/${planId}`);
      const plan = response.data?.data || response.data;

      // Converter dados do plano para o formato do formulário
      const planDays: PlanDay[] = plan.planDays.map((day: any) => ({
        id: day.id,
        dayOfWeek: day.dayOfWeek,
        dailyCalories: day.dailyCalories,
        dailyCarbs: day.dailyCarbs,
        dailyProteins: day.dailyProteins,
        dailyFats: day.dailyFats,
      }));

      const meals: Meal[] = plan.meals.map((meal: any) => ({
        id: meal.id,
        name: meal.name,
        mealOrder: meal.mealOrder,
        time: meal.time || '',
        dayOfWeek: meal.dayOfWeek || '',
        foods: meal.mealFoods.map((mealFood: any) => ({
          id: mealFood.id,
          foodId: mealFood.food?.id || '',
          quantityInGrams: mealFood.quantityInGrams,
          food: mealFood.food,
          isCustom: !mealFood.food?.id,
          customName: !mealFood.food?.id ? mealFood.food?.name : undefined,
        })),
      }));

      setFormData({
        name: plan.name || '',
        startDate: plan.startDate ? new Date(plan.startDate).toISOString().split('T')[0] : '',
        endDate: plan.endDate ? new Date(plan.endDate).toISOString().split('T')[0] : '',
        planDays,
        meals,
      });

      // Expandir primeiro dia que tem refeições
      if (meals.length > 0) {
        const firstDayWithMeals = meals.find(m => m.dayOfWeek)?.dayOfWeek || planDays[0]?.dayOfWeek || 'MONDAY';
        setExpandedDays(new Set([firstDayWithMeals]));
      }
    } catch (err: any) {
      console.error('Erro ao buscar plano:', err);
      setError(err.response?.data?.message || 'Erro ao carregar plano nutricional');
    } finally {
      setLoading(false);
    }
  };

  const fetchFoods = async () => {
    try {
      const response = await api.get('/foods');
      const data = response.data?.data || response.data || [];
      setFoods(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error('Erro ao buscar alimentos:', err);
    }
  };

  const searchFoods = (query: string) => {
    if (!query.trim()) return [];
    const lowerQuery = query.toLowerCase();
    return foods.filter(
      (food) =>
        food.name.toLowerCase().includes(lowerQuery) &&
        !formData.meals.some((meal) =>
          meal.foods.some((mf) => mf.foodId === food.id)
        )
    ).slice(0, 10);
  };

  const toggleDay = (dayOfWeek: string) => {
    setExpandedDays((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(dayOfWeek)) {
        newSet.delete(dayOfWeek);
      } else {
        newSet.add(dayOfWeek);
      }
      return newSet;
    });
  };

  const updatePlanDay = (dayOfWeek: string, field: keyof PlanDay, value: number) => {
    setFormData((prev) => {
      const newPlanDays = prev.planDays.map((day) =>
        day.dayOfWeek === dayOfWeek ? { ...day, [field]: value } : day
      );
      
      // Se o dia não existe, criar
      if (!newPlanDays.find((d) => d.dayOfWeek === dayOfWeek)) {
        newPlanDays.push({
          dayOfWeek,
          dailyCalories: 0,
          dailyCarbs: 0,
          dailyProteins: 0,
          dailyFats: 0,
          [field]: value,
        });
      }
      
      return { ...prev, planDays: newPlanDays };
    });
  };

  const addMeal = (dayOfWeek?: string) => {
    const newMeal: Meal = {
      name: '',
      mealOrder: formData.meals.length + 1,
      time: '',
      dayOfWeek: dayOfWeek || '',
      foods: [],
    };
    setFormData((prev) => ({
      ...prev,
      meals: [...prev.meals, newMeal],
    }));
  };

  const removeMeal = (mealIndex: number) => {
    setFormData((prev) => ({
      ...prev,
      meals: prev.meals.filter((_, index) => index !== mealIndex),
    }));
  };

  const updateMeal = (mealIndex: number, field: keyof Meal, value: any) => {
    setFormData((prev) => {
      const newMeals = [...prev.meals];
      newMeals[mealIndex] = { ...newMeals[mealIndex], [field]: value };
      return { ...prev, meals: newMeals };
    });
  };

  const addFoodToMeal = (mealIndex: number, food: Food, dayOfWeek?: string) => {
    const mealFood: MealFood = {
      foodId: food.id,
      quantityInGrams: 100,
      food,
    };

    setFormData((prev) => {
      const newMeals = [...prev.meals];
      newMeals[mealIndex] = {
        ...newMeals[mealIndex],
        foods: [...newMeals[mealIndex].foods, mealFood],
        dayOfWeek: dayOfWeek || newMeals[mealIndex].dayOfWeek,
      };
      return { ...prev, meals: newMeals };
    });

    setSearchQuery('');
    setActiveSearchMealIndex(null);
    setActiveSearchDay(null);
  };

  const addCustomFoodToMeal = (mealIndex: number, customName: string, dayOfWeek?: string) => {
    const mealFood: MealFood = {
      foodId: '',
      quantityInGrams: 0,
      isCustom: true,
      customName,
    };

    setFormData((prev) => {
      const newMeals = [...prev.meals];
      newMeals[mealIndex] = {
        ...newMeals[mealIndex],
        foods: [...newMeals[mealIndex].foods, mealFood],
        dayOfWeek: dayOfWeek || newMeals[mealIndex].dayOfWeek,
      };
      return { ...prev, meals: newMeals };
    });
  };

  const removeFoodFromMeal = (mealIndex: number, foodIndex: number) => {
    setFormData((prev) => {
      const newMeals = [...prev.meals];
      newMeals[mealIndex] = {
        ...newMeals[mealIndex],
        foods: newMeals[mealIndex].foods.filter((_, index) => index !== foodIndex),
      };
      return { ...prev, meals: newMeals };
    });
  };

  const updateMealFoodQuantity = (mealIndex: number, foodIndex: number, quantity: number) => {
    setFormData((prev) => {
      const newMeals = [...prev.meals];
      newMeals[mealIndex].foods[foodIndex].quantityInGrams = quantity;
      return { ...prev, meals: newMeals };
    });
  };

  const calculateMealMacros = (meal: Meal) => {
    let calories = 0;
    let carbs = 0;
    let proteins = 0;
    let fats = 0;

    meal.foods.forEach((mealFood) => {
      if (mealFood.food && !mealFood.isCustom) {
        const multiplier = mealFood.quantityInGrams / 100;
        calories += mealFood.food.caloriesPer100g * multiplier;
        carbs += mealFood.food.carbsPer100g * multiplier;
        proteins += mealFood.food.proteinsPer100g * multiplier;
        fats += mealFood.food.fatsPer100g * multiplier;
      }
    });

    return { calories, carbs, proteins, fats };
  };

  const copyMealsToDay = (sourceDay: string, targetDay: string) => {
    const sourceMeals = formData.meals.filter((m) => m.dayOfWeek === sourceDay);
    const newMeals = sourceMeals.map((meal) => ({
      ...meal,
      id: undefined, // Remover ID para criar novos
      dayOfWeek: targetDay,
      foods: meal.foods.map((food) => ({
        ...food,
        id: undefined, // Remover ID para criar novos
      })),
    }));

    setFormData((prev) => ({
      ...prev,
      meals: [...prev.meals, ...newMeals],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    if (formData.planDays.length === 0) {
      setError('Adicione pelo menos um dia da semana');
      setSaving(false);
      return;
    }

    try {
      const payload = {
        name: formData.name || undefined,
        startDate: formData.startDate,
        endDate: formData.endDate || undefined,
        planDays: formData.planDays,
        meals: formData.meals.length > 0 ? formData.meals.map(meal => ({
          name: meal.name,
          mealOrder: meal.mealOrder,
          time: meal.time || undefined,
          dayOfWeek: meal.dayOfWeek || undefined,
          foods: meal.foods.map(f => ({
            foodId: f.foodId,
            quantityInGrams: f.quantityInGrams,
          })),
        })).filter(meal => meal.foods.length > 0 || meal.name) : undefined,
      };

      await api.put(`/nutrition-plans/${planId}`, payload);
      router.push(`/nutrition/plans/${planId}`);
    } catch (err: any) {
      console.error('Erro ao atualizar plano:', err);
      setError(err.response?.data?.message || 'Erro ao atualizar plano nutricional');
    } finally {
      setSaving(false);
    }
  };

  if (!isHydrated || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-gray-600 mx-auto mb-4" />
          <p className="text-gray-600">Carregando plano...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user || (user.role !== 'PERSONAL' && user.role !== 'ADMIN')) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <HomeButton />
              <Button variant="outline" onClick={() => router.back()}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Voltar
              </Button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Editar Plano Nutricional</h1>
                <p className="text-gray-600 mt-1">Atualize as informações do plano nutricional</p>
              </div>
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

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Informações Básicas */}
          <Card>
            <CardHeader>
              <CardTitle>Informações Básicas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">
                  Nome do Plano (opcional)
                </label>
                <Input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ex: Plano de Hipertrofia - Semana 1"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">
                    Data de Início *
                  </label>
                  <Input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">
                    Data de Término (opcional)
                  </label>
                  <Input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Metas por Dia da Semana */}
          <Card>
            <CardHeader>
              <CardTitle>Metas por Dia da Semana</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {DAYS_OF_WEEK.map((day) => {
                  const planDay = formData.planDays.find((d) => d.dayOfWeek === day.value);
                  return (
                    <div key={day.value} className="space-y-2">
                      <label className="block text-sm font-medium text-gray-900">
                        {day.label}
                      </label>
                      <Input
                        type="number"
                        placeholder="Calorias"
                        value={planDay?.dailyCalories || ''}
                        onChange={(e) =>
                          updatePlanDay(day.value, 'dailyCalories', Number(e.target.value))
                        }
                        className="mb-2"
                      />
                      <Input
                        type="number"
                        placeholder="Carboidratos (g)"
                        value={planDay?.dailyCarbs || ''}
                        onChange={(e) =>
                          updatePlanDay(day.value, 'dailyCarbs', Number(e.target.value))
                        }
                        className="mb-2"
                      />
                      <Input
                        type="number"
                        placeholder="Proteínas (g)"
                        value={planDay?.dailyProteins || ''}
                        onChange={(e) =>
                          updatePlanDay(day.value, 'dailyProteins', Number(e.target.value))
                        }
                        className="mb-2"
                      />
                      <Input
                        type="number"
                        placeholder="Gorduras (g)"
                        value={planDay?.dailyFats || ''}
                        onChange={(e) =>
                          updatePlanDay(day.value, 'dailyFats', Number(e.target.value))
                        }
                      />
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Refeições */}
          <Card>
            <CardHeader>
              <CardTitle>Refeições</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {DAYS_OF_WEEK.map((day) => {
                  const dayMeals = formData.meals.filter((m) => m.dayOfWeek === day.value);
                  const isExpanded = expandedDays.has(day.value);

                  return (
                    <div key={day.value} className="border border-gray-200 rounded-lg">
                      <div className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors">
                        <button
                          type="button"
                          onClick={() => toggleDay(day.value)}
                          className="flex-1 flex items-center gap-2 text-left"
                        >
                          <ChevronRight
                            className={`w-5 h-5 text-gray-500 transition-transform ${
                              isExpanded ? 'rotate-90' : ''
                            }`}
                          />
                          <span className="font-semibold text-gray-900">{day.label}</span>
                          <Badge variant="secondary">{dayMeals.length} refeições</Badge>
                        </button>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              addMeal(day.value);
                              setExpandedDays((prev) => new Set(prev).add(day.value));
                            }}
                          >
                            <Plus className="w-4 h-4 mr-1" />
                            Adicionar Refeição
                          </Button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="p-4 border-t border-gray-200 space-y-4">
                          {dayMeals.length === 0 ? (
                            <div className="text-center py-8 text-gray-500">
                              <UtensilsCrossed className="w-12 h-12 mx-auto mb-2 opacity-50" />
                              <p>Nenhuma refeição para este dia</p>
                            </div>
                          ) : (
                            dayMeals.map((meal, mealIndex) => {
                              const globalMealIndex = formData.meals.findIndex(
                                (m) => m === meal
                              );
                              const macros = calculateMealMacros(meal);

                              return (
                                <div
                                  key={globalMealIndex}
                                  className="border border-gray-200 rounded-lg p-4 bg-gray-50"
                                >
                                  <div className="flex items-start justify-between mb-3">
                                    <div className="flex-1 space-y-2">
                                      <Input
                                        placeholder="Nome da refeição"
                                        value={meal.name}
                                        onChange={(e) =>
                                          updateMeal(globalMealIndex, 'name', e.target.value)
                                        }
                                        className="font-semibold"
                                      />
                                      <Input
                                        type="time"
                                        placeholder="Horário"
                                        value={meal.time || ''}
                                        onChange={(e) =>
                                          updateMeal(globalMealIndex, 'time', e.target.value)
                                        }
                                      />
                                    </div>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => removeMeal(globalMealIndex)}
                                      className="text-red-600 hover:text-red-700"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </Button>
                                  </div>

                                  {/* Busca de alimentos */}
                                  <div className="relative mb-3">
                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                                    <Input
                                      placeholder="Buscar alimento..."
                                      value={
                                        activeSearchMealIndex === globalMealIndex &&
                                        activeSearchDay === day.value
                                          ? searchQuery
                                          : ''
                                      }
                                      onChange={(e) => {
                                        setSearchQuery(e.target.value);
                                        setActiveSearchMealIndex(globalMealIndex);
                                        setActiveSearchDay(day.value);
                                      }}
                                      className="pl-10"
                                    />
                                    {activeSearchMealIndex === globalMealIndex &&
                                      activeSearchDay === day.value &&
                                      searchQuery && (
                                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                                          {searchFoods(searchQuery).map((food) => (
                                            <button
                                              key={food.id}
                                              type="button"
                                              onClick={() => addFoodToMeal(globalMealIndex, food, day.value)}
                                              className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center justify-between"
                                            >
                                              <span className="font-medium">{food.name}</span>
                                              <span className="text-sm text-gray-500">
                                                {food.caloriesPer100g} kcal/100g
                                              </span>
                                            </button>
                                          ))}
                                          {searchFoods(searchQuery).length === 0 && (
                                            <div className="px-4 py-2 text-sm text-gray-500">
                                              Nenhum alimento encontrado
                                            </div>
                                          )}
                                        </div>
                                      )}
                                  </div>

                                  {/* Botão Customizado */}
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      const customName = prompt('Digite o nome do alimento customizado:');
                                      if (customName) {
                                        addCustomFoodToMeal(globalMealIndex, customName, day.value);
                                      }
                                    }}
                                    className="mb-3"
                                  >
                                    <Plus className="w-4 h-4 mr-1" />
                                    Adicionar Customizado
                                  </Button>

                                  {/* Lista de alimentos */}
                                  <div className="space-y-2">
                                    {meal.foods.map((mealFood, foodIndex) => (
                                      <div
                                        key={foodIndex}
                                        className="flex items-center gap-2 p-2 bg-white rounded border border-gray-200"
                                      >
                                        <div className="flex-1">
                                          <span className="font-medium text-gray-900">
                                            {mealFood.isCustom
                                              ? mealFood.customName
                                              : mealFood.food?.name}
                                          </span>
                                          {mealFood.isCustom && (
                                            <Badge variant="outline" className="ml-2 text-xs">
                                              Customizado
                                            </Badge>
                                          )}
                                        </div>
                                        {!mealFood.isCustom && (
                                          <Input
                                            type="number"
                                            placeholder="Quantidade (g)"
                                            value={mealFood.quantityInGrams || ''}
                                            onChange={(e) =>
                                              updateMealFoodQuantity(
                                                globalMealIndex,
                                                foodIndex,
                                                Number(e.target.value)
                                              )
                                            }
                                            className="w-24"
                                            min="0"
                                          />
                                        )}
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="sm"
                                          onClick={() =>
                                            removeFoodFromMeal(globalMealIndex, foodIndex)
                                          }
                                          className="text-red-600 hover:text-red-700"
                                        >
                                          <X className="w-4 h-4" />
                                        </Button>
                                      </div>
                                    ))}
                                  </div>

                                  {/* Resumo de macros */}
                                  {meal.foods.length > 0 && !meal.foods.every(f => f.isCustom) && (
                                    <div className="mt-3 p-3 bg-blue-50 rounded border border-blue-200">
                                      <div className="text-sm font-medium text-blue-900 mb-1">
                                        Total da Refeição:
                                      </div>
                                      <div className="text-xs text-blue-700">
                                        {Math.round(macros.calories)} kcal | P:{' '}
                                        {Math.round(macros.proteins)}g | C:{' '}
                                        {Math.round(macros.carbs)}g | G: {Math.round(macros.fats)}g
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Botões de Ação */}
          <div className="flex items-center justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Salvando...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Salvar Alterações
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

