import {
  Body,
  Controller,
  Get,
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
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { ModuloGuard } from '@/common/guards/modulo.guard';
import { Modulo } from '@/common/decorators/modulo.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { EstadoService } from '../services/estado.service';
import { BitacoraService } from '../services/bitacora.service';
import { ConfiguracionService } from '../services/configuracion.service';
import { InventarioService } from '../services/inventario.service';
import { EquiposService } from '../services/equipos.service';
import { SolicitudesService } from '../services/solicitudes.service';
import { LotesService } from '../services/lotes.service';
import type { Usuario } from '../services/contexto.service';
import type {
  CrearValorDto,
  RenombrarValorDto,
  GuardarPersonalPropiedadDto,
  GuardarPersonaDto,
} from '../dto/configuracion.dto';
import type {
  GuardarDepositoDto,
  GuardarItemDto,
  RegistrarEntradaDto,
  RegistrarSalidaDto,
  AnularSalidaDto,
  DevolverItemDto,
  RegistrarTraspasoDto,
  RegistrarAjusteDto,
  RegistrarIncidenteDto,
  AbrirConteoDto,
  AnotarConteoDto,
} from '../dto/inventario.dto';
import type {
  HabilitarEquipoDto,
  GuardarEquipoDto,
  CambiarEstadoEquipoDto,
  RegistrarBitacoraDto,
  GuardarTareaDto,
  RegistrarMantenimientoDto,
  RegistrarCargaDto,
} from '../dto/equipos.dto';
import type { CrearSolicitudDto, ReenviarSolicitudDto, ResolverSolicitudDto } from '../dto/solicitudes.dto';
import type { GuardarLoteDto, DividirLoteDto, GuardarCampanaDto, GuardarLoteCampanaDto } from '../dto/lotes.dto';

type Peticion = { ip?: string };

const VER = [
  'prop_inventario',
  'prop_equipos',
  'prop_combustible',
  'prop_lotes',
  'prop_config',
  'prop_personal',
  'prop_reportes',
  'prop_solicitudes',
  'prop_solicitudes_aprobar',
];

@Controller('propiedades')
@UseGuards(JwtAuthGuard, ModuloGuard)
@Modulo(...VER)
export class PropiedadesController {
  constructor(
    private readonly configuracion: ConfiguracionService,
    private readonly inventario: InventarioService,
    private readonly equipos: EquiposService,
    private readonly solicitudes: SolicitudesService,
    private readonly lotes: LotesService,
    private readonly lecturas: EstadoService,
    private readonly registrosBitacora: BitacoraService,
  ) {}

  @Get('estado')
  estado(@CurrentUser() u: Usuario) {
    return this.lecturas.estado(u);
  }

  @Get('bitacora')
  @Modulo('prop_bitacora')
  verBitacora(@Query() q: Record<string, unknown>, @CurrentUser() u: Usuario) {
    const n = (v: unknown) => (v != null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : null);
    const f = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);
    return this.registrosBitacora.registros(u, {
      desde: f(q?.desde),
      hasta: f(q?.hasta),
      propiedadId: n(q?.propiedadId),
      usuarioId: n(q?.usuarioId),
      limite: n(q?.limite) ?? undefined,
    });
  }

  @Post('listas')
  @Modulo('prop_config')
  @HttpCode(HttpStatus.CREATED)
  crearValor(@Body() d: CrearValorDto, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.configuracion.crearValor(u, d, r.ip);
  }

  @Put('listas/:id')
  @Modulo('prop_config')
  renombrarValor(
    @Param('id', ParseIntPipe) id: number,
    @Body() d: RenombrarValorDto,
    @CurrentUser() u: Usuario,
    @Req() r: Peticion,
  ) {
    return this.configuracion.renombrarValor(u, id, d, r.ip);
  }

  @Put('listas/:id/alternar')
  @Modulo('prop_config')
  alternarValor(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.configuracion.alternarValor(u, id, r.ip);
  }

  @Put('propiedades/:id/personal')
  @Modulo('prop_encargados')
  personal(
    @Param('id', ParseIntPipe) id: number,
    @Body() d: GuardarPersonalPropiedadDto,
    @CurrentUser() u: Usuario,
    @Req() r: Peticion,
  ) {
    return this.configuracion.guardarPersonalPropiedad(u, id, d, r.ip);
  }

  @Post('personas')
  @Modulo('prop_personal')
  @HttpCode(HttpStatus.CREATED)
  crearPersona(@Body() d: GuardarPersonaDto, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.configuracion.guardarPersona(u, { ...d, id: undefined }, r.ip);
  }

  @Put('personas/:id')
  @Modulo('prop_personal')
  editarPersona(
    @Param('id', ParseIntPipe) id: number,
    @Body() d: GuardarPersonaDto,
    @CurrentUser() u: Usuario,
    @Req() r: Peticion,
  ) {
    return this.configuracion.guardarPersona(u, { ...d, id }, r.ip);
  }

  @Put('personas/:id/alternar')
  @Modulo('prop_personal')
  alternarPersona(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.configuracion.alternarPersona(u, id, r.ip);
  }

  @Post('depositos')
  @Modulo('prop_inventario_registrar')
  @HttpCode(HttpStatus.CREATED)
  crearDeposito(@Body() d: GuardarDepositoDto, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.inventario.guardarDeposito(u, { ...d, id: undefined }, r.ip);
  }

  @Put('depositos/:id')
  @Modulo('prop_inventario_registrar')
  editarDeposito(
    @Param('id', ParseIntPipe) id: number,
    @Body() d: GuardarDepositoDto,
    @CurrentUser() u: Usuario,
    @Req() r: Peticion,
  ) {
    return this.inventario.guardarDeposito(u, { ...d, id }, r.ip);
  }

  @Post('items')
  @Modulo('prop_inventario_registrar')
  @HttpCode(HttpStatus.CREATED)
  crearItem(@Body() d: GuardarItemDto, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.inventario.guardarItem(u, { ...d, id: undefined }, r.ip);
  }

  @Put('items/:id')
  @Modulo('prop_inventario_registrar')
  editarItem(
    @Param('id', ParseIntPipe) id: number,
    @Body() d: GuardarItemDto,
    @CurrentUser() u: Usuario,
    @Req() r: Peticion,
  ) {
    return this.inventario.guardarItem(u, { ...d, id }, r.ip);
  }

  @Post('entradas')
  @Modulo('prop_inventario_registrar')
  @HttpCode(HttpStatus.CREATED)
  entrada(@Body() d: RegistrarEntradaDto, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.inventario.registrarEntrada(u, d, r.ip);
  }

  @Put('entradas/:id/pagada')
  @Modulo('prop_inventario_registrar')
  pagada(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.inventario.marcarEntradaPagada(u, id, r.ip);
  }

  @Post('salidas')
  @Modulo('prop_inventario_registrar')
  @HttpCode(HttpStatus.CREATED)
  salida(@Body() d: RegistrarSalidaDto, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.inventario.registrarSalida(u, d, r.ip);
  }

  @Post('salidas/:id/anular')
  @Modulo('prop_inventario_registrar')
  anular(
    @Param('id', ParseIntPipe) id: number,
    @Body() d: AnularSalidaDto,
    @CurrentUser() u: Usuario,
    @Req() r: Peticion,
  ) {
    return this.inventario.anularSalida(u, id, d, r.ip);
  }

  @Post('salidas/:id/devolver')
  @Modulo('prop_inventario_registrar')
  devolver(
    @Param('id', ParseIntPipe) id: number,
    @Body() d: DevolverItemDto,
    @CurrentUser() u: Usuario,
    @Req() r: Peticion,
  ) {
    return this.inventario.devolverItem(u, id, d, r.ip);
  }

  @Post('traspasos')
  @Modulo('prop_inventario_registrar')
  @HttpCode(HttpStatus.CREATED)
  traspaso(@Body() d: RegistrarTraspasoDto, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.inventario.registrarTraspaso(u, d, r.ip);
  }

  @Post('ajustes')
  @Modulo('prop_control_stock')
  @HttpCode(HttpStatus.CREATED)
  ajuste(@Body() d: RegistrarAjusteDto, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.inventario.registrarAjuste(u, d, r.ip);
  }

  @Post('incidentes')
  @Modulo('prop_control_stock')
  @HttpCode(HttpStatus.CREATED)
  incidente(@Body() d: RegistrarIncidenteDto, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.inventario.registrarIncidente(u, d, r.ip);
  }

  @Post('conteos')
  @Modulo('prop_control_stock')
  @HttpCode(HttpStatus.CREATED)
  abrirConteo(@Body() d: AbrirConteoDto, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.inventario.abrirConteo(u, d, r.ip);
  }

  @Put('conteos/:id/linea')
  @Modulo('prop_control_stock')
  anotarConteo(
    @Param('id', ParseIntPipe) id: number,
    @Body() d: AnotarConteoDto,
    @CurrentUser() u: Usuario,
    @Req() r: Peticion,
  ) {
    return this.inventario.anotarConteo(u, id, d, r.ip);
  }

  @Post('conteos/:id/cerrar')
  @Modulo('prop_control_stock')
  cerrarConteo(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.inventario.cerrarConteo(u, id, r.ip);
  }

  @Post('equipos')
  @Modulo('prop_equipos_registrar')
  @HttpCode(HttpStatus.CREATED)
  habilitar(@Body() d: HabilitarEquipoDto, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.equipos.habilitarEquipo(u, d, r.ip);
  }

  @Put('equipos/:id')
  @Modulo('prop_equipos_registrar')
  equipo(
    @Param('id', ParseIntPipe) id: number,
    @Body() d: GuardarEquipoDto,
    @CurrentUser() u: Usuario,
    @Req() r: Peticion,
  ) {
    return this.equipos.guardarEquipo(u, id, d, r.ip);
  }

  @Put('equipos/:id/estado')
  @Modulo('prop_equipos_registrar')
  estadoEquipo(
    @Param('id', ParseIntPipe) id: number,
    @Body() d: CambiarEstadoEquipoDto,
    @CurrentUser() u: Usuario,
    @Req() r: Peticion,
  ) {
    return this.equipos.cambiarEstadoEquipo(u, id, d, r.ip);
  }

  @Post('bitacora')
  @Modulo('prop_equipos_registrar')
  @HttpCode(HttpStatus.CREATED)
  bitacora(@Body() d: RegistrarBitacoraDto, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.equipos.registrarBitacora(u, d, r.ip);
  }

  @Post('tareas')
  @Modulo('prop_equipos_registrar')
  @HttpCode(HttpStatus.CREATED)
  crearTarea(@Body() d: GuardarTareaDto, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.equipos.guardarTarea(u, { ...d, id: undefined }, r.ip);
  }

  @Put('tareas/:id')
  @Modulo('prop_equipos_registrar')
  editarTarea(
    @Param('id', ParseIntPipe) id: number,
    @Body() d: GuardarTareaDto,
    @CurrentUser() u: Usuario,
    @Req() r: Peticion,
  ) {
    return this.equipos.guardarTarea(u, { ...d, id }, r.ip);
  }

  @Put('tareas/:id/alternar')
  @Modulo('prop_equipos_registrar')
  alternarTarea(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.equipos.alternarTarea(u, id, r.ip);
  }

  @Post('mantenimientos')
  @Modulo('prop_equipos_registrar')
  @HttpCode(HttpStatus.CREATED)
  mantenimiento(@Body() d: RegistrarMantenimientoDto, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.equipos.registrarMantenimiento(u, d, r.ip);
  }

  @Post('solicitudes')
  @Modulo('prop_solicitudes')
  @HttpCode(HttpStatus.CREATED)
  crearSolicitud(@Body() d: CrearSolicitudDto, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.solicitudes.crearSolicitud(u, d, r.ip);
  }

  @Post('solicitudes/:id/cancelar')
  @Modulo('prop_solicitudes')
  cancelarSolicitud(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.solicitudes.cancelarSolicitud(u, id, r.ip);
  }

  @Post('solicitudes/:id/reenviar')
  @Modulo('prop_solicitudes')
  reenviarSolicitud(
    @Param('id', ParseIntPipe) id: number,
    @Body() d: ReenviarSolicitudDto,
    @CurrentUser() u: Usuario,
    @Req() r: Peticion,
  ) {
    return this.solicitudes.reenviarSolicitud(u, id, d, r.ip);
  }

  @Post('solicitudes/:id/resolver')
  @Modulo('prop_solicitudes_aprobar')
  resolverSolicitud(
    @Param('id', ParseIntPipe) id: number,
    @Body() d: ResolverSolicitudDto,
    @CurrentUser() u: Usuario,
    @Req() r: Peticion,
  ) {
    return this.solicitudes.resolverSolicitud(u, id, d, r.ip);
  }

  @Post('cargas')
  @Modulo('prop_combustible_registrar')
  @HttpCode(HttpStatus.CREATED)
  carga(@Body() d: RegistrarCargaDto, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.equipos.registrarCarga(u, d, r.ip);
  }

  @Post('lotes')
  @Modulo('prop_lotes_registrar')
  @HttpCode(HttpStatus.CREATED)
  crearLote(@Body() d: GuardarLoteDto, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.lotes.guardarLote(u, { ...d, id: undefined }, r.ip);
  }

  @Post('lotes/dividir')
  @Modulo('prop_lotes_registrar')
  @HttpCode(HttpStatus.CREATED)
  dividirLote(@Body() d: DividirLoteDto, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.lotes.dividirLote(u, d, r.ip);
  }

  @Put('lotes/:id')
  @Modulo('prop_lotes_registrar')
  editarLote(
    @Param('id', ParseIntPipe) id: number,
    @Body() d: GuardarLoteDto,
    @CurrentUser() u: Usuario,
    @Req() r: Peticion,
  ) {
    return this.lotes.guardarLote(u, { ...d, id }, r.ip);
  }

  @Post('campanas')
  @Modulo('prop_config')
  @HttpCode(HttpStatus.CREATED)
  campana(@Body() d: GuardarCampanaDto, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.lotes.guardarCampana(u, d, r.ip);
  }

  @Post('campanas/:id/cerrar')
  @Modulo('prop_config')
  cerrarCampana(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.lotes.cerrarCampana(u, id, r.ip);
  }

  @Put('lotes-campana')
  @Modulo('prop_lotes_registrar')
  loteCampana(@Body() d: GuardarLoteCampanaDto, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.lotes.guardarLoteCampana(u, d, r.ip);
  }
}
