'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Search, Plus, UtensilsCrossed } from 'lucide-react';
import { HomeButton } from '@/components/navigation/HomeButton';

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

export default function FoodsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [foods, setFoods] = useState<Food[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!isHydrated) return;

    if (!isAuthenticated || !user) {
      router.push('/login');
      return;
    }

    fetchFoods();
  }, [isAuthenticated, user, isHydrated, router, search]);

  const fetchFoods = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      params.append('limit', '50');

      const response = await api.get(`/foods?${params.toString()}`);
      const data = response.data?.data || response.data;
      setFoods(data.foods || []);
    } catch (error) {
      console.error('Erro ao buscar alimentos:', error);
    } finally {
      setLoading(false);
    }
  };

  const canCreate = user?.role === 'ADMIN' || user?.role === 'PERSONAL';

  if (!isHydrated || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <p className="text-gray-600">Carregando...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <HomeButton />
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Biblioteca de Alimentos</h1>
                <p className="text-gray-600 mt-1">Todos os valores são por 100g</p>
              </div>
            </div>
            {canCreate && (
              <Button onClick={() => router.push('/nutrition/foods/create')}>
                <Plus className="w-4 h-4 mr-2" />
                Adicionar Alimento
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Busca */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Buscar Alimento</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Digite o nome do alimento..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* Lista de Alimentos */}
        {foods.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <UtensilsCrossed className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">Nenhum alimento encontrado</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {foods.map((food) => (
              <Card key={food.id} className="hover:border-gray-300 transition-colors">
                <CardHeader>
                  <CardTitle className="text-lg">{food.name}</CardTitle>
                  <CardDescription>Valores por 100g</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Calorias:</span>
                      <span className="font-semibold text-gray-900">
                        {food.caloriesPer100g} kcal
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Carboidratos:</span>
                      <span className="font-medium text-gray-900">
                        {food.carbsPer100g}g
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Proteínas:</span>
                      <span className="font-medium text-gray-900">
                        {food.proteinsPer100g}g
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Gorduras:</span>
                      <span className="font-medium text-gray-900">
                        {food.fatsPer100g}g
                      </span>
                    </div>
                    {food.fibersPer100g !== undefined && food.fibersPer100g > 0 && (
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Fibras:</span>
                        <span className="font-medium text-gray-900">
                          {food.fibersPer100g}g
                        </span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}






