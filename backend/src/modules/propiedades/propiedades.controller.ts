import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Post, Put, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { ModuloGuard } from '@/common/guards/modulo.guard';
import { Modulo } from '@/common/decorators/modulo.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { PropiedadesService } from './propiedades.service';
import { PropiedadesEstadoService } from './propiedades.estado';

const VER = ['prop_inventario', 'prop_pedidos', 'prop_equipos', 'prop_combustible', 'prop_lotes', 'prop_config'];

/**
 * API de Propiedades. Las pantallas piden TODO el estado de una vez (GET /propiedades/estado, ya filtrado por el alcance
 * del usuario) y cada acción es un POST/PUT/PATCH. Cada ruta pide el permiso de su submódulo.
 */
@Controller('propiedades')
@UseGuards(JwtAuthGuard, ModuloGuard)
@Modulo(...VER)
export class PropiedadesController {
  constructor(
    private readonly servicio: PropiedadesService,
    private readonly lecturas: PropiedadesEstadoService,
  ) {}

  @Get('estado')
  estado(@CurrentUser() u: any) {
    return this.lecturas.estado(u);
  }

  // ── Configuración ──
  @Post('listas') @Modulo('prop_config') @HttpCode(HttpStatus.CREATED)
  crearValor(@Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.crearValor(u, d, r.ip); }

  @Put('listas/:id') @Modulo('prop_config')
  renombrarValor(@Param('id', ParseIntPipe) id: number, @Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.renombrarValor(u, id, d, r.ip); }

  @Put('listas/:id/alternar') @Modulo('prop_config')
  alternarValor(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: any, @Req() r: any) { return this.servicio.alternarValor(u, id, r.ip); }

  @Put('propiedades/:id/personal') @Modulo('prop_config')
  personal(@Param('id', ParseIntPipe) id: number, @Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.guardarPersonalPropiedad(u, id, d, r.ip); }

  // ── Inventario ──
  @Post('depositos') @Modulo('prop_inventario_registrar') @HttpCode(HttpStatus.CREATED)
  crearDeposito(@Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.guardarDeposito(u, { ...d, id: undefined }, r.ip); }

  @Put('depositos/:id') @Modulo('prop_inventario_registrar')
  editarDeposito(@Param('id', ParseIntPipe) id: number, @Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.guardarDeposito(u, { ...d, id }, r.ip); }

  @Post('items') @Modulo('prop_inventario_registrar') @HttpCode(HttpStatus.CREATED)
  crearItem(@Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.guardarItem(u, { ...d, id: undefined }, r.ip); }

  @Put('items/:id') @Modulo('prop_inventario_registrar')
  editarItem(@Param('id', ParseIntPipe) id: number, @Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.guardarItem(u, { ...d, id }, r.ip); }

  @Post('entradas') @Modulo('prop_inventario_registrar') @HttpCode(HttpStatus.CREATED)
  entrada(@Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.registrarEntrada(u, d, r.ip); }

  @Put('entradas/:id/pagada') @Modulo('prop_inventario_registrar')
  pagada(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: any, @Req() r: any) { return this.servicio.marcarEntradaPagada(u, id, r.ip); }

  @Post('salidas') @Modulo('prop_inventario_registrar') @HttpCode(HttpStatus.CREATED)
  salida(@Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.registrarSalida(u, d, r.ip); }

  @Post('salidas/:id/anular') @Modulo('prop_inventario_registrar')
  anular(@Param('id', ParseIntPipe) id: number, @Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.anularSalida(u, id, d, r.ip); }

  @Post('salidas/:id/devolver') @Modulo('prop_inventario_registrar')
  devolver(@Param('id', ParseIntPipe) id: number, @Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.devolverItem(u, id, d, r.ip); }

  @Post('traspasos') @Modulo('prop_inventario_registrar') @HttpCode(HttpStatus.CREATED)
  traspaso(@Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.registrarTraspaso(u, d, r.ip); }

  @Post('ajustes') @Modulo('prop_inventario_registrar') @HttpCode(HttpStatus.CREATED)
  ajuste(@Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.registrarAjuste(u, d, r.ip); }

  @Post('incidentes') @Modulo('prop_inventario_registrar') @HttpCode(HttpStatus.CREATED)
  incidente(@Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.registrarIncidente(u, d, r.ip); }

  @Post('conteos') @Modulo('prop_inventario_registrar') @HttpCode(HttpStatus.CREATED)
  abrirConteo(@Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.abrirConteo(u, d, r.ip); }

