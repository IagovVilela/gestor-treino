'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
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
  ChevronRight
} from 'lucide-react';

interface Student {
  userId: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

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
  isCustom?: boolean; // Para alimentos customizados como "salada à vontade"
  customName?: string; // Nome do alimento customizado
}

interface Meal {
  name: string;
  mealOrder: number;
  time?: string;
  dayOfWeek?: string;
  foods: MealFood[];
}

interface PlanDay {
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

export default function CreateNutritionPlanPage() {
  const router = useRouter();
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [foods, setFoods] = useState<Food[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSearchMealIndex, setActiveSearchMealIndex] = useState<number | null>(null);
  const [activeSearchDay, setActiveSearchDay] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedDays, setExpandedDays] = useState<Set<string>>(new Set(['MONDAY'])); // Primeiro dia expandido por padrão

  const [formData, setFormData] = useState({
    name: '',
    studentId: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    planDays: DAYS_OF_WEEK.map(day => ({
      dayOfWeek: day.value,
      dailyCalories: 2000,
      dailyCarbs: 200,
      dailyProteins: 150,
      dailyFats: 65,
    })) as PlanDay[],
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

    fetchStudents();
  }, [isAuthenticated, user, isHydrated, router]);

  const fetchStudents = async () => {
    if (!user || (user.role !== 'PERSONAL' && user.role !== 'ADMIN')) {
      return;
    }

    try {
      const response = await api.get('/students');
      const data = response.data?.data || response.data;
      const studentsList = Array.isArray(data) ? data : [];
      setStudents(studentsList.map((student: any) => ({
        userId: student.userId || student.user?.id,
        user: {
          id: student.user?.id || student.userId,
          name: student.user?.name || '',
          email: student.user?.email || '',
        },
      })));
    } catch (err: any) {
      console.error('Erro ao buscar alunos:', err);
      if (err.response?.status !== 403) {
        setError('Erro ao carregar alunos');
      }
    }
  };

