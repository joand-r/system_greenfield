import { Body, Controller, Get, HttpCode, HttpStatus, Headers, Post, UseGuards } from '@nestjs/common';
import { IsNotEmpty, IsString, IsUrl } from 'class-validator';
import { NotificacionesService } from '../services/notificaciones.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { UsuarioActual } from '@/common/tipos/usuario';

class SuscribirDto {
  @IsString()
  @IsNotEmpty()
  @IsUrl({ require_tld: false })
  endpoint: string;

  @IsString()
  @IsNotEmpty()
  p256dh: string;

  @IsString()
  @IsNotEmpty()
  auth: string;
}

class QuitarDto {
  @IsString()
  @IsNotEmpty()
  endpoint: string;
}

@Controller('notificaciones')
@UseGuards(JwtAuthGuard)
export class NotificacionesController {
  constructor(private readonly servicio: NotificacionesService) {}

  @Get('clave')
  clave() {
    return this.servicio.clavePublica();
  }

  @Post('suscribir')
  @HttpCode(HttpStatus.OK)
  suscribir(@Body() dto: SuscribirDto, @CurrentUser() u: UsuarioActual, @Headers('user-agent') ua?: string) {
    return this.servicio.suscribir(Number(u.id), dto, ua);
  }

  @Post('quitar')
  @HttpCode(HttpStatus.OK)
  quitar(@Body() dto: QuitarDto, @CurrentUser() u: UsuarioActual) {
    return this.servicio.quitar(Number(u.id), dto.endpoint);
  }
}
