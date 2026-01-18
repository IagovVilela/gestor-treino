'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { NotificationsBell } from '@/components/notifications/NotificationsBell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCardSkeleton } from '@/components/loaders/StatCardSkeleton';
import { ChartSkeleton } from '@/components/loaders/ChartSkeleton';
import { CalendarSkeleton } from '@/components/loaders/CalendarSkeleton';
import { PageLoader } from '@/components/loaders/PageLoader';
import { 
  User, 
  Activity,
  TrendingUp, 
  Dumbbell,
  UtensilsCrossed,
  Target,
  BarChart3,
  MessageSquare,
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';


interface DashboardStats {
  workoutsToday: number;
  workoutsCompletedThisMonth: number;
  nutritionAdherenceLastWeek: number;
  weightEvolutionLastMonth: string;
  todayWorkoutName?: string;
  todayWorkoutId?: string;
  currentWeight?: number;
  weightGoal?: number;
  weightChartData?: Array<{ date: string; weight: number }>;
  adherenceChartData?: Array<{ date: string; adherence: number }>;
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [weeklyWorkouts, setWeeklyWorkouts] = useState<Record<string, any[]>>({});
  const [loadingWorkouts, setLoadingWorkouts] = useState(true);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    if (!isHydrated) return;

    if (!isAuthenticated || !user) {
      router.push('/login');
      return;
    }

    if (user.role === 'ADMIN') {
      router.push('/dashboard/admin');
    } else if (user.role === 'PERSONAL') {
      router.push('/dashboard/personal');
        } else {
          // Se for aluno, buscar treinos semanais e estatísticas
          fetchWeeklyWorkouts();
          fetchDashboardStats();
        }
      }, [isAuthenticated, user, isHydrated, router]);

  const fetchWeeklyWorkouts = async () => {
    try {
      setLoadingWorkouts(true);
      const response = await api.get('/workouts/weekly');
      const data = response.data?.data || response.data;
      setWeeklyWorkouts(data || {});
    } catch (error) {
      console.error('Erro ao buscar treinos semanais:', error);
      setWeeklyWorkouts({});
    } finally {
      setLoadingWorkouts(false);
    }
  };

  const fetchDashboardStats = async () => {
    try {
      setLoadingStats(true);
      const response = await api.get('/users/dashboard/stats');
      setDashboardStats(response.data?.data || response.data);
    } catch (error) {
      console.error('Erro ao buscar estatísticas do dashboard:', error);
      // Se der erro (ex: não é aluno), definir valores padrão
      setDashboardStats({
        workoutsToday: 0,
        workoutsCompletedThisMonth: 0,
        nutritionAdherenceLastWeek: 0,
        weightEvolutionLastMonth: '+0kg',
      });
    } finally {
      setLoadingStats(false);
    }
  };

  const dayNames = {
    MONDAY: 'Segunda-feira',
    TUESDAY: 'Terça-feira',
    WEDNESDAY: 'Quarta-feira',
    THURSDAY: 'Quinta-feira',
    FRIDAY: 'Sexta-feira',
    SATURDAY: 'Sábado',
    SUNDAY: 'Domingo',
  };

  const dayShortNames = {
    MONDAY: 'Seg',
    TUESDAY: 'Ter',
    WEDNESDAY: 'Qua',
    THURSDAY: 'Qui',
    FRIDAY: 'Sex',
    SATURDAY: 'Sáb',
    SUNDAY: 'Dom',
  };

  const getCurrentDay = () => {
    const today = new Date().getDay();
    const dayMap: Record<number, string> = {
      0: 'SUNDAY',
      1: 'MONDAY',
      2: 'TUESDAY',
      3: 'WEDNESDAY',
      4: 'THURSDAY',
      5: 'FRIDAY',
      6: 'SATURDAY',
    };
    return dayMap[today];
  };

  if (!isHydrated) {
    return <PageLoader />;
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  const stats = [
    {
      title: 'Treinos Hoje',
      value: loadingStats ? '...' : (dashboardStats?.workoutsToday || 0).toString(),
      icon: Dumbbell,
      description: 'Treinos agendados',
    },
    {
      title: 'Treinos Concluídos',
      value: loadingStats ? '...' : (dashboardStats?.workoutsCompletedThisMonth || 0).toString(),
      icon: Activity,
      description: 'Este mês',
    },
    {
      title: 'Aderência à Dieta',
      value: loadingStats ? '...' : `${Math.round(dashboardStats?.nutritionAdherenceLastWeek || 0)}%`,
      icon: UtensilsCrossed,
      description: 'Última semana',
    },
    {
      title: 'Evolução',
      value: loadingStats ? '...' : (dashboardStats?.weightEvolutionLastMonth || '+0kg'),
      icon: TrendingUp,
      description: 'Último mês',
    },
  ];

  const quickActions = [
    {
      title: 'Meu Perfil',
      description: 'Visualizar e editar informações pessoais',
      icon: User,
      href: '/profile',
    },
    {
      title: 'Perfil Físico',
      description: 'Gerenciar dados físicos e objetivos',
      icon: Target,
      href: '/profile/physical',
    },
    {
      title: 'Meus Treinos',
      description: 'Ver treinos e histórico',
      icon: Dumbbell,
      href: '/workouts',
    },
    {
      title: 'Minha Dieta',
      description: 'Plano nutricional e aderência',
      icon: UtensilsCrossed,
      href: '/nutrition',
    },
    {
      title: 'Biblioteca de Exercícios',
      description: 'Explorar exercícios disponíveis',
      icon: Dumbbell,
      href: '/exercises',
    },
    {
      title: 'Minha Evolução',
      description: 'Acompanhar progresso físico e cargas',
      icon: BarChart3,
      href: '/evolution',
    },
    {
      title: 'Mensagens',
      description: 'Conversar com seu personal trainer',
      icon: MessageSquare,
      href: '/chat',
    },
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Olá, {user.name}
              </h1>
              <p className="text-gray-600 mt-1">
                Bem-vindo ao seu painel de controle
              </p>
            </div>
            <div className="hidden md:flex items-center gap-4">
              <NotificationsBell />
              <Button
                variant="outline"
                onClick={() => router.push('/profile')}
              >
                <User className="w-4 h-4 mr-2" />
                Perfil
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {loadingStats ? (
            Array.from({ length: 4 }).map((_, index) => (
              <StatCardSkeleton key={index} />
            ))
          ) : (
            stats.map((stat, index) => (
              <motion.div
                key={stat.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1, type: 'spring', stiffness: 100 }}
                whileHover={{ y: -4, transition: { duration: 0.2 } }}
              >
                <Card className="bg-white border-gray-200 hover:border-gray-300 hover:shadow-lg transition-all duration-300 cursor-pointer">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">
                          {stat.title}
                        </p>
                        <motion.p 
                          className="text-3xl font-bold text-gray-900"
                          initial={{ scale: 0.8 }}
                          animate={{ scale: 1 }}
                          transition={{ delay: index * 0.1 + 0.2, type: 'spring' }}
                        >
                          {stat.value}
                        </motion.p>
                        <p className="text-xs text-gray-500 mt-1">
                          {stat.description}
                        </p>
                      </div>
                      <motion.div 
                        className="p-3 rounded-lg bg-gray-100"
                        whileHover={{ rotate: [0, -10, 10, -10, 0], transition: { duration: 0.5 } }}
                      >
                        <stat.icon className="w-6 h-6 text-gray-700" />
                      </motion.div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))
          )}
        </div>

        {/* Card de Treino do Dia */}
        {dashboardStats?.todayWorkoutName && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mb-8"
          >
            <Card className="bg-gradient-to-r from-blue-50 to-blue-100 border-blue-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      Treino do Dia
                    </h3>
                    <p className="text-2xl font-bold text-gray-900 mb-1">
                      {dashboardStats.todayWorkoutName}
                    </p>
                    <p className="text-sm text-gray-600">
                      Pronto para começar seu treino de hoje!
                    </p>
                  </div>
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Button
                      onClick={() => router.push(`/workouts/${dashboardStats.todayWorkoutId}`)}
                      className="bg-blue-600 hover:bg-blue-700 shadow-lg hover:shadow-xl transition-all duration-300"
                      size="lg"
                    >
                      <motion.div
                        animate={{ rotate: [0, 10, -10, 0] }}
                        transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                      >
                        <Dumbbell className="w-5 h-5 mr-2" />
                      </motion.div>
                      Iniciar Treino
                    </Button>
                  </motion.div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Gráficos */}
        {loadingStats ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <ChartSkeleton />
            <ChartSkeleton />
          </div>
        ) : dashboardStats && (
          <motion.div 
            className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            {/* Gráfico de Evolução de Peso */}
            {dashboardStats.weightChartData && dashboardStats.weightChartData.length > 0 && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4, type: 'spring' }}
              >
                <Card className="hover:shadow-lg transition-shadow duration-300">
                  <CardHeader>
                    <CardTitle>Evolução de Peso</CardTitle>
                    <CardDescription>Últimos 30 dias</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={dashboardStats.weightChartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip 
                          contentStyle={{ 
                            borderRadius: '8px',
                            border: '1px solid #e5e7eb',
                            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                          }}
                        />
                        <Legend />
                        <Line 
                          type="monotone" 
                          dataKey="weight" 
                          stroke="#3b82f6" 
                          strokeWidth={2}
                          name="Peso (kg)"
                          dot={{ r: 4 }}
                          activeDot={{ r: 6 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* Gráfico de Aderência Nutricional */}
            {dashboardStats.adherenceChartData && dashboardStats.adherenceChartData.length > 0 && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5, type: 'spring' }}
              >
                <Card className="hover:shadow-lg transition-shadow duration-300">
                  <CardHeader>
                    <CardTitle>Aderência Nutricional</CardTitle>
                    <CardDescription>Últimos 30 dias</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={dashboardStats.adherenceChartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis domain={[0, 100]} />
                        <Tooltip 
                          contentStyle={{ 
                            borderRadius: '8px',
                            border: '1px solid #e5e7eb',
                            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                          }}
                        />
                        <Legend />
                        <Line 
                          type="monotone" 
                          dataKey="adherence" 
                          stroke="#10b981" 
                          strokeWidth={2}
                          name="Aderência (%)"
                          dot={{ r: 4 }}
                          activeDot={{ r: 6 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </motion.div>
        )}

        {/* Quick Actions */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            Ações Rápidas
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            {quickActions.map((action, index) => (
              <motion.div
                key={action.title}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Card
                  className="bg-white border-gray-200 cursor-pointer transition-all duration-200 hover:border-gray-300 hover:shadow-md group"
                  onClick={() => action.href !== '#' && router.push(action.href)}
                >
                  <CardContent className="p-6">
                    <div className="w-12 h-12 rounded-lg bg-gray-100 flex items-center justify-center mb-4 group-hover:bg-gray-200 transition-colors">
                      <action.icon className="w-6 h-6 text-gray-700" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {action.title}
                    </h3>
                    <p className="text-sm text-gray-600">
                      {action.description}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Calendário Semanal de Treinos */}
        <Card className="bg-white border-gray-200">
          <CardHeader>
            <CardTitle className="text-gray-900">Treinos da Semana</CardTitle>
            <CardDescription className="text-gray-600">
              Seus treinos organizados por dia da semana
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loadingWorkouts ? (
              <CalendarSkeleton />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-4">
                {Object.entries(dayNames).map(([dayKey, dayName]) => {
                  const workouts = weeklyWorkouts[dayKey] || [];
                  const isToday = getCurrentDay() === dayKey;
                  
                  return (
                    <motion.div
                      key={dayKey}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Object.keys(dayNames).indexOf(dayKey) * 0.05 }}
                    >
                      <motion.div
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        <Card
                          className={`bg-white border-gray-200 transition-all duration-300 ${
                            isToday
                              ? 'border-blue-500 bg-blue-50 shadow-md'
                              : 'hover:border-gray-300 hover:shadow-lg'
                          }`}
                        >
                        <CardHeader className="pb-3">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-sm font-semibold text-gray-900">
                              {dayShortNames[dayKey as keyof typeof dayShortNames]}
                            </CardTitle>
                            {isToday && (
                              <Badge className="bg-blue-500 text-white text-xs">
                                Hoje
                              </Badge>
                            )}
                          </div>
                          <CardDescription className="text-xs text-gray-500">
                            {dayName}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="pt-0">
                          {workouts.length === 0 ? (
                            <div className="text-center py-4">
                              <p className="text-xs text-gray-400">Sem treino</p>
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {workouts.map((workout, index) => (
                                <motion.div
                                  key={`${workout.workoutId}-${index}`}
                                  initial={{ opacity: 0, scale: 0.95 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  transition={{ delay: index * 0.05, type: 'spring' }}
                                  whileHover={{ scale: 1.02, y: -2 }}
                                  whileTap={{ scale: 0.98 }}
                                  className="p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer border border-gray-200 hover:border-gray-300 hover:shadow-md"
                                  onClick={() => router.push(`/workouts/${workout.workoutId}`)}
                                >
                                  <div className="flex items-start justify-between mb-2">
                                    <div className="flex-1 min-w-0">
                                      <p className="text-xs font-semibold text-gray-900 truncate">
                                        {workout.dayName}
                                      </p>
                                      <p className="text-xs text-gray-500 mt-1">
                                        {workout.exercisesCount} exercício{workout.exercisesCount !== 1 ? 's' : ''}
                                      </p>
                                    </div>
                                    <Dumbbell className="w-4 h-4 text-gray-400 flex-shrink-0 ml-2" />
                                  </div>
                                  {workout.exercises && workout.exercises.length > 0 && (
                                    <div className="mt-2 pt-2 border-t border-gray-200">
                                      <p className="text-xs text-gray-600 font-medium mb-1">
                                        Exercícios:
                                      </p>
                                      <div className="space-y-1">
                                        {workout.exercises.slice(0, 2).map((exercise: any) => (
                                          <p
                                            key={exercise.id}
                                            className="text-xs text-gray-500 truncate"
                                          >
                                            • {exercise.name}
                                          </p>
                                        ))}
                                        {workout.exercises.length > 2 && (
                                          <p className="text-xs text-gray-400">
                                            +{workout.exercises.length - 2} mais
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </motion.div>
                              ))}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                      </motion.div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
