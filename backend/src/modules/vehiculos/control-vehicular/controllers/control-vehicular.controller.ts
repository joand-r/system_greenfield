import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  Req,
  ParseIntPipe,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ControlVehicularService } from '../services/control-vehicular.service';
import {
  CrearPrestamoDto,
  CrearRevisionDto,
  CrearMantenimientoDto,
  CrearSiniestroDto,
  CerrarActividadDto,
  ValidarMantenimientoDto,
  CrearEntregaDto,
  CrearBajaDto,
  CrearIncidenciaDto,
  ActaFirmadaDto,
} from '../dto/actividad.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { ModuloGuard } from '@/common/guards/modulo.guard';
import { Modulo } from '@/common/decorators/modulo.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { UsuarioActual } from '@/common/tipos/usuario';
import type { Request } from 'express';

@Controller('control-vehicular')
@UseGuards(JwtAuthGuard, ModuloGuard)
@Modulo('vehiculos')
export class ControlVehicularController {
  constructor(private readonly servicio: ControlVehicularService) {}

  @Get('vehiculos')
  vehiculos(@Query('q') q?: string) {
    return this.servicio.buscarVehiculos(q);
  }

  @Get('vehiculos/:id')
  vehiculo(@Param('id', ParseIntPipe) id: number) {
    return this.servicio.obtenerVehiculo(id);
  }

  @Get('opciones')
  opciones() {
    return this.servicio.opciones();
  }

  @Get('mantenimiento-proximo')
  mantenimientoProximo() {
    return this.servicio.mantenimientoProximo();
  }

  @Get('actividades')
  actividades(
    @Query('activo_id') activo_id?: string,
    @Query('tipo') tipo?: string,
    @Query('estado') estado?: string,
    @Query('limite') limite?: string,
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
  ) {
    return this.servicio.listarActividades({ activo_id, tipo, estado, limite, desde, hasta });
  }

  @Get('actividades/:id')
  actividad(@Param('id', ParseIntPipe) id: number) {
    return this.servicio.obtenerActividad(id);
  }

  @Modulo('vehiculos_registrar')
  @Post('prestamos')
  @HttpCode(HttpStatus.CREATED)
  prestamo(@Body() dto: CrearPrestamoDto, @CurrentUser() u: UsuarioActual, @Req() req: Request) {
    return this.servicio.crearPrestamo(dto, u?.id, req.ip);
  }

  @Modulo('vehiculos_registrar')
  @Post('entregas')
  @HttpCode(HttpStatus.CREATED)
  entrega(@Body() dto: CrearEntregaDto, @CurrentUser() u: UsuarioActual, @Req() req: Request) {
    return this.servicio.crearEntrega(dto, u?.id, req.ip);
  }

  @Modulo('vehiculos_anular')
  @Post('bajas')
  @HttpCode(HttpStatus.CREATED)
  baja(@Body() dto: CrearBajaDto, @CurrentUser() u: UsuarioActual, @Req() req: Request) {
    return this.servicio.crearBaja(dto, u?.id, req.ip);
  }

  @Modulo('vehiculos_registrar')
  @Post('revisiones')
  @HttpCode(HttpStatus.CREATED)
  revision(@Body() dto: CrearRevisionDto, @CurrentUser() u: UsuarioActual, @Req() req: Request) {
    return this.servicio.crearRevision(dto, u?.id, req.ip);
  }

  @Modulo('vehiculos_registrar')
  @Post('mantenimientos')
  @HttpCode(HttpStatus.CREATED)
  mantenimiento(@Body() dto: CrearMantenimientoDto, @CurrentUser() u: UsuarioActual, @Req() req: Request) {
    return this.servicio.crearMantenimiento(dto, u?.id, req.ip);
  }

  @Modulo('vehiculos_registrar')
  @Post('incidencias')
  @HttpCode(HttpStatus.CREATED)
  incidencia(@Body() dto: CrearIncidenciaDto, @CurrentUser() u: UsuarioActual, @Req() req: Request) {
    return this.servicio.crearIncidencia(dto, u?.id, req.ip);
  }

  @Modulo('vehiculos_registrar')
  @Post('siniestros')
  @HttpCode(HttpStatus.CREATED)
  siniestro(@Body() dto: CrearSiniestroDto, @CurrentUser() u: UsuarioActual, @Req() req: Request) {
    return this.servicio.crearSiniestro(dto, u?.id, req.ip);
  }

  @Modulo('vehiculos_registrar')
  @Put('actividades/:id/cierre')
  cerrar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CerrarActividadDto,
    @CurrentUser() u: UsuarioActual,
    @Req() req: Request,
  ) {
    return this.servicio.cerrar(id, dto, u?.id, req.ip);
  }

  @Modulo('vehiculos_validar')
  @Post('mantenimientos/:id/validar')
  validar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ValidarMantenimientoDto,
    @CurrentUser() u: UsuarioActual,
    @Req() req: Request,
  ) {
    return this.servicio.validarMantenimiento(id, dto, u?.id, req.ip);
  }

  @Modulo('vehiculos_registrar')
  @Put('entregas/:id/acta-firmada')
  actaFirmada(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ActaFirmadaDto,
    @CurrentUser() u: UsuarioActual,
    @Req() req: Request,
  ) {
    return this.servicio.subirActaFirmada(id, dto, u?.id, req.ip);
  }

  @Modulo('vehiculos_anular')
  @Put('actividades/:id/anular')
  anular(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: UsuarioActual, @Req() req: Request) {
    return this.servicio.anular(id, u?.id, req.ip);
  }
}
