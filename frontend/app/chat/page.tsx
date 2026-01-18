'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/axios';
import { connectSocket, disconnectSocket, getSocket } from '@/lib/socket';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  MessageSquare, 
  Send, 
  ArrowLeft,
  User,
  Check,
  CheckCheck,
  Search,
  Plus,
  X
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { HomeButton } from '@/components/navigation/HomeButton';

interface Conversation {
  userId: string;
  user: {
    id: string;
    name: string;
    email: string;
    avatar?: string;
  };
  lastMessage: {
    id: string;
    content: string;
    createdAt: string;
    readAt?: string;
    senderId: string;
  };
  unreadCount: number;
}

interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  readAt?: string;
  createdAt: string;
  sender: {
    id: string;
    name: string;
    email: string;
    avatar?: string;
  };
  receiver: {
    id: string;
    name: string;
    email: string;
    avatar?: string;
  };
}

export default function ChatPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedUserInfo, setSelectedUserInfo] = useState<{
    id: string;
    name: string;
    email: string;
    avatar?: string;
  } | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewConversation, setShowNewConversation] = useState(false);
  const [availableUsers, setAvailableUsers] = useState<Array<{
    id: string;
    name: string;
    email: string;
    avatar?: string;
  }>>([]);
  const [loadingAvailableUsers, setLoadingAvailableUsers] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isHydrated) return;

    if (!isAuthenticated || !user) {
      router.push('/login');
      return;
    }

    fetchConversations();
    
    // Verificar se há userId na URL
    const userIdParam = searchParams?.get('userId');
    if (userIdParam) {
      setSelectedUserId(userIdParam);
    }

    // Conectar ao WebSocket para atualização em tempo real
    const token = localStorage.getItem('token');
    if (token) {
      const socket = connectSocket(token);
      
      // Escutar novas mensagens
      socket.on('newMessage', (message: Message) => {
        // Se a mensagem é da conversa atual, adicionar à lista
        if (selectedUserId && (message.senderId === selectedUserId || message.receiverId === selectedUserId)) {
          setMessages((prev) => {
            // Evitar duplicatas
            if (prev.some(m => m.id === message.id)) {
              return prev;
            }
            return [...prev, message];
          });
          // Scroll para o final
          setTimeout(() => scrollToBottom(), 100);
        }
        // Atualizar lista de conversas
        fetchConversations();
      });

      // Escutar atualizações de conversas
      socket.on('conversationUpdated', () => {
        fetchConversations();
      });

      // Escutar quando mensagem é marcada como lida
      socket.on('messageRead', ({ messageId }: { messageId: string }) => {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === messageId ? { ...msg, readAt: new Date().toISOString() } : msg
          )
        );
      });

      // Cleanup ao desmontar
      return () => {
        socket.off('newMessage');
        socket.off('conversationUpdated');
        socket.off('messageRead');
        disconnectSocket();
      };
    }
  }, [isAuthenticated, user, isHydrated, router, searchParams, selectedUserId]);

  // Quando conversations carregar e houver userIdParam, verificar se precisa buscar info do usuário
  useEffect(() => {
    const userIdParam = searchParams?.get('userId');
    if (userIdParam && !loading && conversations.length > 0) {
      const existingConversation = conversations.find(c => c.userId === userIdParam);
      if (!existingConversation) {
        fetchUserInfo(userIdParam);
      } else {
        // Se já existe conversa, usar as informações dela
        setSelectedUserInfo({
          id: existingConversation.user.id,
          name: existingConversation.user.name,
          email: existingConversation.user.email,
          avatar: existingConversation.user.avatar,
        });
      }
    }
  }, [conversations, loading, searchParams]);

  useEffect(() => {
    if (selectedUserId) {
      // Buscar informações do usuário selecionado
      fetchUserInfo(selectedUserId);
      // Buscar mensagens
      fetchMessages(selectedUserId);
      // Marcar mensagens como lidas
      markConversationAsRead(selectedUserId);
    } else {
      setSelectedUserInfo(null);
      setMessages([]);
    }
  }, [selectedUserId]);

  useEffect(() => {
    // Scroll para o final quando novas mensagens chegarem
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchConversations = async () => {
    try {
      setLoading(true);
      const response = await api.get('/messages/conversations');
      const data = response.data?.data || response.data;
      setConversations(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Erro ao buscar conversas:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableUsers = async () => {
    try {
      setLoadingAvailableUsers(true);
      const response = await api.get('/messages/available-users');
      const data = response.data?.data || response.data;
      setAvailableUsers(Array.isArray(data) ? data : []);
    } catch (error: any) {
      console.error('Erro ao buscar usuários disponíveis:', error);
      // Se for 404, pode ser que o endpoint não exista ainda (servidor não reiniciado)
      if (error.response?.status === 404) {
        console.warn('Endpoint /messages/available-users não encontrado. Certifique-se de que o servidor backend foi reiniciado.');
      }
      setAvailableUsers([]);
    } finally {
      setLoadingAvailableUsers(false);
    }
  };

  const handleStartConversation = (userId: string) => {
    // Encontrar informações do usuário na lista de disponíveis
    const userInfo = availableUsers.find(u => u.id === userId);
    if (userInfo) {
      setSelectedUserInfo(userInfo);
    } else {
      // Se não encontrar, buscar do servidor
      fetchUserInfo(userId);
    }
    
    setSelectedUserId(userId);
    setShowNewConversation(false);
    // Atualizar URL
    router.push(`/chat?userId=${userId}`, { scroll: false });
    // Atualizar lista de conversas após iniciar
    setTimeout(() => {
      fetchConversations();
    }, 500);
  };

  const fetchMessages = async (otherUserId: string) => {
    try {
      setLoadingMessages(true);
      const response = await api.get(`/messages/${otherUserId}?limit=50`);
      const data = response.data?.data || response.data;
      setMessages(Array.isArray(data) ? data : []);
    } catch (error: any) {
      console.error('Erro ao buscar mensagens:', error);
      // Se for 404, pode ser que não há mensagens ainda (nova conversa)
      if (error.response?.status === 404) {
        setMessages([]);
      }
    } finally {
      setLoadingMessages(false);
    }
  };

  const fetchUserInfo = async (userId: string) => {
    try {
      const response = await api.get(`/users/${userId}`);
      const userData = response.data?.data || response.data;
      setSelectedUserInfo({
        id: userData.id,
        name: userData.name,
        email: userData.email,
        avatar: userData.avatar,
      });
    } catch (error) {
      console.error('Erro ao buscar informações do usuário:', error);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedUserId || sending) return;

    try {
      setSending(true);
      const response = await api.post('/messages', {
        receiverId: selectedUserId,
        content: newMessage.trim(),
      });
      
      const sentMessage = response.data?.data || response.data;
      // A mensagem será adicionada via WebSocket, mas adicionamos aqui também para feedback imediato
      setMessages((prev) => {
        // Evitar duplicatas
        if (prev.some(m => m.id === sentMessage.id)) {
          return prev;
        }
        return [...prev, sentMessage];
      });
      setNewMessage('');
      
      // Scroll para o final após enviar
      setTimeout(() => {
        scrollToBottom();
      }, 100);
    } catch (error) {
      console.error('Erro ao enviar mensagem:', error);
    } finally {
      setSending(false);
    }
  };

  const markConversationAsRead = async (otherUserId: string) => {
    try {
      await api.put(`/messages/conversation/${otherUserId}/read`);
      // Atualizar lista de conversas para remover badge de não lidas
      fetchConversations();
    } catch (error) {
      console.error('Erro ao marcar conversa como lida:', error);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const selectedConversation = conversations.find(c => c.userId === selectedUserId);
  const filteredConversations = conversations.filter(conv => 
    conv.user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conv.user.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isHydrated || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar de Conversas */}
      <div className="w-80 border-r border-gray-200 bg-white flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <HomeButton />
              <h2 className="text-xl font-bold text-gray-900">Mensagens</h2>
            </div>
            <div className="flex gap-2">
              <Button
                variant="default"
                size="sm"
                onClick={() => {
                  setShowNewConversation(true);
                  fetchAvailableUsers();
                }}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Buscar conversas..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredConversations.length === 0 ? (
            <div className="p-4 text-center text-gray-500">
              <MessageSquare className="w-12 h-12 mx-auto mb-2 text-gray-400" />
              <p className="text-sm">
                {searchQuery ? 'Nenhuma conversa encontrada' : 'Nenhuma conversa ainda'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {filteredConversations.map((conversation) => (
                <motion.div
                  key={conversation.userId}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className={`p-4 cursor-pointer hover:bg-gray-50 transition-colors ${
                    selectedUserId === conversation.userId ? 'bg-blue-50 border-l-4 border-blue-500' : ''
                  }`}
                  onClick={() => {
                    setSelectedUserId(conversation.userId);
                    // Atualizar informações do usuário
                    setSelectedUserInfo({
                      id: conversation.user.id,
                      name: conversation.user.name,
                      email: conversation.user.email,
                      avatar: conversation.user.avatar,
                    });
                    // Atualizar URL sem recarregar
                    router.push(`/chat?userId=${conversation.userId}`, { scroll: false });
                  }}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0">
                      {conversation.user.avatar ? (
                        <img
                          src={conversation.user.avatar}
                          alt={conversation.user.name}
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        <User className="w-6 h-6 text-gray-600" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <p className="font-semibold text-gray-900 truncate">
                          {conversation.user.name}
                        </p>
                        {conversation.unreadCount > 0 && (
                          <Badge variant="default" className="bg-blue-600 text-white text-xs">
                            {conversation.unreadCount}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 truncate line-clamp-1">
                        {conversation.lastMessage.content}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(conversation.lastMessage.createdAt).toLocaleDateString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Área Principal de Chat */}
      <div className="flex-1 flex flex-col">
        {selectedUserId && (selectedConversation || selectedUserInfo) ? (
          <>
            {/* Header da Conversa */}
            <div className="bg-white border-b border-gray-200 p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                  {(selectedConversation?.user.avatar || selectedUserInfo?.avatar) ? (
                    <img
                      src={selectedConversation?.user.avatar || selectedUserInfo?.avatar}
                      alt={selectedConversation?.user.name || selectedUserInfo?.name}
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    <User className="w-6 h-6 text-gray-600" />
                  )}
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">
                    {selectedConversation?.user.name || selectedUserInfo?.name}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {selectedConversation?.user.email || selectedUserInfo?.email}
                  </p>
                </div>
              </div>
            </div>

            {/* Mensagens */}
            <div
              ref={messagesContainerRef}
              className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50"
            >
              {loadingMessages ? (
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-gray-900 mx-auto mb-4"></div>
                  <p className="text-gray-600">Carregando mensagens...</p>
                </div>
              ) : messages.length === 0 ? (
                <div className="text-center py-12">
                  <MessageSquare className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">Nenhuma mensagem ainda. Comece a conversar!</p>
                </div>
              ) : (
                messages.map((message) => {
                  const isOwn = message.senderId === user.id;
                  return (
                    <motion.div
                      key={message.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`flex gap-2 max-w-[70%] ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
                        {!isOwn && (
                          <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0">
                            {message.sender.avatar ? (
                              <img
                                src={message.sender.avatar}
                                alt={message.sender.name}
                                className="w-full h-full rounded-full object-cover"
                              />
                            ) : (
                              <User className="w-5 h-5 text-gray-600" />
                            )}
                          </div>
                        )}
                        <div className={`rounded-lg px-4 py-2 ${
                          isOwn
                            ? 'bg-blue-600 text-white'
                            : 'bg-white text-gray-900 border border-gray-200'
                        }`}>
                          {!isOwn && (
                            <p className="text-xs font-semibold mb-1 opacity-80">
                              {message.sender.name}
                            </p>
                          )}
                          <p className="text-sm whitespace-pre-wrap break-words">
                            {message.content}
                          </p>
                          <div className={`flex items-center gap-1 mt-1 ${
                            isOwn ? 'justify-end' : 'justify-start'
                          }`}>
                            <span className={`text-xs ${
                              isOwn ? 'text-blue-100' : 'text-gray-500'
                            }`}>
                              {new Date(message.createdAt).toLocaleTimeString('pt-BR', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                            {isOwn && (
                              <span className="text-blue-100">
                                {message.readAt ? (
                                  <CheckCheck className="w-3 h-3" />
                                ) : (
                                  <Check className="w-3 h-3" />
                                )}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input de Mensagem */}
            <div className="bg-white border-t border-gray-200 p-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Digite sua mensagem..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  disabled={sending}
                  className="flex-1"
                />
                <Button
                  onClick={sendMessage}
                  disabled={!newMessage.trim() || sending}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {sending ? (
                    'Enviando...'
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-2" />
                      Enviar
                    </>
                  )}
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-gray-50">
            <div className="text-center">
              <MessageSquare className="w-24 h-24 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Selecione uma conversa
              </h3>
              <p className="text-gray-600">
                Escolha uma conversa da lista para começar a trocar mensagens
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Dialog para Nova Conversa */}
      <Dialog open={showNewConversation} onOpenChange={setShowNewConversation}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Iniciar Nova Conversa</DialogTitle>
            <DialogDescription>
              {user?.role === 'ALUNO' 
                ? 'Selecione seu personal trainer para iniciar uma conversa'
                : 'Selecione um aluno para iniciar uma conversa'}
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-96 overflow-y-auto">
            {loadingAvailableUsers ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-gray-900 mx-auto mb-4"></div>
                <p className="text-gray-600">Carregando usuários...</p>
              </div>
            ) : availableUsers.length === 0 ? (
              <div className="text-center py-8">
                <User className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">
                  {user?.role === 'ALUNO'
                    ? 'Você ainda não tem um personal trainer vinculado'
                    : 'Você ainda não tem alunos vinculados'}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {availableUsers.map((availableUser) => {
                  // Verificar se já existe conversa com este usuário
                  const existingConversation = conversations.find(
                    (conv) => conv.userId === availableUser.id
                  );

                  return (
                    <motion.div
                      key={availableUser.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`p-3 rounded-lg border cursor-pointer hover:bg-gray-50 transition-colors ${
                        existingConversation ? 'border-gray-200' : 'border-blue-200 bg-blue-50'
                      }`}
                      onClick={() => handleStartConversation(availableUser.id)}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0">
                          {availableUser.avatar ? (
                            <img
                              src={availableUser.avatar}
                              alt={availableUser.name}
                              className="w-full h-full rounded-full object-cover"
                            />
                          ) : (
                            <User className="w-6 h-6 text-gray-600" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-gray-900 truncate">
                            {availableUser.name}
                          </p>
                          <p className="text-sm text-gray-600 truncate">
                            {availableUser.email}
                          </p>
                          {existingConversation && (
                            <p className="text-xs text-gray-500 mt-1">
                              Conversa existente
                            </p>
                          )}
                        </div>
                        {existingConversation && (
                          <MessageSquare className="w-5 h-5 text-gray-400 flex-shrink-0" />
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

