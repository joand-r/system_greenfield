import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { SolicitudService } from '../services/solicitud.service';
import {
  AgendarSolicitudDto,
  CrearSolicitudDto,
  RechazarSolicitudDto,
  ReservarSolicitudDto,
} from '../dto/solicitud.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { ModuloGuard } from '@/common/guards/modulo.guard';
import { Modulo } from '@/common/decorators/modulo.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { CatalogoVehiculoService } from '@/modules/vehiculos/catalogos-vehiculo/services/catalogo-vehiculo.service';
import { UsuarioActual } from '@/common/tipos/usuario';
import type { Request } from 'express';

@Controller('mi-vehiculo')
@UseGuards(JwtAuthGuard, ModuloGuard)
@Modulo('mi_vehiculo')
export class MiVehiculoController {
  constructor(
    private readonly servicio: SolicitudService,
    private readonly catalogos: CatalogoVehiculoService,
  ) {}

  @Get()
  miVehiculo(@CurrentUser() u: UsuarioActual) {
    return this.servicio.miVehiculo(u.id);
  }

  @Get('opciones')
  async opciones() {
    const [talleres, tipos] = await Promise.all([
      this.catalogos.listar('taller', true),
      this.catalogos.listar('tipo_mantenimiento', true),
    ]);
    return {
      talleres: talleres.map((t) => ({ id: t.id, nombre: t.nombre, direccion: t.direccion })),
      tipos_mantenimiento: tipos.map((t) => ({ id: t.id, nombre: t.nombre, detalle: t.detalle })),
    };
  }

  @Get('vehiculos/:id/preparar')
  preparar(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: UsuarioActual) {
    return this.servicio.preparar(u.id, id);
  }

  @Post('vehiculos/:id/solicitudes')
  @HttpCode(HttpStatus.CREATED)
  crear(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CrearSolicitudDto,
    @CurrentUser() u: UsuarioActual,
    @Req() req: Request,
    @Headers('idempotency-key') clave?: string,
  ) {
    return this.servicio.crear(u.id, id, dto, req.ip, clave);
  }

  @Put('solicitudes/:id/cancelar')
  cancelar(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: UsuarioActual, @Req() req: Request) {
    return this.servicio.cancelar(u.id, id, req.ip);
  }
}

@Controller('control-vehicular/solicitudes')
@UseGuards(JwtAuthGuard, ModuloGuard)
@Modulo('vehiculos')
export class SolicitudesOperadorController {
  constructor(private readonly servicio: SolicitudService) {}

  @Get()
  listar(@Query('estado') estado?: string, @Query('activo_id') activo_id?: string) {
    return this.servicio.listar({ estado, activo_id });
  }

  @Get('pendientes/cantidad')
  cantidad() {
    return this.servicio.cantidadPorAtender();
  }

  @Get('vehiculos/:id/preparar')
  preparar(@Param('id', ParseIntPipe) id: number) {
    return this.servicio.prepararOperador(id);
  }

  @Modulo('vehiculos_registrar')
  @Post('vehiculos/:id')
  @HttpCode(HttpStatus.CREATED)
  crearComoEncargado(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CrearSolicitudDto,
    @CurrentUser() u: UsuarioActual,
    @Req() req: Request,
  ) {
    return this.servicio.crearComoEncargado(u.id, id, dto, req.ip);
  }

  @Get(':id')
  obtener(@Param('id', ParseIntPipe) id: number) {
    return this.servicio.obtener(id);
  }

  @Modulo('vehiculos_validar')
  @Put(':id/reservar')
  reservar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReservarSolicitudDto,
    @CurrentUser() u: UsuarioActual,
    @Req() req: Request,
  ) {
    return this.servicio.reservar(id, dto, u?.id, req.ip);
  }

  @Modulo('vehiculos_validar')
  @Put(':id/agendar')
  agendar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AgendarSolicitudDto,
    @CurrentUser() u: UsuarioActual,
    @Req() req: Request,
  ) {
    return this.servicio.agendar(id, dto, u?.id, req.ip);
  }

  @Modulo('vehiculos_validar')
  @Put(':id/rechazar')
  rechazar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RechazarSolicitudDto,
    @CurrentUser() u: UsuarioActual,
    @Req() req: Request,
  ) {
    return this.servicio.rechazar(id, dto, u?.id, req.ip);
  }

  @Modulo('vehiculos_validar')
  @Post(':id/convertir')
  @HttpCode(HttpStatus.CREATED)
  convertir(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: UsuarioActual, @Req() req: Request) {
    return this.servicio.convertir(id, u?.id, req.ip);
  }
}