  const searchFoods = async (query: string) => {
    if (!query || query.length < 2) {
      setFoods([]);
      return;
    }

    try {
      const response = await api.get(`/foods/search?q=${encodeURIComponent(query)}`);
      const data = response.data?.data || response.data;
      setFoods(data.foods || data || []);
    } catch (err) {
      console.error('Erro ao buscar alimentos:', err);
      setFoods([]);
    }
  };

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery && activeSearchMealIndex !== null) {
        searchFoods(searchQuery);
      } else {
        setFoods([]);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchQuery, activeSearchMealIndex]);

  const calculateMealMacros = (meal: Meal) => {
    return meal.foods.reduce((acc, mealFood) => {
      if (mealFood.isCustom) return acc; // Alimentos customizados não contam nos macros
      
      const food = mealFood.food;
      if (!food) return acc;

      const multiplier = mealFood.quantityInGrams / 100;
      return {
        calories: acc.calories + (food.caloriesPer100g * multiplier),
        carbs: acc.carbs + (food.carbsPer100g * multiplier),
        proteins: acc.proteins + (food.proteinsPer100g * multiplier),
        fats: acc.fats + (food.fatsPer100g * multiplier),
      };
    }, { calories: 0, carbs: 0, proteins: 0, fats: 0 });
  };

  const updatePlanDay = (dayIndex: number, field: string, value: number) => {
    const newPlanDays = [...formData.planDays];
    newPlanDays[dayIndex] = { ...newPlanDays[dayIndex], [field]: value };
    setFormData({ ...formData, planDays: newPlanDays });
  };

  const addMeal = (dayOfWeek: string, mealName?: string, mealTime?: string) => {
    const mealsForDay = formData.meals.filter(m => m.dayOfWeek === dayOfWeek);
    const newMeal: Meal = {
      name: mealName || '',
      mealOrder: mealsForDay.length + 1,
      time: mealTime || '',
      dayOfWeek,
      foods: [],
    };
    setFormData({ ...formData, meals: [...formData.meals, newMeal] });
    // Expandir o dia quando adicionar uma refeição
    setExpandedDays(new Set([...expandedDays, dayOfWeek]));
  };

  const removeMeal = (index: number) => {
    setFormData({
      ...formData,
      meals: formData.meals.filter((_, i) => i !== index),
    });
  };

  const updateMeal = (index: number, field: string, value: any) => {
    const newMeals = [...formData.meals];
    newMeals[index] = { ...newMeals[index], [field]: value };
    setFormData({ ...formData, meals: newMeals });
  };

  const addFoodToMeal = async (mealIndex: number, food: Food) => {
    const newMeals = [...formData.meals];
    const mealFood: MealFood = {
      foodId: food.id,
      quantityInGrams: 100,
      food,
      isCustom: false,
    };
    newMeals[mealIndex].foods = [...newMeals[mealIndex].foods, mealFood];
    setFormData({ ...formData, meals: newMeals });
    setSearchQuery('');
    setFoods([]);
    setActiveSearchMealIndex(null);
    setActiveSearchDay(null);
  };

  const addCustomFoodToMeal = async (mealIndex: number, customName: string) => {
    try {
      // Primeiro, buscar se já existe um alimento com esse nome
      const searchResponse = await api.get(`/foods/search?q=${encodeURIComponent(customName)}`);
      const searchData = searchResponse.data?.data || searchResponse.data;
      const existingFoods = searchData.foods || searchData || [];
      
      let customFood: Food;
      
      // Verificar se já existe um alimento com esse nome exato e macros zerados (alimento customizado)
      const existingCustom = existingFoods.find((f: Food) => 
        f.name.toLowerCase() === customName.toLowerCase() && 
        f.caloriesPer100g === 0 && 
        f.carbsPer100g === 0 && 
        f.proteinsPer100g === 0 && 
        f.fatsPer100g === 0
      );
      
      if (existingCustom) {
        customFood = existingCustom;
      } else {
        // Criar alimento customizado no banco com macros zerados
        const customFoodResponse = await api.post('/foods', {
          name: customName,
          caloriesPer100g: 0,
          carbsPer100g: 0,
          proteinsPer100g: 0,
          fatsPer100g: 0,
          fibersPer100g: 0,
        });
        
        customFood = customFoodResponse.data?.data || customFoodResponse.data;
      }
      
      const newMeals = [...formData.meals];
      const mealFood: MealFood = {
        foodId: customFood.id,
        quantityInGrams: 0, // 0 para alimentos customizados (quantidade livre)
        food: customFood,
        isCustom: true,
        customName: customName,
      };
      newMeals[mealIndex].foods = [...newMeals[mealIndex].foods, mealFood];
      setFormData({ ...formData, meals: newMeals });
      setSearchQuery('');
      setActiveSearchMealIndex(null);
      setActiveSearchDay(null);
    } catch (err: any) {
      console.error('Erro ao criar alimento customizado:', err);
      alert(err.response?.data?.message || 'Erro ao criar alimento customizado. Tente novamente.');
    }
  };

  const copyMealsToDay = (sourceDay: string, targetDay: string) => {
    const sourceMeals = formData.meals.filter(m => m.dayOfWeek === sourceDay);
    const newMeals = sourceMeals.map(meal => ({
      ...meal,
      dayOfWeek: targetDay,
    }));
    setFormData({ ...formData, meals: [...formData.meals, ...newMeals] });
    setExpandedDays(new Set([...expandedDays, targetDay]));
  };

  const removeFoodFromMeal = (mealIndex: number, foodIndex: number) => {
    const newMeals = [...formData.meals];
    newMeals[mealIndex].foods = newMeals[mealIndex].foods.filter((_, i) => i !== foodIndex);
    setFormData({ ...formData, meals: newMeals });
  };

  const updateMealFoodQuantity = (mealIndex: number, foodIndex: number, quantity: number) => {
    const newMeals = [...formData.meals];
    newMeals[mealIndex].foods[foodIndex].quantityInGrams = quantity;
    setFormData({ ...formData, meals: newMeals });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (!formData.studentId) {
      setError('Selecione um aluno');
      setLoading(false);
      return;
    }

    if (formData.planDays.length === 0) {
      setError('Adicione pelo menos um dia da semana');
      setLoading(false);
      return;
    }

    try {
      const payload = {
        name: formData.name || undefined,
        studentId: formData.studentId,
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
            quantityInGrams: f.quantityInGrams, // 0 para alimentos customizados (quantidade livre)
          })),
        })).filter(meal => meal.foods.length > 0 || meal.name) : undefined, // Só enviar refeições com alimentos ou com nome
      };

      await api.post('/nutrition-plans', payload);
      router.push('/dashboard/personal');
    } catch (err: any) {
      console.error('Erro ao criar plano:', err);
      setError(err.response?.data?.message || 'Erro ao criar plano nutricional');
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
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Criar Plano Nutricional</h1>
                <p className="text-gray-600 mt-1">Configure as metas e refeições para seu aluno</p>
              </div>
            </div>
            <Button variant="outline" onClick={() => router.push('/dashboard/personal')}>
              Cancelar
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
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">
                  Aluno *
                </label>
                <select
                  className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                  value={formData.studentId}
                  onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
                  required
                >
                  <option value="">Selecione um aluno</option>
                  {students.map((student) => (
                    <option key={student.userId} value={student.userId}>
                      {student.user.name} ({student.user.email})
                    </option>
                  ))}
                </select>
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
              <div className="space-y-4">
                {formData.planDays.map((day, index) => {
                  const dayLabel = DAYS_OF_WEEK.find(d => d.value === day.dayOfWeek)?.label || day.dayOfWeek;
                  return (
                    <div key={day.dayOfWeek} className="p-4 border border-gray-200 rounded-lg">
                      <h3 className="font-medium text-gray-900 mb-3">{dayLabel}</h3>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">Calorias (kcal)</label>
                          <Input
                            type="number"
                            min="0"
                            value={day.dailyCalories}
                            onChange={(e) => updatePlanDay(index, 'dailyCalories', Number(e.target.value))}
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">Carboidratos (g)</label>
                          <Input
                            type="number"
                            min="0"
                            value={day.dailyCarbs}
                            onChange={(e) => updatePlanDay(index, 'dailyCarbs', Number(e.target.value))}
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">Proteínas (g)</label>
                          <Input
                            type="number"
                            min="0"
                            value={day.dailyProteins}
                            onChange={(e) => updatePlanDay(index, 'dailyProteins', Number(e.target.value))}
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">Gorduras (g)</label>
                          <Input
                            type="number"
                            min="0"
                            value={day.dailyFats}
                            onChange={(e) => updatePlanDay(index, 'dailyFats', Number(e.target.value))}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Refeições por Dia da Semana */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Refeições Prescritas (Opcional)</CardTitle>
                <p className="text-sm text-gray-600">
                  Monte refeições específicas para cada dia da semana
                </p>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {DAYS_OF_WEEK.map((day) => {
                  const dayMeals = formData.meals.filter(m => m.dayOfWeek === day.value);
                  const isExpanded = expandedDays.has(day.value);
                  const dayMacros = formData.planDays.find(pd => pd.dayOfWeek === day.value);

                  return (
                    <div key={day.value} className="border border-gray-200 rounded-lg overflow-hidden">
                      {/* Header do Dia */}
                      <div 
                        className="bg-gray-50 p-4 cursor-pointer hover:bg-gray-100 transition-colors"
                        onClick={() => {
                          const newExpanded = new Set(expandedDays);
                          if (isExpanded) {
                            newExpanded.delete(day.value);
                          } else {
                            newExpanded.add(day.value);
                          }
                          setExpandedDays(newExpanded);
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <h3 className="font-semibold text-gray-900">{day.label}</h3>
                            {dayMeals.length > 0 && (
                              <Badge variant="outline" className="bg-blue-50 text-blue-700">
                                {dayMeals.length} {dayMeals.length === 1 ? 'refeição' : 'refeições'}
                              </Badge>
                            )}
                            {dayMacros && (
                              <span className="text-xs text-gray-600">
                                Meta: {dayMacros.dailyCalories} kcal
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            {dayMeals.length > 0 && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  // Copiar refeições para todos os outros dias
                                  DAYS_OF_WEEK.forEach(otherDay => {
                                    if (otherDay.value !== day.value) {
                                      copyMealsToDay(day.value, otherDay.value);
                                    }
                                  });
                                }}
                                className="text-xs"
                              >
                                Copiar para todos os dias
                              </Button>
                            )}
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                addMeal(day.value);
                              }}
                            >
                              <Plus className="w-4 h-4 mr-1" />
                              Adicionar Refeição
                            </Button>
                            <ChevronRight 
                              className={`w-5 h-5 text-gray-400 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Conteúdo Expandido */}
                      {isExpanded && (
                        <div className="p-4 space-y-4">
                          {dayMeals.length === 0 ? (
                            <div className="text-center py-8 text-gray-500">
                              <UtensilsCrossed className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                              <p className="text-sm">Nenhuma refeição adicionada para {day.label.toLowerCase()}</p>
                              <p className="text-xs mt-1">Clique em "Adicionar Refeição" para começar</p>
                            </div>
                          ) : (
                            dayMeals
                              .sort((a, b) => a.mealOrder - b.mealOrder)
                              .map((meal, mealIndex) => {
                                const globalMealIndex = formData.meals.findIndex(m => m === meal);
                                const mealMacros = calculateMealMacros(meal);
                                
                                return (
                                  <div key={globalMealIndex} className="border border-gray-200 rounded-lg p-4 bg-white">
                                    {/* Header da Refeição */}
                                    <div className="flex items-start justify-between mb-3">
                                      <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-3">
                                        <div>
                                          <label className="block text-xs text-gray-600 mb-1">Nome da Refeição *</label>
                                          <Input
                                            value={meal.name}
                                            onChange={(e) => updateMeal(globalMealIndex, 'name', e.target.value)}
                                            placeholder="Ex: Café da Manhã"
                                            required
                                          />
                                        </div>
                                        <div>
                                          <label className="block text-xs text-gray-600 mb-1">Horário</label>
                                          <Input
                                            type="time"
                                            value={meal.time || ''}
                                            onChange={(e) => updateMeal(globalMealIndex, 'time', e.target.value)}
                                          />
                                        </div>
                                        <div>
                                          <label className="block text-xs text-gray-600 mb-1">Ordem</label>
                                          <Input
                                            type="number"
                                            min="1"
                                            value={meal.mealOrder}
                                            onChange={(e) => updateMeal(globalMealIndex, 'mealOrder', Number(e.target.value))}
                                          />
                                        </div>
                                      </div>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => removeMeal(globalMealIndex)}
                                        className="ml-2"
                                      >
                                        <Trash2 className="w-4 h-4 text-red-600" />
                                      </Button>
                                    </div>

                                    {/* Resumo de Macros da Refeição */}
                                    {meal.foods.length > 0 && (
                                      <div className="mb-3 p-2 bg-blue-50 rounded border border-blue-200">
                                        <div className="flex items-center justify-between text-xs">
                                          <span className="font-medium text-blue-900">Total da Refeição:</span>
                                          <div className="flex gap-3 text-blue-700">
                                            <span>{mealMacros.calories.toFixed(0)} kcal</span>
                                            <span>C: {mealMacros.carbs.toFixed(1)}g</span>
                                            <span>P: {mealMacros.proteins.toFixed(1)}g</span>
                                            <span>G: {mealMacros.fats.toFixed(1)}g</span>
                                          </div>
                                        </div>
                                      </div>
                                    )}

                                    {/* Buscar e Adicionar Alimentos */}
                                    <div className="mb-3">
                                      <div className="relative">
                                        <div className="flex gap-2">
                                          <div className="flex-1 relative">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                            <Input
                                              type="text"
                                              placeholder="Buscar alimento (ex: arroz, frango)..."
                                              value={activeSearchMealIndex === globalMealIndex ? searchQuery : ''}
                                              onChange={(e) => {
                                                setSearchQuery(e.target.value);
                                                setActiveSearchMealIndex(globalMealIndex);
                                                setActiveSearchDay(day.value);
                                              }}
                                              onFocus={() => {
                                                setActiveSearchMealIndex(globalMealIndex);
                                                setActiveSearchDay(day.value);
                                                if (searchQuery) searchFoods(searchQuery);
                                              }}
                                              className="pl-10"
                                            />
                                            {foods.length > 0 && activeSearchMealIndex === globalMealIndex && (
                                              <div className="absolute z-20 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                                                {foods.map((food) => (
                                                  <button
                                                    key={food.id}
                                                    type="button"
                                                    onClick={() => addFoodToMeal(globalMealIndex, food)}
                                                    className="w-full text-left p-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0 transition-colors"
                                                  >
                                                    <div className="font-medium text-gray-900 text-sm">{food.name}</div>
                                                    <div className="text-xs text-gray-600 mt-1">
                                                      {food.caloriesPer100g} kcal / 100g • 
                                                      C: {food.carbsPer100g}g • P: {food.proteinsPer100g}g • G: {food.fatsPer100g}g
                                                    </div>
                                                  </button>
                                                ))}
                                              </div>
                                            )}
                                          </div>
                                          <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => {
                                              const customName = prompt('Nome do alimento customizado (ex: Salada à vontade):');
                                              if (customName && customName.trim()) {
                                                addCustomFoodToMeal(globalMealIndex, customName.trim());
                                              }
                                            }}
                                          >
                                            <Plus className="w-4 h-4 mr-1" />
                                            Customizado
                                          </Button>
                                        </div>
                                      </div>
                                    </div>

                                    {/* Alimentos da Refeição */}
                                    {meal.foods.length > 0 && (
                                      <div className="space-y-2">
                                        {meal.foods.map((mealFood, foodIndex) => {
                                          // Alimento customizado
                                          if (mealFood.isCustom && mealFood.customName) {
                                            return (
                                              <div
                                                key={foodIndex}
                                                className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200"
                                              >
                                                <div className="flex-1">
                                                  <div className="font-medium text-gray-900 text-sm flex items-center gap-2">
                                                    {mealFood.customName}
                                                    <Badge variant="outline" className="bg-green-100 text-green-700 text-xs">
                                                      Customizado
                                                    </Badge>
                                                  </div>
                                                  <div className="text-xs text-gray-600 mt-1">
                                                    Quantidade livre
                                                  </div>
                                                </div>
                                                <Button
                                                  type="button"
                                                  variant="ghost"
                                                  size="sm"
                                                  onClick={() => removeFoodFromMeal(globalMealIndex, foodIndex)}
                                                >
                                                  <X className="w-4 h-4" />
                                                </Button>
                                              </div>
                                            );
                                          }

                                          // Alimento normal
                                          const food = mealFood.food;
                                          if (!food) return null;

                                          const calories = (food.caloriesPer100g * mealFood.quantityInGrams) / 100;
                                          const carbs = (food.carbsPer100g * mealFood.quantityInGrams) / 100;
                                          const proteins = (food.proteinsPer100g * mealFood.quantityInGrams) / 100;
                                          const fats = (food.fatsPer100g * mealFood.quantityInGrams) / 100;

                                          return (
                                            <div
                                              key={foodIndex}
                                              className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors"
                                            >
                                              <div className="flex-1">
                                                <div className="font-medium text-gray-900 text-sm">{food.name}</div>
                                                <div className="text-xs text-gray-600 mt-1">
                                                  {mealFood.quantityInGrams}g • {calories.toFixed(0)} kcal • 
                                                  C: {carbs.toFixed(1)}g • P: {proteins.toFixed(1)}g • G: {fats.toFixed(1)}g
                                                </div>
                                              </div>
                                              <div className="flex items-center gap-2">
                                                <Input
                                                  type="number"
                                                  min="1"
                                                  step="1"
                                                  value={mealFood.quantityInGrams}
                                                  onChange={(e) => updateMealFoodQuantity(globalMealIndex, foodIndex, Number(e.target.value))}
                                                  className="w-24"
                                                />
                                                <span className="text-xs text-gray-600 whitespace-nowrap">g</span>
                                                <Button
                                                  type="button"
                                                  variant="ghost"
                                                  size="sm"
                                                  onClick={() => removeFoodFromMeal(globalMealIndex, foodIndex)}
                                                >
                                                  <X className="w-4 h-4 text-red-600" />
                                                </Button>
                                              </div>
                                            </div>
                                          );
                                        })}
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
          <div className="flex justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push('/dashboard/personal')}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              <Save className="w-4 h-4 mr-2" />
              {loading ? 'Criando...' : 'Criar Plano'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}


