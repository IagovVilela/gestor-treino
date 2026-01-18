'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  UtensilsCrossed,
  Calendar,
  Plus,
  Eye,
  Edit,
  Trash2,
  Search,
  Filter,
  Users,
  Target,
  AlertCircle,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { HomeButton } from '@/components/navigation/HomeButton';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface Student {
  id: string;
  userId: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

interface NutritionPlan {
  id: string;
  name?: string;
  studentId: string;
  isActive: boolean;
  startDate: string;
  endDate?: string;
  createdAt: string;
  student: {
    userId: string;
    user: {
      id: string;
      name: string;
      email: string;
    };
  };
  planDays: Array<{
    id: string;
    dayOfWeek: string;
    dailyCalories: number;
    dailyCarbs: number;
    dailyProteins: number;
    dailyFats: number;
  }>;
  meals: Array<{
    id: string;
    name: string;
    mealOrder: number;
    time?: string;
    dayOfWeek?: string;
    mealFoods: Array<{
      id: string;
      quantityInGrams: number;
      food: {
        id: string;
        name: string;
      };
    }>;
  }>;
}

const DAY_NAMES: Record<string, string> = {
  MONDAY: 'Segunda-feira',
  TUESDAY: 'Terça-feira',
  WEDNESDAY: 'Quarta-feira',
  THURSDAY: 'Quinta-feira',
  FRIDAY: 'Sexta-feira',
  SATURDAY: 'Sábado',
  SUNDAY: 'Domingo',
};

export default function NutritionPlansPage() {
  const router = useRouter();
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [plans, setPlans] = useState<NutritionPlan[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStudent, setFilterStudent] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [planToDelete, setPlanToDelete] = useState<NutritionPlan | null>(null);
  const [deleting, setDeleting] = useState(false);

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

    fetchData();
  }, [isAuthenticated, user, isHydrated, router]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Buscar planos
      const plansResponse = await api.get('/nutrition-plans');
      const plansData = plansResponse.data?.data || plansResponse.data || [];
      setPlans(Array.isArray(plansData) ? plansData : []);

      // Buscar alunos
      const studentsResponse = await api.get('/students');
      const studentsData = studentsResponse.data?.data || studentsResponse.data || [];
      setStudents(Array.isArray(studentsData) ? studentsData : []);
    } catch (err: any) {
      console.error('Erro ao buscar dados:', err);
      setError(err.response?.data?.message || 'Erro ao carregar planos nutricionais');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!planToDelete) return;

    try {
      setDeleting(true);
      await api.delete(`/nutrition-plans/${planToDelete.id}`);
      await fetchData();
      setDeleteDialogOpen(false);
      setPlanToDelete(null);
    } catch (err: any) {
      console.error('Erro ao deletar plano:', err);
      setError(err.response?.data?.message || 'Erro ao deletar plano');
    } finally {
      setDeleting(false);
    }
  };

  const openDeleteDialog = (plan: NutritionPlan) => {
    setPlanToDelete(plan);
    setDeleteDialogOpen(true);
  };

  const filteredPlans = plans.filter((plan) => {
    // Filtro por busca (nome do plano ou aluno)
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      const planName = (plan.name || '').toLowerCase();
      const studentName = plan.student.user.name.toLowerCase();
      const studentEmail = plan.student.user.email.toLowerCase();
      
      if (
        !planName.includes(searchLower) &&
        !studentName.includes(searchLower) &&
        !studentEmail.includes(searchLower)
      ) {
        return false;
      }
    }

    // Filtro por aluno
    if (filterStudent !== 'all') {
      // Aluno específico
      const student = students.find((s) => s.id === filterStudent);
      if (!student || plan.student.userId !== student.userId) {
        return false;
      }
    }

    // Filtro por status
    if (filterStatus !== 'all') {
      if (filterStatus === 'active' && !plan.isActive) return false;
      if (filterStatus === 'inactive' && plan.isActive) return false;
    }

    return true;
  });

  const getTotalMeals = (plan: NutritionPlan) => {
    return plan.meals.length;
  };

  const getTotalDays = (plan: NutritionPlan) => {
    return plan.planDays.length;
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
                <h1 className="text-3xl font-bold text-gray-900">Planos Nutricionais</h1>
                <p className="text-gray-600 mt-1">Gerencie os planos nutricionais dos seus alunos</p>
              </div>
            </div>
            <Button onClick={() => router.push('/nutrition/plans/create')}>
              <Plus className="w-4 h-4 mr-2" />
              Criar Novo Plano
            </Button>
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

        {/* Filtros */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Buscar por nome ou aluno..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={filterStudent} onValueChange={setFilterStudent}>
                <SelectTrigger>
                  <SelectValue placeholder="Filtrar por aluno" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os alunos</SelectItem>
                  {students.map((student) => (
                    <SelectItem key={student.id} value={student.id}>
                      {student.user.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="Filtrar por status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os status</SelectItem>
                  <SelectItem value="active">Apenas ativos</SelectItem>
                  <SelectItem value="inactive">Apenas inativos</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Estatísticas */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Total de Planos</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900">{plans.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Planos Ativos</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">
                {plans.filter((p) => p.isActive).length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Planos Inativos</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-600">
                {plans.filter((p) => !p.isActive).length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Alunos com Planos</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600">
                {new Set(plans.map((p) => p.student.userId)).size}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Lista de Planos */}
        {filteredPlans.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <UtensilsCrossed className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {plans.length === 0 ? 'Nenhum plano criado ainda' : 'Nenhum plano encontrado'}
              </h3>
              <p className="text-gray-600 mb-4">
                {plans.length === 0
                  ? 'Comece criando seu primeiro plano nutricional para um aluno.'
                  : 'Tente ajustar os filtros de busca.'}
              </p>
              {plans.length === 0 && (
                <Button onClick={() => router.push('/nutrition/plans/create')}>
                  <Plus className="w-4 h-4 mr-2" />
                  Criar Primeiro Plano
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredPlans.map((plan) => (
              <Card key={plan.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <CardTitle className="text-xl">
                          {plan.name || 'Plano Nutricional'}
                        </CardTitle>
                        <Badge variant={plan.isActive ? 'default' : 'secondary'}>
                          {plan.isActive ? (
                            <>
                              <CheckCircle2 className="w-3 h-3 mr-1" />
                              Ativo
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3 h-3 mr-1" />
                              Inativo
                            </>
                          )}
                        </Badge>
                      </div>
                      <div className="mt-2 text-sm text-gray-600">
                        <div className="flex items-center gap-4 flex-wrap">
                          <div className="flex items-center gap-2">
                            <Users className="w-4 h-4 text-gray-500" />
                            <span className="font-medium">{plan.student.user.name}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-gray-500" />
                            <span>
                              Início: {new Date(plan.startDate).toLocaleDateString('pt-BR')}
                            </span>
                          </div>
                          {plan.endDate && (
                            <div className="flex items-center gap-2">
                              <Calendar className="w-4 h-4 text-gray-500" />
                              <span>
                                Término: {new Date(plan.endDate).toLocaleDateString('pt-BR')}
                              </span>
                            </div>
                          )}
                          <div className="flex items-center gap-2">
                            <Target className="w-4 h-4 text-gray-500" />
                            <span>{getTotalDays(plan)} dias configurados</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <UtensilsCrossed className="w-4 h-4 text-gray-500" />
                            <span>{getTotalMeals(plan)} refeições</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => router.push(`/nutrition/plans/${plan.id}`)}
                      >
                        <Eye className="w-4 h-4 mr-2" />
                        Ver Detalhes
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => router.push(`/nutrition/plans/${plan.id}/edit`)}
                      >
                        <Edit className="w-4 h-4 mr-2" />
                        Editar
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openDeleteDialog(plan)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {plan.planDays.slice(0, 4).map((day) => (
                      <div
                        key={day.id}
                        className="p-3 bg-gray-50 rounded-lg border border-gray-200"
                      >
                        <div className="text-sm font-medium text-gray-900 mb-1">
                          {DAY_NAMES[day.dayOfWeek] || day.dayOfWeek}
                        </div>
                        <div className="text-xs text-gray-600">
                          {Math.round(day.dailyCalories)} kcal
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          P: {Math.round(day.dailyProteins)}g | C: {Math.round(day.dailyCarbs)}g
                        </div>
                      </div>
                    ))}
                    {plan.planDays.length > 4 && (
                      <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 flex items-center justify-center">
                        <span className="text-sm text-gray-600">
                          +{plan.planDays.length - 4} dias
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

      {/* Dialog de Confirmação de Exclusão */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir o plano nutricional{' '}
              <strong>{planToDelete?.name || 'Plano Nutricional'}</strong> do aluno{' '}
              <strong>{planToDelete?.student.user.name}</strong>?
              <br />
              <br />
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleting ? 'Excluindo...' : 'Excluir'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

