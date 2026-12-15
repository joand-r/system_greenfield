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
    const metadata = this.reflector.getAllAndOverride<string | string[]>(MODULO_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const claves = ([] as string[]).concat(metadata ?? []);
    if (claves.length === 0) return true;

    const { user } = context.switchToHttp().getRequest();
    if (!user) throw new ForbiddenException('Usuario no autenticado');

    // Basta con tener uno de los permisos pedidos
    for (const clave of claves) {
      if (await this.permisos.tieneAcceso(user.id, clave)) return true;
    }
    throw new ForbiddenException('No tienes permiso para ingresar a este módulo');
  }
}
