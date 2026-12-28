import {
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { ModuloGuard } from '@/common/guards/modulo.guard';
import { Modulo } from '@/common/decorators/modulo.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { UsuariosComercialesService } from '../services/usuarios-comerciales.service';
import { UsuarioActual } from '@/common/tipos/usuario';
import type { Request } from 'express';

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

  @Post(':id/restablecer-clave')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  restablecer(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: UsuarioActual, @Req() req: Request) {
    return this.servicio.restablecerClave(id, user.id, req.ip);
  }

  @Post(':id/desbloquear')
  @HttpCode(HttpStatus.OK)
  desbloquear(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: UsuarioActual, @Req() req: Request) {
    return this.servicio.desbloquear(id, user.id, req.ip);
  }
}
