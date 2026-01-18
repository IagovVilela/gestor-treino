'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import api from '@/lib/axios';
import { connectSocket, disconnectSocket } from '@/lib/socket';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  readAt?: string;
  createdAt: string;
}

export function NotificationsBell() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchUnreadCount();
    fetchNotifications(true, 10); // Buscar apenas não lidas, limit 10

    // Conectar ao WebSocket para notificações
    const token = localStorage.getItem('token');
    if (token) {
      const socket = connectSocket(token);
      
      // Escutar novas notificações
      socket.on('newNotification', (notification: any) => {
        // Validar notificação antes de adicionar
        if (notification && typeof notification === 'object' && notification.id && notification.title && notification.message) {
          const validNotification: Notification = {
            id: String(notification.id),
            type: String(notification.type || 'SYSTEM'),
            title: String(notification.title || ''),
            message: String(notification.message || ''),
            readAt: notification.readAt ? String(notification.readAt) : undefined,
            createdAt: String(notification.createdAt || new Date().toISOString()),
          };
          setNotifications((prev) => [validNotification, ...prev]);
          setUnreadCount((prev) => prev + 1);
        }
      });

      // Escutar atualizações de contador
      socket.on('unreadCountUpdate', (data: any) => {
        const count = typeof data === 'object' && data?.count !== undefined
          ? Number(data.count)
          : typeof data === 'number'
          ? data
          : 0;
        if (!isNaN(count)) {
          setUnreadCount(count);
        }
      });

      return () => {
        socket.off('newNotification');
        socket.off('unreadCountUpdate');
      };
    }
  }, []);

  // Fechar dropdown ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const fetchUnreadCount = async () => {
    try {
      const response = await api.get('/notifications/unread/count');
      // O TransformInterceptor envolve a resposta em { statusCode, data, timestamp }
      const countData = response.data?.data || response.data;
      const count = typeof countData === 'object' && countData?.count !== undefined
        ? Number(countData.count)
        : typeof countData === 'number'
        ? countData
        : 0;
      setUnreadCount(isNaN(count) ? 0 : count);
    } catch (error) {
      console.error('Erro ao buscar contador de notificações:', error);
      setUnreadCount(0);
    }
  };

  const fetchNotifications = async (unreadOnly = false, limit = 10) => {
    try {
      setLoading(true);
      const response = await api.get(`/notifications?unreadOnly=${unreadOnly}&limit=${limit}`);
      
      // O TransformInterceptor envolve a resposta em { statusCode, data, timestamp }
      let data = response.data?.data;
      
      // Se não houver data, tentar response.data diretamente
      if (!data && Array.isArray(response.data)) {
        data = response.data;
      }
      
      // Garantir que seja um array válido
      if (Array.isArray(data)) {
        // Validar e limpar cada notificação
        const validNotifications = data
          .filter((n) => n && typeof n === 'object' && n.id && n.title && n.message)
          .map((n) => ({
            id: String(n.id),
            type: String(n.type || 'SYSTEM'),
            title: String(n.title || ''),
            message: String(n.message || ''),
            readAt: n.readAt ? String(n.readAt) : undefined,
            createdAt: String(n.createdAt || new Date().toISOString()),
          }));
        setNotifications(validNotifications);
      } else {
        setNotifications([]);
      }
    } catch (error) {
      console.error('Erro ao buscar notificações:', error);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id: string) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Erro ao marcar notificação como lida:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() }))
      );
      setUnreadCount(0);
    } catch (error) {
      console.error('Erro ao marcar todas como lidas:', error);
    }
  };

  const getNotificationIcon = (type: string) => {
    // Você pode adicionar ícones específicos por tipo aqui
    return '🔔';
  };

  const formatTimeAgo = (dateString: string | undefined | null) => {
    if (!dateString || typeof dateString !== 'string') return '';
    try {
      const date = parseISO(dateString);
      if (isNaN(date.getTime())) return '';
      return formatDistanceToNow(date, { addSuffix: true, locale: ptBR });
    } catch (error) {
      console.error('Erro ao formatar data:', error);
      return '';
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <Button
        variant="ghost"
        size="icon"
        className="relative"
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) {
            fetchNotifications(false, 10); // Buscar todas ao abrir
          }
        }}
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <Badge
            className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 bg-red-500 text-white text-xs"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </Badge>
        )}
      </Button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50 max-h-96 overflow-hidden flex flex-col">
          <div className="p-4 border-b border-gray-200 flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">Notificações</h3>
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={markAllAsRead}
                className="text-xs"
              >
                Marcar todas como lidas
              </Button>
            )}
          </div>

          <div className="overflow-y-auto flex-1">
            {loading ? (
              <div className="p-4 text-center text-gray-500">Carregando...</div>
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <Bell className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                <p>Nenhuma notificação</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {notifications
                  .filter((n) => {
                    // Garantir que a notificação seja válida antes de renderizar
                    return (
                      n &&
                      typeof n === 'object' &&
                      typeof n.id === 'string' &&
                      typeof n.title === 'string' &&
                      typeof n.message === 'string' &&
                      typeof n.type === 'string' &&
                      typeof n.createdAt === 'string'
                    );
                  })
                  .map((notification) => (
                  <div
                    key={notification.id}
                    className={`p-4 hover:bg-gray-50 cursor-pointer transition-colors ${
                      !notification.readAt ? 'bg-blue-50' : ''
                    }`}
                    onClick={() => {
                      if (!notification.readAt) {
                        markAsRead(notification.id);
                      }
                      setIsOpen(false);
                      // Você pode adicionar navegação baseada no tipo aqui
                      router.push('/notifications');
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <div className="text-2xl flex-shrink-0">
                        {getNotificationIcon(notification.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-semibold text-sm text-gray-900">
                            {typeof notification.title === 'string' ? notification.title : 'Notificação'}
                          </h4>
                          {!notification.readAt && (
                            <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-1"></div>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                          {typeof notification.message === 'string' ? notification.message : ''}
                        </p>
                        <p className="text-xs text-gray-500 mt-2">
                          {formatTimeAgo(notification.createdAt)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-3 border-t border-gray-200">
            <Button
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={() => {
                setIsOpen(false);
                router.push('/notifications');
              }}
            >
              Ver todas as notificações
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}


