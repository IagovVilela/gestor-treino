'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Calendar, UtensilsCrossed, Target } from 'lucide-react';
import { HomeButton } from '@/components/navigation/HomeButton';

interface MealFood {
  id: string;
  quantityInGrams: number;
  food: {
    id: string;
    name: string;
    caloriesPer100g: number;
    carbsPer100g: number;
    proteinsPer100g: number;
    fatsPer100g: number;
  };
}

interface Meal {
  id: string;
  name: string;
  mealOrder: number;
  time?: string;
  dayOfWeek?: string;
  mealFoods: MealFood[];
}

interface PlanDay {
  id: string;
  dayOfWeek: string;
  dailyCalories: number;
  dailyCarbs: number;
  dailyProteins: number;
  dailyFats: number;
}

interface NutritionPlan {
  id: string;
  name?: string;
  startDate: string;
  endDate?: string;
  isActive: boolean;
  planDays: PlanDay[];
  meals: Meal[];
}

const DAYS_OF_WEEK = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
];

const DAY_NAMES: Record<string, string> = {
  MONDAY: 'Segunda-feira',
  TUESDAY: 'Terça-feira',
  WEDNESDAY: 'Quarta-feira',
  THURSDAY: 'Quinta-feira',
  FRIDAY: 'Sexta-feira',
  SATURDAY: 'Sábado',
  SUNDAY: 'Domingo',
};

export default function MyNutritionPlanPage() {
  const router = useRouter();
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [plan, setPlan] = useState<NutritionPlan | null>(null);
  const [loading, setLoading] = useState(true);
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

    fetchPlan();
  }, [isAuthenticated, user, isHydrated, router]);

  const fetchPlan = async () => {
    try {
      setLoading(true);
      setError(null);

      // Usar userId diretamente (o endpoint espera userId, não Student.id)
      const userId = user?.id;

      // Buscar plano ativo
      const response = await api.get(`/nutrition-plans/active/${userId}`);
      const data = response.data?.data || response.data;
      setPlan(data);
    } catch (err: any) {
      // 404 significa que não há plano ativo - isso é normal, não é erro crítico
      if (err.response?.status === 404) {
        setPlan(null);
        setError('Nenhum plano nutricional ativo encontrado. Entre em contato com seu personal trainer.');
      } else {
        console.error('Erro ao buscar plano:', err);
        setError(err.response?.data?.message || 'Erro ao carregar plano nutricional');
      }
    } finally {
      setLoading(false);
    }
  };

  const calculateMealMacros = (meal: Meal) => {
    let calories = 0;
    let carbs = 0;
    let proteins = 0;
    let fats = 0;

    meal.mealFoods.forEach((mealFood) => {
      const multiplier = mealFood.quantityInGrams / 100;
      calories += mealFood.food.caloriesPer100g * multiplier;
      carbs += mealFood.food.carbsPer100g * multiplier;
      proteins += mealFood.food.proteinsPer100g * multiplier;
      fats += mealFood.food.fatsPer100g * multiplier;
    });

    return { calories, carbs, proteins, fats };
  };

  const getMealsForDay = (dayOfWeek: string) => {
    if (!plan) return [];
    return plan.meals.filter(
      (meal) => !meal.dayOfWeek || meal.dayOfWeek === dayOfWeek
    );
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

  if (error && !plan) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Button variant="outline" onClick={() => router.back()} className="mb-6">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar
          </Button>
          <Card>
            <CardContent className="p-8 text-center">
              <p className="text-gray-900">{error}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!plan) {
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
            </div>
          </div>
          <div className="mt-4">
            <h1 className="text-3xl font-bold text-gray-900">
              {plan.name || 'Meu Plano Nutricional'}
            </h1>
            <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                <span>
                  Início: {new Date(plan.startDate).toLocaleDateString('pt-BR')}
                </span>
              </div>
              {plan.endDate && (
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  <span>
                    Término: {new Date(plan.endDate).toLocaleDateString('pt-BR')}
                  </span>
                </div>
              )}
              <Badge variant={plan.isActive ? 'default' : 'secondary'}>
                {plan.isActive ? 'Ativo' : 'Inativo'}
              </Badge>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Metas por Dia da Semana */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Metas por Dia da Semana</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {plan.planDays.map((day) => (
              <Card key={day.id}>
                <CardHeader>
                  <CardTitle className="text-lg">
                    {DAY_NAMES[day.dayOfWeek] || day.dayOfWeek}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Calorias:</span>
                      <span className="font-medium">{Math.round(day.dailyCalories)} kcal</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Carboidratos:</span>
                      <span className="font-medium">{Math.round(day.dailyCarbs)}g</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Proteínas:</span>
                      <span className="font-medium">{Math.round(day.dailyProteins)}g</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Gorduras:</span>
                      <span className="font-medium">{Math.round(day.dailyFats)}g</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Refeições por Dia */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Refeições</h2>
          <div className="space-y-6">
            {DAYS_OF_WEEK.map((dayOfWeek) => {
              const dayMeals = getMealsForDay(dayOfWeek);
              const dayPlan = plan.planDays.find((d) => d.dayOfWeek === dayOfWeek);

              if (dayMeals.length === 0 && !dayPlan) return null;

              return (
                <Card key={dayOfWeek}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Target className="w-5 h-5" />
                      {DAY_NAMES[dayOfWeek] || dayOfWeek}
                    </CardTitle>
                    {dayPlan && (
                      <CardDescription>
                        Meta: {Math.round(dayPlan.dailyCalories)} kcal |{' '}
                        {Math.round(dayPlan.dailyCarbs)}g carbs |{' '}
                        {Math.round(dayPlan.dailyProteins)}g prot |{' '}
                        {Math.round(dayPlan.dailyFats)}g gord
                      </CardDescription>
                    )}
                  </CardHeader>
                  <CardContent>
                    {dayMeals.length === 0 ? (
                      <p className="text-gray-500 text-sm">
                        Nenhuma refeição específica para este dia.
                      </p>
                    ) : (
                      <div className="space-y-4">
                        {dayMeals
                          .sort((a, b) => a.mealOrder - b.mealOrder)
                          .map((meal) => {
                            const macros = calculateMealMacros(meal);
                            return (
                              <div
                                key={meal.id}
                                className="border border-gray-200 rounded-lg p-4"
                              >
                                <div className="flex items-center justify-between mb-3">
                                  <div>
                                    <h4 className="font-semibold text-gray-900">
                                      {meal.name}
                                    </h4>
                                    {meal.time && (
                                      <p className="text-sm text-gray-500">
                                        Horário: {meal.time}
                                      </p>
                                    )}
                                  </div>
                                  <div className="text-right text-sm">
                                    <div className="font-medium text-gray-900">
                                      {Math.round(macros.calories)} kcal
                                    </div>
                                    <div className="text-gray-600">
                                      {Math.round(macros.carbs)}C / {Math.round(macros.proteins)}P /{' '}
                                      {Math.round(macros.fats)}G
                                    </div>
                                  </div>
                                </div>
                                <div className="space-y-2">
                                  {meal.mealFoods.map((mealFood) => (
                                    <div
                                      key={mealFood.id}
                                      className="flex items-center justify-between text-sm bg-gray-50 p-2 rounded"
                                    >
                                      <span className="text-gray-900">
                                        {mealFood.food.name}
                                      </span>
                                      <span className="text-gray-600">
                                        {mealFood.quantityInGrams}g
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}




