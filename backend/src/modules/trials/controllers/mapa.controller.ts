import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { MapaService } from '../services/mapa.service';
import { CampaniaDto, FaseDto, ImagenCenterDto, LoteDto } from '../dto/trials.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { ModuloGuard } from '@/common/guards/modulo.guard';
import { Modulo } from '@/common/decorators/modulo.decorator';

/**
 * Mapa del center. Leer requiere el permiso `trials`; modificar (imagen, lotes, fases, campañas) requiere `trials_config`.
 */
@Controller('trials')
@UseGuards(JwtAuthGuard, ModuloGuard)
@Modulo('trials')
export class MapaController {
  constructor(private readonly service: MapaService) {}

  private ok(data: any) {
    return { success: true, data };
  }

  // ───────────── Lectura ─────────────
  @Get('campanias')
  async campanias() {
    return this.ok(await this.service.campanias());
  }

  @Get('centers')
  async centers() {
    return this.ok(await this.service.centers());
  }

  @Get('centers/:id/mapa')
  async mapa(@Param('id', ParseIntPipe) id: number, @Query('campania_id') campaniaId?: string) {
    return this.ok(await this.service.mapa(id, campaniaId ? Number(campaniaId) : undefined));
  }

  // ───────────── Edición (administrador) ─────────────
  @Post('campanias')
  @Modulo('trials_config')
  async crearCampania(@Body() dto: CampaniaDto) {
    return this.ok(await this.service.crearCampania(dto));
  }

  @Put('campanias/:id')
  @Modulo('trials_config')
  async actualizarCampania(@Param('id', ParseIntPipe) id: number, @Body() dto: CampaniaDto) {
    return this.ok(await this.service.actualizarCampania(id, dto));
  }

  @Put('campanias/:id/activar')
  @Modulo('trials_config')
  async activarCampania(@Param('id', ParseIntPipe) id: number) {
    return this.ok(await this.service.activarCampania(id));
  }

  @Put('campanias/:id/cerrar')
  @Modulo('trials_config')
  async cerrarCampania(@Param('id', ParseIntPipe) id: number) {
    return this.ok(await this.service.cerrarCampania(id));
  }

  @Put('centers/:id/imagen')
  @Modulo('trials_config')
  async subirImagen(@Param('id', ParseIntPipe) id: number, @Body() dto: ImagenCenterDto) {
    return this.ok(await this.service.subirImagen(id, dto.image));
  }

  @Post('centers/:id/lotes')
  @Modulo('trials_config')
  async crearLote(@Param('id', ParseIntPipe) id: number, @Body() dto: LoteDto) {
    return this.ok(await this.service.crearLote(id, dto));
  }

  @Put('lotes/:id')
  @Modulo('trials_config')
  async actualizarLote(@Param('id', ParseIntPipe) id: number, @Body() dto: LoteDto) {
    return this.ok(await this.service.actualizarLote(id, dto));
  }

  @Delete('lotes/:id')
  @Modulo('trials_config')
  async eliminarLote(@Param('id', ParseIntPipe) id: number) {
    return this.service.eliminarLote(id);
  }

  @Post('lotes/:id/fases')
  @Modulo('trials_config')
  async crearFase(@Param('id', ParseIntPipe) id: number, @Body() dto: FaseDto) {
    return this.ok(await this.service.crearFase(id, dto));
  }

  @Post('lotes/:id/fases/copiar')
  @Modulo('trials_config')
  async copiarFases(@Param('id', ParseIntPipe) id: number, @Body() body: { desde: number; hacia: number }) {
    return this.ok(await this.service.copiarFases(id, Number(body.desde), Number(body.hacia)));
  }

  @Put('fases/:id')
  @Modulo('trials_config')
  async actualizarFase(@Param('id', ParseIntPipe) id: number, @Body() dto: FaseDto) {
    return this.ok(await this.service.actualizarFase(id, dto));
  }

  @Delete('fases/:id')
  @Modulo('trials_config')
  async eliminarFase(@Param('id', ParseIntPipe) id: number) {
    return this.service.eliminarFase(id);
  }
}
