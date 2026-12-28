import {
  Controller,
  Get,
  Put,
  Post,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
  Req,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { PermisosService } from '../services/permisos.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { UsuarioActual } from '@/common/tipos/usuario';
import type { Request } from 'express';

@Controller('superadmin/permisos')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('Administrador')
export class PermisosController {
  constructor(private readonly permisos: PermisosService) {}

  @Get('roles')
  matrizRoles() {
    return this.permisos.matrizRoles();
  }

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
    @CurrentUser() user: UsuarioActual,
    @Req() req: Request,
  ) {
    return this.permisos.fijarPermisoRol(rolId, clave, body.acceso === true, user.id, req.ip);
  }

  @Put('usuarios/:usuarioId/:clave')
  fijarUsuario(
    @Param('usuarioId', ParseIntPipe) usuarioId: number,
    @Param('clave') clave: string,
    @Body() body: { acceso: boolean | null },
    @CurrentUser() user: UsuarioActual,
    @Req() req: Request,
  ) {
    const acceso = body.acceso === null || body.acceso === undefined ? null : body.acceso === true;
    return this.permisos.fijarPermisoUsuario(usuarioId, clave, acceso, user.id, req.ip);
  }

  @Post('roles')
  @HttpCode(HttpStatus.CREATED)
  crearRol(
    @Body() body: { nombre: string; descripcion?: string; copiar_de?: number },
    @CurrentUser() user: UsuarioActual,
    @Req() req: Request,
  ) {
    return this.permisos.crearRol(body.nombre, body.descripcion, body.copiar_de, user.id, req.ip);
  }

  @Delete('roles/:rolId')
  eliminarRol(@Param('rolId', ParseIntPipe) rolId: number, @CurrentUser() user: UsuarioActual, @Req() req: Request) {
    return this.permisos.eliminarRol(rolId, user.id, req.ip);
  }
}
