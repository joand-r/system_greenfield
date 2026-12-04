import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { MODULO_KEY } from '../decorators/modulo.decorator';
import { PermisosService } from '@/modules/administracion/permisos/services/permisos.service';

/** Debe ir después de JwtAuthGuard. Consulta la base en cada petición: un cambio de permisos aplica al instante. */
@Injectable()
export class ModuloGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly permisos: PermisosService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const clave = this.reflector.getAllAndOverride<string>(MODULO_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!clave) return true;

    const { user } = context.switchToHttp().getRequest();
    if (!user) throw new ForbiddenException('Usuario no autenticado');

    if (!(await this.permisos.tieneAcceso(user.id, clave))) {
      throw new ForbiddenException('No tienes permiso para ingresar a este módulo');
    }
    return true;
  }
}
