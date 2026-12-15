import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { ReportesService } from '../services/reportes.service';
import { GuardarSeguimientoDto } from '../dto/seguimiento.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { ModuloGuard } from '@/common/guards/modulo.guard';
import { Modulo } from '@/common/decorators/modulo.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';

/** Reportes de Control Vehicular (mismo permiso que el módulo) */
@Controller('control-vehicular/reportes')
@UseGuards(JwtAuthGuard, ModuloGuard)
@Modulo('vehiculos')
export class ReportesController {
  constructor(private readonly servicio: ReportesService) {}

  /** Camionetas en trámite o en taller, con lo que completa el operador */
  @Get('detalle-camionetas')
  detalleCamionetas() {
    return this.servicio.detalleCamionetas();
  }

  /** Fecha estimada de entrega, observaciones y "Se quedó en" de una camioneta */
  @Modulo('vehiculos_registrar')
  @Put('detalle-camionetas/seguimiento')
  guardarSeguimiento(@Body() dto: GuardarSeguimientoDto, @CurrentUser() u: any) {
    return this.servicio.guardarSeguimiento(dto, u?.id);
  }
}
