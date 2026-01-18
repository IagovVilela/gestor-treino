import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();
    const handler = context.getHandler();
    const className = context.getClass().name;
    
    // Debug: log para verificar o user e role
    if (process.env.NODE_ENV === 'development') {
      console.log('[RolesGuard] Handler:', handler.name);
      console.log('[RolesGuard] Class:', className);
      console.log('[RolesGuard] Required roles:', requiredRoles);
      console.log('[RolesGuard] User role:', user?.role);
    }
    
    if (!user) {
      return false;
    }
    
    // Verificar se o usuário tem o role necessário
    let hasRole = requiredRoles.some((role) => user.role === role);
    
    // Se não tem o role mas requer PERSONAL, verificar se tem PersonalTrainer
    // Isso resolve casos onde o role está como ALUNO mas o usuário tem PersonalTrainer
    if (!hasRole && requiredRoles.includes('PERSONAL')) {
      if (user.personalTrainer) {
        console.log('[RolesGuard] Usuário tem PersonalTrainer mas role é', user.role, '- permitindo acesso como PERSONAL');
        hasRole = true;
      }
    }
    
    // Se não tem o role mas requer ALUNO, verificar se tem Student
    if (!hasRole && requiredRoles.includes('ALUNO')) {
      if (user.student) {
        console.log('[RolesGuard] Usuário tem Student mas role é', user.role, '- permitindo acesso como ALUNO');
        hasRole = true;
      }
    }
    
    if (!hasRole && process.env.NODE_ENV === 'development') {
      console.log('[RolesGuard] Access denied. User role:', user.role, 'Required:', requiredRoles);
    }
    
    return hasRole;
  }
}


