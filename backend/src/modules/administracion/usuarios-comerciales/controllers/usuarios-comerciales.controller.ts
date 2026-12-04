import { Controller, Get, Header, HttpCode, HttpStatus, Param, ParseIntPipe, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { ModuloGuard } from '@/common/guards/modulo.guard';
import { Modulo } from '@/common/decorators/modulo.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { UsuariosComercialesService } from '../services/usuarios-comerciales.service';

/**
 * Gestión de usuarios con rol Comercial: ver, restablecer clave y desbloquear.
 * Se habilita desde la matriz de permisos (módulo `usuarios_comerciales`), por rol o por usuario.
 * Nunca muestra contraseñas: no existen en el sistema (solo se guarda su versión cifrada).
 */
@Controller('usuarios-comerciales')
@UseGuards(JwtAuthGuard, ModuloGuard)
@Modulo('usuarios_comerciales')
export class UsuariosComercialesController {
  constructor(private readonly servicio: UsuariosComercialesService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  listar() {
    return this.servicio.listar();
  }

  /** Devuelve la clave nueva una sola vez: la respuesta no debe quedar en caché */
  @Post(':id/restablecer-clave')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  restablecer(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: any, @Req() req: any) {
    return this.servicio.restablecerClave(id, user.id, req.ip);
  }

  @Post(':id/desbloquear')
  @HttpCode(HttpStatus.OK)
  desbloquear(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: any, @Req() req: any) {
    return this.servicio.desbloquear(id, user.id, req.ip);
  }
}
