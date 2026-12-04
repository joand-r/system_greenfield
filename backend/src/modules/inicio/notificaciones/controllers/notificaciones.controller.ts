import { Body, Controller, Get, HttpCode, HttpStatus, Headers, Post, UseGuards } from '@nestjs/common';
import { IsNotEmpty, IsString, IsUrl } from 'class-validator';
import { NotificacionesService } from '../services/notificaciones.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { CurrentUser } from '@/common/decorators/current-user.decorator';

class SuscribirDto {
  @IsString() @IsNotEmpty() @IsUrl({ require_tld: false })
  endpoint: string;

  @IsString() @IsNotEmpty()
  p256dh: string;

  @IsString() @IsNotEmpty()
  auth: string;
}

class QuitarDto {
  @IsString() @IsNotEmpty()
  endpoint: string;
}

/** Avisos push al celular: cada usuario registra y quita sus dispositivos (cualquier usuario con sesión) */
@Controller('notificaciones')
@UseGuards(JwtAuthGuard)
export class NotificacionesController {
  constructor(private readonly servicio: NotificacionesService) {}

  /** Clave pública que el navegador necesita para suscribirse */
  @Get('clave')
  clave() {
    return this.servicio.clavePublica();
  }

  /** Registra este dispositivo para el usuario que acaba de entrar (reemplaza al usuario anterior de ese dispositivo) */
  @Post('suscribir')
  @HttpCode(HttpStatus.OK)
  suscribir(@Body() dto: SuscribirDto, @CurrentUser() u: any, @Headers('user-agent') ua?: string) {
    return this.servicio.suscribir(Number(u.id), dto, ua);
  }

  /** Quita este dispositivo (al cerrar sesión o desactivar los avisos) */
  @Post('quitar')
  @HttpCode(HttpStatus.OK)
  quitar(@Body() dto: QuitarDto, @CurrentUser() u: any) {
    return this.servicio.quitar(Number(u.id), dto.endpoint);
  }
}
