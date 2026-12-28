import {
  Body,
  Controller,
  Delete,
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
import { ContactosService } from '../services/contactos.service';
import { PersonalService } from '../services/personal.service';
import { DocumentosService } from '../services/documentos.service';
import { RecInventarioService } from '../services/inventario.service';
import { ReportesService } from '../services/reportes.service';
import type { GuardarContactoDto } from '../dto/contactos.dto';
import type { GuardarFichaDto, SubirDocumentoDto } from '../dto/personal.dto';
import type { CrearDocumentoDto, SubirArchivoDto } from '../dto/documentos.dto';
import type { AnularMovimientoDto, CrearEntradaDto, CrearSalidaDto, GuardarItemDto } from '../dto/inventario.dto';

type Usuario = { id: number };
type Peticion = { ip?: string };
type Consulta = Record<string, string | undefined>;

const VER = ['rec_contactos', 'rec_personal', 'rec_documentos', 'rec_inventario', 'rec_reportes'];

@Controller('recepcion')
@UseGuards(JwtAuthGuard, ModuloGuard)
@Modulo(...VER)
export class RecepcionController {
  constructor(
    private readonly contactosServicio: ContactosService,
    private readonly personalServicio: PersonalService,
    private readonly documentos: DocumentosService,
    private readonly inventario: RecInventarioService,
    private readonly reportes: ReportesService,
  ) {}

  @Get('inicio')
  inicio(@CurrentUser() u: Usuario) {
    return this.reportes.inicio(u);
  }

  @Get('reportes')
  @Modulo('rec_reportes')
  datosReportes(@Query() q: Consulta, @CurrentUser() u: Usuario) {
    return this.reportes.datos(u, { desde: q?.desde, hasta: q?.hasta });
  }

  @Get('contactos')
  @Modulo('rec_contactos')
  contactos() {
    return this.contactosServicio.contactos();
  }

  @Post('contactos')
  @Modulo('rec_contactos_registrar')
  @HttpCode(HttpStatus.CREATED)
  crearContacto(@Body() d: GuardarContactoDto, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.contactosServicio.guardarContacto(u, { ...d, id: undefined }, r.ip);
  }

  @Put('contactos/:id')
  @Modulo('rec_contactos_registrar')
  editarContacto(
    @Param('id', ParseIntPipe) id: number,
    @Body() d: GuardarContactoDto,
    @CurrentUser() u: Usuario,
    @Req() r: Peticion,
  ) {
    return this.contactosServicio.guardarContacto(u, { ...d, id }, r.ip);
  }

  @Put('contactos/:id/alternar')
  @Modulo('rec_contactos_registrar')
  alternarContacto(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.contactosServicio.alternarContacto(u, id, r.ip);
  }

  @Get('personal')
  @Modulo('rec_personal')
  personal(@CurrentUser() u: Usuario) {
    return this.personalServicio.personal(u);
  }

  @Put('personal/:id')
  @Modulo('rec_personal_editar')
  guardarFicha(
    @Param('id', ParseIntPipe) id: number,
    @Body() d: GuardarFichaDto,
    @CurrentUser() u: Usuario,
    @Req() r: Peticion,
  ) {
    return this.personalServicio.guardarFicha(u, id, d, r.ip);
  }

  @Get('personal/:id/documento/:tipo')
  @Modulo('rec_personal_documentos')
  verDocumento(
    @Param('id', ParseIntPipe) id: number,
    @Param('tipo') tipo: string,
    @CurrentUser() u: Usuario,
    @Req() r: Peticion,
  ) {
    return this.personalServicio.urlDocumento(u, id, tipo, r.ip);
  }

  @Post('personal/:id/documento/:tipo')
  @Modulo('rec_personal_documentos')
  @HttpCode(HttpStatus.CREATED)
  subirDocumento(
    @Param('id', ParseIntPipe) id: number,
    @Param('tipo') tipo: string,
    @Body() d: SubirDocumentoDto,
    @CurrentUser() u: Usuario,
    @Req() r: Peticion,
  ) {
    return this.personalServicio.subirDocumento(u, id, tipo, d?.file, r.ip);
  }

  @Delete('personal/:id/documento/:tipo')
  @Modulo('rec_personal_documentos')
  quitarDocumento(
    @Param('id', ParseIntPipe) id: number,
    @Param('tipo') tipo: string,
    @CurrentUser() u: Usuario,
    @Req() r: Peticion,
  ) {
    return this.personalServicio.quitarDocumento(u, id, tipo, r.ip);
  }

  @Get('documentos')
  @Modulo('rec_documentos')
  listarDocumentos(@Query() q: Consulta) {
    return this.documentos.listar({
      desde: q?.desde,
      hasta: q?.hasta,
      direccion: q?.direccion,
      q: q?.q,
      pagina: Number(q?.pagina) || 1,
      porPagina: Number(q?.porPagina) || 25,
    });
  }

  @Get('documentos/opciones')
  @Modulo('rec_documentos_registrar')
  opcionesDocumentos() {
    return this.documentos.opciones();
  }

  @Post('documentos')
  @Modulo('rec_documentos_registrar')
  @HttpCode(HttpStatus.CREATED)
  crearDocumento(@Body() d: CrearDocumentoDto, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.documentos.crear(u, d, r.ip);
  }

  @Post('documentos/archivo')
  @Modulo('rec_documentos_registrar')
  @HttpCode(HttpStatus.CREATED)
  subirArchivoDocumento(@Body() d: SubirArchivoDto) {
    return this.documentos.subirArchivo(d?.file);
  }

  @Get('documentos/:id/archivos')
  @Modulo('rec_documentos')
  archivosDocumento(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.documentos.archivosDe(u, id, r.ip);
  }

  @Get('inventario/items')
  @Modulo('rec_inventario')
  items() {
    return this.inventario.items();
  }

  @Get('inventario/opciones')
  @Modulo('rec_inventario_registrar')
  opcionesInventario() {
    return this.inventario.opciones();
  }

  @Post('inventario/items')
  @Modulo('rec_inventario_registrar')
  @HttpCode(HttpStatus.CREATED)
  crearItem(@Body() d: GuardarItemDto, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.inventario.guardarItem(u, { ...d, id: undefined }, r.ip);
  }

  @Put('inventario/items/:id')
  @Modulo('rec_inventario_registrar')
  editarItem(
    @Param('id', ParseIntPipe) id: number,
    @Body() d: GuardarItemDto,
    @CurrentUser() u: Usuario,
    @Req() r: Peticion,
  ) {
    return this.inventario.guardarItem(u, { ...d, id }, r.ip);
  }

  @Put('inventario/items/:id/alternar')
  @Modulo('rec_inventario_registrar')
  alternarItem(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.inventario.alternarItem(u, id, r.ip);
  }

  @Get('inventario/entradas')
  @Modulo('rec_inventario')
  entradas(@Query() q: Consulta) {
    return this.inventario.entradas({
      desde: q?.desde,
      hasta: q?.hasta,
      q: q?.q,
      estado: q?.estado,
      pagina: Number(q?.pagina) || 1,
      porPagina: Number(q?.porPagina) || 25,
    });
  }

  @Post('inventario/entradas')
  @Modulo('rec_inventario_registrar')
  @HttpCode(HttpStatus.CREATED)
  crearEntrada(@Body() d: CrearEntradaDto, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.inventario.crearEntrada(u, d, r.ip);
  }

  @Put('inventario/entradas/:id/anular')
  @Modulo('rec_inventario_registrar')
  anularEntrada(
    @Param('id', ParseIntPipe) id: number,
    @Body() d: AnularMovimientoDto,
    @CurrentUser() u: Usuario,
    @Req() r: Peticion,
  ) {
    return this.inventario.anularEntrada(u, id, d, r.ip);
  }

  @Get('inventario/salidas')
  @Modulo('rec_inventario')
  salidas(@Query() q: Consulta) {
    return this.inventario.salidas({
      desde: q?.desde,
      hasta: q?.hasta,
      q: q?.q,
      estado: q?.estado,
      pagina: Number(q?.pagina) || 1,
      porPagina: Number(q?.porPagina) || 25,
    });
  }

  @Post('inventario/salidas')
  @Modulo('rec_inventario_registrar')
  @HttpCode(HttpStatus.CREATED)
  crearSalida(@Body() d: CrearSalidaDto, @CurrentUser() u: Usuario, @Req() r: Peticion) {
    return this.inventario.crearSalida(u, d, r.ip);
  }

  @Put('inventario/salidas/:id/anular')
  @Modulo('rec_inventario_registrar')
  anularSalida(
    @Param('id', ParseIntPipe) id: number,
    @Body() d: AnularMovimientoDto,
    @CurrentUser() u: Usuario,
    @Req() r: Peticion,
  ) {
    return this.inventario.anularSalida(u, id, d, r.ip);
  }
}