  @Put('conteos/:id/linea') @Modulo('prop_inventario_registrar')
  anotarConteo(@Param('id', ParseIntPipe) id: number, @Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.anotarConteo(u, id, d, r.ip); }

  @Post('conteos/:id/cerrar') @Modulo('prop_inventario_registrar')
  cerrarConteo(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: any, @Req() r: any) { return this.servicio.cerrarConteo(u, id, r.ip); }

  // ── Solicitud de insumos ──
  @Post('pedidos') @Modulo('prop_pedidos') @HttpCode(HttpStatus.CREATED)
  pedido(@Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.crearPedido(u, d, r.ip); }

  @Post('pedidos/:id/resolver') @Modulo('prop_pedidos_aprobar')
  resolver(@Param('id', ParseIntPipe) id: number, @Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.resolverPedido(u, id, d, r.ip); }

  @Post('pedidos/:id/cancelar') @Modulo('prop_pedidos')
  cancelar(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: any, @Req() r: any) { return this.servicio.cancelarPedido(u, id, r.ip); }

  @Post('pedidos/:id/atender') @Modulo('prop_inventario_registrar')
  atender(@Param('id', ParseIntPipe) id: number, @Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.atenderPedido(u, id, d, r.ip); }

  // ── Equipos y mantenimiento ──
  @Post('equipos') @Modulo('prop_equipos_registrar') @HttpCode(HttpStatus.CREATED)
  habilitar(@Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.habilitarEquipo(u, d, r.ip); }

  @Put('equipos/:id') @Modulo('prop_equipos_registrar')
  equipo(@Param('id', ParseIntPipe) id: number, @Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.guardarEquipo(u, id, d, r.ip); }

  @Put('equipos/:id/estado') @Modulo('prop_equipos_registrar')
  estadoEquipo(@Param('id', ParseIntPipe) id: number, @Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.cambiarEstadoEquipo(u, id, d, r.ip); }

  @Post('bitacora') @Modulo('prop_equipos_registrar') @HttpCode(HttpStatus.CREATED)
  bitacora(@Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.registrarBitacora(u, d, r.ip); }

  @Post('tareas') @Modulo('prop_equipos_registrar') @HttpCode(HttpStatus.CREATED)
  crearTarea(@Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.guardarTarea(u, { ...d, id: undefined }, r.ip); }

  @Put('tareas/:id') @Modulo('prop_equipos_registrar')
  editarTarea(@Param('id', ParseIntPipe) id: number, @Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.guardarTarea(u, { ...d, id }, r.ip); }

  @Put('tareas/:id/alternar') @Modulo('prop_equipos_registrar')
  alternarTarea(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: any, @Req() r: any) { return this.servicio.alternarTarea(u, id, r.ip); }

  @Post('mantenimientos') @Modulo('prop_equipos_registrar') @HttpCode(HttpStatus.CREATED)
  mantenimiento(@Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.registrarMantenimiento(u, d, r.ip); }

  // ── Combustible ──
  @Post('cargas') @Modulo('prop_combustible_registrar') @HttpCode(HttpStatus.CREATED)
  carga(@Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.registrarCarga(u, d, r.ip); }

  // ── Lotes y campañas ──
  @Post('lotes') @Modulo('prop_lotes_registrar') @HttpCode(HttpStatus.CREATED)
  crearLote(@Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.guardarLote(u, { ...d, id: undefined }, r.ip); }

  @Post('lotes/dividir') @Modulo('prop_lotes_registrar') @HttpCode(HttpStatus.CREATED)
  dividirLote(@Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.dividirLote(u, d, r.ip); }

  @Put('lotes/:id') @Modulo('prop_lotes_registrar')
  editarLote(@Param('id', ParseIntPipe) id: number, @Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.guardarLote(u, { ...d, id }, r.ip); }

  @Post('campanas') @Modulo('prop_config') @HttpCode(HttpStatus.CREATED)
  campana(@Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.guardarCampana(u, d, r.ip); }

  @Post('campanas/:id/cerrar') @Modulo('prop_config')
  cerrarCampana(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: any, @Req() r: any) { return this.servicio.cerrarCampana(u, id, r.ip); }

  @Put('lotes-campana') @Modulo('prop_lotes_registrar')
  loteCampana(@Body() d: any, @CurrentUser() u: any, @Req() r: any) { return this.servicio.guardarLoteCampana(u, d, r.ip); }
}
