import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  // Rotas públicas
  const publicRoutes = ['/login', '/register'];
  const isPublicRoute = publicRoutes.includes(request.nextUrl.pathname);

  // Se está em rota pública, permitir acesso
  if (isPublicRoute) {
    return NextResponse.next();
  }

  // Para rotas protegidas, o cliente verifica o token no localStorage
  // O middleware apenas permite a passagem, a verificação real é feita no cliente
  // Isso é necessário porque o middleware do Next.js não tem acesso ao localStorage
  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};

