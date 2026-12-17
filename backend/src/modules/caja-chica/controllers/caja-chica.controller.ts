import {
  BadRequestException, Body, Controller, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Post, Put, Query, Req, UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { ModuloGuard } from '@/common/guards/modulo.guard';
import { Modulo } from '@/common/decorators/modulo.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { CajaChicaService } from '../services/caja-chica.service';
import {
  ActivoDto, ActualizarCajaDto, ActualizarTipoGastoDto, AnularGastoDto, AprobadorDto, CajaDto, CrearGastoDto, CrearReposicionDto,
  MontoAprobacionDto, TipoGastoDto,
} from '../dto/caja-chica.dto';

const idCaja = (v?: string): number => {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw new BadRequestException('Elige la caja');
  return n;
};

/**
 * Registrar y ver. `caja_chica` (Registrar): el responsable registra gastos y ve SOLO sus cajas.
 * `caja_ver` (Ver cajas chicas): ve TODAS las cajas, solo lectura. Ver CajaChicaService.alcance.
 */
@Controller('caja-chica')
@UseGuards(JwtAuthGuard, ModuloGuard)
@Modulo('caja_chica', 'caja_ver')
export class CajaChicaController {
  constructor(private readonly servicio: CajaChicaService) {}

  @Get('cajas')
  cajas(@CurrentUser() u: any) {
    return this.servicio.misCajas(u);
  }

  /** Inicio: estadísticas de las cajas que el usuario ve (`meses` = 3, 6 o 12) */
  @Get('dashboard')
  dashboard(@CurrentUser() u: any, @Query('meses') meses?: string) {
    return this.servicio.dashboard(u, meses);
  }

  /** Tipos de gasto activos y el monto desde el cual se necesita aprobación */
  @Get('opciones')
  opciones() {
    return this.servicio.opciones();
  }

  @Get('cajas/:id/aprobadores')
  aprobadores(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: any) {
    return this.servicio.aprobadores(u, id);
  }

  @Get('gastos')
  gastos(
    @CurrentUser() u: any,
    @Query('caja_id') cajaId: string,
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
    @Query('estado') estado?: string,
  ) {
    return this.servicio.gastos(u, idCaja(cajaId), { desde, hasta, estado });
  }

  @Post('gastos')
  @Modulo('caja_chica')
  @HttpCode(HttpStatus.CREATED)
  crear(@Body() dto: CrearGastoDto, @CurrentUser() u: any, @Req() req: any) {
    return this.servicio.crearGasto(u, dto, req.ip);
  }

  @Put('gastos/:id/anular')
  @Modulo('caja_chica')
  anular(@Param('id', ParseIntPipe) id: number, @Body() dto: AnularGastoDto, @CurrentUser() u: any, @Req() req: any) {
    return this.servicio.anularGasto(u, id, dto, req.ip);
  }

  /** Rendición (formulario FOR-CON-01) de una caja: de un mes (`mes` = AAAA-MM) o de un período (`desde` / `hasta`) */
  @Get('rendicion')
  rendicion(@CurrentUser() u: any, @Query('caja_id') cajaId: string, @Query('mes') mes?: string, @Query('desde') desde?: string, @Query('hasta') hasta?: string) {
    return this.servicio.rendicion(u, idCaja(cajaId), { mes, desde, hasta });
  }
}

/** Caja (usuario exclusivo): repone las cajas a fin de mes. Ve todas las cajas. */
@Controller('caja-reposicion')
@UseGuards(JwtAuthGuard, ModuloGuard)
@Modulo('caja_reposicion')
export class CajaReposicionController {
  constructor(private readonly servicio: CajaChicaService) {}

  @Get('cajas')
  cajas() {
    return this.servicio.cajasParaReponer();
  }

  /** Gastos vigentes que todavía no fueron repuestos (hasta el fin del mes `periodo`, si se indica) */
  @Get('pendientes')
  pendientes(@Query('caja_id') cajaId: string, @Query('periodo') periodo?: string) {
    return this.servicio.pendientes(idCaja(cajaId), periodo);
  }

  @Get('historial')
  historial(@Query('caja_id') cajaId: string) {
    return this.servicio.historialReposiciones(idCaja(cajaId));
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  reponer(@Body() dto: CrearReposicionDto, @CurrentUser() u: any, @Req() req: any) {
    return this.servicio.reponer(u, dto, req.ip);
  }
}

/** Gestión: cajas (lugar, responsable, fondo), sus aprobadores y los tipos de gasto */
@Controller('caja-config')
@UseGuards(JwtAuthGuard, ModuloGuard)
@Modulo('caja_config')
export class CajaConfigController {
  constructor(private readonly servicio: CajaChicaService) {}

  @Get('opciones')
  opciones() {
    return this.servicio.opcionesConfig();
  }

  @Get('cajas')
  cajas() {
    return this.servicio.cajasConfig();
  }

  @Post('cajas')
  @HttpCode(HttpStatus.CREATED)
  crearCaja(@Body() dto: CajaDto, @CurrentUser() u: any, @Req() req: any) {
    return this.servicio.crearCaja(u, dto, req.ip);
  }

  @Put('cajas/:id')
  actualizarCaja(@Param('id', ParseIntPipe) id: number, @Body() dto: ActualizarCajaDto, @CurrentUser() u: any, @Req() req: any) {
    return this.servicio.actualizarCaja(u, id, dto, req.ip);
  }

  @Post('cajas/:id/aprobadores')
  @HttpCode(HttpStatus.CREATED)
  agregarAprobador(@Param('id', ParseIntPipe) id: number, @Body() dto: AprobadorDto, @CurrentUser() u: any, @Req() req: any) {
    return this.servicio.agregarAprobador(u, id, dto, req.ip);
  }

  @Put('aprobadores/:id')
  fijarAprobador(@Param('id', ParseIntPipe) id: number, @Body() dto: ActivoDto, @CurrentUser() u: any, @Req() req: any) {
    return this.servicio.fijarAprobadorActivo(u, id, dto.activo, req.ip);
  }

  @Get('tipos-gasto')
  tipos() {
    return this.servicio.tiposGasto();
  }

  @Post('tipos-gasto')
  @HttpCode(HttpStatus.CREATED)
  crearTipo(@Body() dto: TipoGastoDto, @CurrentUser() u: any, @Req() req: any) {
    return this.servicio.crearTipoGasto(u, dto, req.ip);
  }

  @Put('tipos-gasto/:id')
  actualizarTipo(@Param('id', ParseIntPipe) id: number, @Body() dto: ActualizarTipoGastoDto, @CurrentUser() u: any, @Req() req: any) {
    return this.servicio.actualizarTipoGasto(u, id, dto, req.ip);
  }

  @Get('monto-aprobacion')
  monto() {
    return this.servicio.montoAprobacion();
  }

  @Put('monto-aprobacion')
  fijarMonto(@Body() dto: MontoAprobacionDto, @CurrentUser() u: any, @Req() req: any) {
    return this.servicio.fijarMontoAprobacion(u, dto.valor, req.ip);
  }
}

/** Auxiliar contable: cajas con demasiadas reposiciones en el mes */
@Controller('caja-alertas')
@UseGuards(JwtAuthGuard, ModuloGuard)
@Modulo('caja_alertas')
export class CajaAlertasController {
  constructor(private readonly servicio: CajaChicaService) {}

  @Get()
  alertas(@Query('mes') mes?: string) {
    return this.servicio.alertas(mes);
  }
}
