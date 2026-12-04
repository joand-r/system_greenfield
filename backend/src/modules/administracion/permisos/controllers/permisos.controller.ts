import { Controller, Get, Put, Post, Delete, Body, Param, Query, ParseIntPipe, UseGuards, Req, HttpCode, HttpStatus } from '@nestjs/common';
import { PermisosService } from '../services/permisos.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';

/** Matriz de permisos: solo el Administrador (superadmin) puede verla y cambiarla. */
@Controller('superadmin/permisos')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('Administrador')
export class PermisosController {
  constructor(private readonly permisos: PermisosService) {}

  @Get('roles')
  matrizRoles() {
    return this.permisos.matrizRoles();
  }

  /** ?q=texto → hasta 8 usuarios que coinciden por nombre o correo */
  @Get('usuarios')
  buscarUsuarios(@Query('q') q: string) {
    return this.permisos.buscarUsuarios(q);
  }

  @Get('usuarios/:usuarioId')
  matrizUsuario(@Param('usuarioId', ParseIntPipe) usuarioId: number) {
    return this.permisos.matrizUsuario(usuarioId);
  }

  @Put('roles/:rolId/:clave')
  fijarRol(
    @Param('rolId', ParseIntPipe) rolId: number,
    @Param('clave') clave: string,
    @Body() body: { acceso: boolean },
    @CurrentUser() user: any,
    @Req() req: any,
  ) {
    return this.permisos.fijarPermisoRol(rolId, clave, body.acceso === true, user.id, req.ip);
  }

  /** acceso: true | false = excepción del usuario; null = volver a heredar del rol */
  @Put('usuarios/:usuarioId/:clave')
  fijarUsuario(
    @Param('usuarioId', ParseIntPipe) usuarioId: number,
    @Param('clave') clave: string,
    @Body() body: { acceso: boolean | null },
    @CurrentUser() user: any,
    @Req() req: any,
  ) {
    const acceso = body.acceso === null || body.acceso === undefined ? null : body.acceso === true;
    return this.permisos.fijarPermisoUsuario(usuarioId, clave, acceso, user.id, req.ip);
  }

  @Post('roles')
  @HttpCode(HttpStatus.CREATED)
  crearRol(
    @Body() body: { nombre: string; descripcion?: string; copiar_de?: number },
    @CurrentUser() user: any,
    @Req() req: any,
  ) {
    return this.permisos.crearRol(body.nombre, body.descripcion, body.copiar_de, user.id, req.ip);
  }

  @Delete('roles/:rolId')
  eliminarRol(@Param('rolId', ParseIntPipe) rolId: number, @CurrentUser() user: any, @Req() req: any) {
    return this.permisos.eliminarRol(rolId, user.id, req.ip);
  }
}
