'use client';

import { useEffect, useState, useRef } from 'react';

interface AuthenticatedImageProps {
  src: string;
  alt: string;
  className?: string;
  onError?: (e: React.SyntheticEvent<HTMLImageElement, Event>) => void;
  loading?: 'lazy' | 'eager';
}

/**
 * Componente para exibir imagens que requerem autenticação.
 * Faz fetch da imagem com o token e converte para blob URL.
 */
export default function AuthenticatedImage({
  src,
  alt,
  className,
  onError,
  loading = 'lazy',
}: AuthenticatedImageProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [loadingImage, setLoadingImage] = useState(true);
  const blobUrlRef = useRef<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    
    // Limpar blob URL anterior se existir
    if (blobUrlRef.current && blobUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
    
    // Resetar estado quando src mudar
    setBlobUrl(null);
    setError(false);
    setLoadingImage(true);

    const fetchAuthenticatedImage = async (url: string) => {
      try {
        if (!isMounted) return;
        
        setLoadingImage(true);
        setError(false);

        // Construir URL completa
        const baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
        const fullUrl = url.startsWith('http') ? url : `${baseURL}${url}`;

        // Obter token do localStorage
        const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;

        // Debug temporário
        console.log('[AuthenticatedImage] Tentando carregar:', {
          src,
          url,
          fullUrl,
          hasToken: !!token,
        });

        // Fazer fetch com autenticação
        const response = await fetch(fullUrl, {
          headers: {
            Authorization: token ? `Bearer ${token}` : '',
          },
        });

        console.log('[AuthenticatedImage] Resposta:', {
          status: response.status,
          statusText: response.statusText,
          contentType: response.headers.get('content-type'),
          fullUrl,
        });

        if (!isMounted) return;

        if (!response.ok) {
          // Se for 404, não é um erro crítico - apenas marcar como erro sem logar
          if (response.status === 404) {
            setError(true);
            setLoadingImage(false);
            return;
          }
          throw new Error(`Failed to load image: ${response.status}`);
        }

        // Converter para blob
        const blob = await response.blob();
        
        if (!isMounted) return;
        
        // Verificar se o blob é válido (não é um erro HTML)
        if (blob.type.startsWith('text/html')) {
          // Se retornou HTML, provavelmente é uma página de erro
          setError(true);
          setLoadingImage(false);
          return;
        }
        
        const newBlobUrl = URL.createObjectURL(blob);
        blobUrlRef.current = newBlobUrl;
        setBlobUrl(newBlobUrl);
        setLoadingImage(false);
      } catch (err: any) {
        if (!isMounted) return;
        
        // Não logar erros de rede ou 404 - são esperados em alguns casos
        // Apenas logar erros inesperados
        if (err?.message && !err.message.includes('404') && !err.message.includes('Failed to fetch')) {
          console.error('Erro ao carregar imagem autenticada:', err);
        }
        setError(true);
        setLoadingImage(false);
        if (onError) {
          // Criar um evento sintético para o onError
          const syntheticEvent = {
            target: { style: { display: 'none' } },
          } as React.SyntheticEvent<HTMLImageElement, Event>;
          onError(syntheticEvent);
        }
      }
    };

    // Se a URL já é absoluta e externa (http/https), verificar se é do nosso backend
    if (src.startsWith('http://') || src.startsWith('https://')) {
      const baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      if (src.startsWith(baseURL)) {
        // É do nosso backend - verificar se é arquivo estático (uploads) ou precisa de autenticação
        if (src.includes('/uploads/')) {
          // Arquivos estáticos não precisam de autenticação via fetch, usar diretamente
          if (isMounted) {
            setBlobUrl(src);
            setLoadingImage(false);
          }
        } else {
          // Precisa de autenticação
          fetchAuthenticatedImage(src);
        }
      } else {
        // É externo, usar diretamente
        if (isMounted) {
          setBlobUrl(src);
          setLoadingImage(false);
        }
      }
      return () => {
        isMounted = false;
      };
    }

    // Se é uma URL relativa (começa com /), verificar se é arquivo estático
    if (src.startsWith('/')) {
      if (src.startsWith('/uploads/')) {
        // Arquivos estáticos - construir URL completa e usar diretamente
        const baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
        const fullUrl = `${baseURL}${src}`;
        if (isMounted) {
          setBlobUrl(fullUrl);
          setLoadingImage(false);
        }
      } else {
        // Precisa de autenticação
        fetchAuthenticatedImage(src);
      }
    } else if (src.trim() !== '') {
      // URL relativa sem barra, adicionar barra e verificar
      const urlWithSlash = `/${src}`;
      if (urlWithSlash.startsWith('/uploads/')) {
        // Arquivo estático
        const baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
        const fullUrl = `${baseURL}${urlWithSlash}`;
        if (isMounted) {
          setBlobUrl(fullUrl);
          setLoadingImage(false);
        }
      } else {
        // Precisa de autenticação
        fetchAuthenticatedImage(urlWithSlash);
      }
    } else {
      // URL vazia, marcar como erro
      if (isMounted) {
        setError(true);
        setLoadingImage(false);
      }
    }

    return () => {
      isMounted = false;
    };
  }, [src, onError]);

  // Limpar blob URL quando o componente desmontar
  useEffect(() => {
    return () => {
      if (blobUrlRef.current && blobUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, []);

  if (error) {
    return (
      <div className={`flex items-center justify-center ${className || ''}`} style={{ minHeight: '200px' }}>
        <div className="text-center">
          <p className="text-gray-500 text-sm">Imagem não disponível</p>
        </div>
      </div>
    );
  }

  if (loadingImage || !blobUrl) {
    return (
      <div className={`flex items-center justify-center ${className || ''}`} style={{ minHeight: '200px' }}>
        <div className="text-center">
          <p className="text-gray-500 text-sm">Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <img
      src={blobUrl}
      alt={alt}
      className={className}
      onError={(e) => {
        setError(true);
        if (onError) {
          onError(e);
        }
      }}
      loading={loading}
    />
  );
}
