import { Controller, Get, Post, Put, Body, Param, Query, Req, ParseIntPipe, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ControlVehicularService } from '../services/control-vehicular.service';
import {
  CrearPrestamoDto, CrearRevisionDto, CrearMantenimientoDto, CrearSiniestroDto,
  CerrarActividadDto, ValidarMantenimientoDto, CrearEntregaDto, CrearBajaDto, CrearIncidenciaDto,
} from '../dto/actividad.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { ModuloGuard } from '@/common/guards/modulo.guard';
import { Modulo } from '@/common/decorators/modulo.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';

@Controller('control-vehicular')
@UseGuards(JwtAuthGuard, ModuloGuard)
@Modulo('vehiculos')
export class ControlVehicularController {
  constructor(private readonly servicio: ControlVehicularService) {}

  // ── Consultas ──
  @Get('vehiculos')
  vehiculos(@Query('q') q?: string) {
    return this.servicio.buscarVehiculos(q);
  }

  @Get('vehiculos/:id')
  vehiculo(@Param('id', ParseIntPipe) id: number) {
    return this.servicio.obtenerVehiculo(id);
  }

  /** Catálogos y comerciales que se eligen en los formularios */
  @Get('opciones')
  opciones() {
    return this.servicio.opciones();
  }

  @Get('actividades')
  actividades(@Query('activo_id') activo_id?: string, @Query('tipo') tipo?: string, @Query('estado') estado?: string) {
    return this.servicio.listarActividades({ activo_id, tipo, estado });
  }

  @Get('actividades/:id')
  actividad(@Param('id', ParseIntPipe) id: number) {
    return this.servicio.obtenerActividad(id);
  }

  // ── Registrar ──
  @Post('prestamos')
  @HttpCode(HttpStatus.CREATED)
  prestamo(@Body() dto: CrearPrestamoDto, @CurrentUser() u: any, @Req() req: any) {
    return this.servicio.crearPrestamo(dto, u?.id, req.ip);
  }

  /** Acta de entrega (AC-ADM-01): asigna el vehículo a una persona */
  @Post('entregas')
  @HttpCode(HttpStatus.CREATED)
  entrega(@Body() dto: CrearEntregaDto, @CurrentUser() u: any, @Req() req: any) {
    return this.servicio.crearEntrega(dto, u?.id, req.ip);
  }

  /** Baja: devuelve el vehículo y termina la asignación */
  @Post('bajas')
  @HttpCode(HttpStatus.CREATED)
  baja(@Body() dto: CrearBajaDto, @CurrentUser() u: any, @Req() req: any) {
    return this.servicio.crearBaja(dto, u?.id, req.ip);
  }

  @Post('revisiones')
  @HttpCode(HttpStatus.CREATED)
  revision(@Body() dto: CrearRevisionDto, @CurrentUser() u: any, @Req() req: any) {
    return this.servicio.crearRevision(dto, u?.id, req.ip);
  }

  @Post('mantenimientos')
  @HttpCode(HttpStatus.CREATED)
  mantenimiento(@Body() dto: CrearMantenimientoDto, @CurrentUser() u: any, @Req() req: any) {
    return this.servicio.crearMantenimiento(dto, u?.id, req.ip);
  }

  /** Incidencia: lo que se ve de una camioneta (mal uso, llaves, etc.) con fotos opcionales */
  @Post('incidencias')
  @HttpCode(HttpStatus.CREATED)
  incidencia(@Body() dto: CrearIncidenciaDto, @CurrentUser() u: any, @Req() req: any) {
    return this.servicio.crearIncidencia(dto, u?.id, req.ip);
  }

  @Post('siniestros')
  @HttpCode(HttpStatus.CREATED)
  siniestro(@Body() dto: CrearSiniestroDto, @CurrentUser() u: any, @Req() req: any) {
    return this.servicio.crearSiniestro(dto, u?.id, req.ip);
  }

  // ── Devolución, validación y anulación ──
  @Put('actividades/:id/cierre')
  cerrar(@Param('id', ParseIntPipe) id: number, @Body() dto: CerrarActividadDto, @CurrentUser() u: any, @Req() req: any) {
    return this.servicio.cerrar(id, dto, u?.id, req.ip);
  }

  @Post('mantenimientos/:id/validar')
  validar(@Param('id', ParseIntPipe) id: number, @Body() dto: ValidarMantenimientoDto, @CurrentUser() u: any, @Req() req: any) {
    return this.servicio.validarMantenimiento(id, dto, u?.id, req.ip);
  }

  @Put('actividades/:id/anular')
  anular(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: any, @Req() req: any) {
    return this.servicio.anular(id, u?.id, req.ip);
  }
}
