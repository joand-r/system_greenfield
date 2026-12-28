import { Controller, Get, Post, Put, Delete, Body, Param, Query, ParseIntPipe, UseGuards, Req } from '@nestjs/common';
import { LineaService } from '../services/linea.service';
import { CreateLineaDto, DatosLinea } from '../dto/create-linea.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { ModuloGuard } from '@/common/guards/modulo.guard';
import { Modulo } from '@/common/decorators/modulo.decorator';
import { UsuarioActual } from '@/common/tipos/usuario';
import type { Request } from 'express';

@Controller('lineas')
@UseGuards(JwtAuthGuard, ModuloGuard)
@Modulo('lineas')
export class LineaController {
  constructor(private readonly lineaService: LineaService) {}

  @Get()
  async findAll(@Query() query: Record<string, string>) {
    const data = await this.lineaService.findAll(query);
    return { success: true, data };
  }

  @Get('estadisticas')
  async getEstadisticas() {
    const data = await this.lineaService.getEstadisticas();
    return { success: true, data };
  }

  @Modulo('celulares', 'lineas')
  @Get('celulares')
  async getCelulares(@Query() filters: Record<string, string>) {
    const data = await this.lineaService.getCelulares(filters);
    return { success: true, data };
  }

  @Modulo('celulares', 'lineas')
  @Get('celulares/:id')
  async getCelularById(@Param('id', ParseIntPipe) id: number) {
    const data = await this.lineaService.getCelularById(id);
    return { success: true, data };
  }

  @Modulo('celulares_registrar')
  @Put('celulares/:id/estado')
  async actualizarEstadoCelular(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: { estado_operativo: string; accesorios?: string; motivo?: string },
    @CurrentUser() user: UsuarioActual,
    @Req() req: Request,
  ) {
    const data = await this.lineaService.actualizarEstadoCelular(id, dto, user?.id, req.ip);
    return { success: true, data, message: 'Estado del celular actualizado exitosamente' };
  }

  @Modulo('celulares_registrar')
  @Post('celulares/:id/dar-baja')
  async darDeBajaCelular(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { motivo_baja: string; fecha_baja?: string },
    @CurrentUser() user: UsuarioActual,
    @Req() req: Request,
  ) {
    const data = await this.lineaService.darDeBajaCelular(id, body.motivo_baja, body.fecha_baja, user?.id, req.ip);
    return { success: true, data, message: 'Celular dado de baja exitosamente' };
  }

  @Get(':id')
  async findById(@Param('id', ParseIntPipe) id: number) {
    const data = await this.lineaService.findById(id);
    return { success: true, data };
  }

  @Get(':id/historial')
  async getHistorial(@Param('id', ParseIntPipe) id: number) {
    const eventos = await this.lineaService.getHistorial(id);
    return { success: true, data: { eventos_linea: eventos } };
  }

  @Modulo('lineas_registrar')
  @Post()
  async create(@Body() createLineaDto: CreateLineaDto, @CurrentUser() user: UsuarioActual, @Req() req: Request) {
    const data = await this.lineaService.create(createLineaDto, user?.id, req.ip);
    return { success: true, data };
  }

  @Modulo('lineas_registrar')
  @Put(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateLineaDto: DatosLinea,
    @CurrentUser() user: UsuarioActual,
    @Req() req: Request,
  ) {
    const data = await this.lineaService.update(id, updateLineaDto, user?.id, req.ip);
    return { success: true, data };
  }

  @Modulo('lineas_registrar')
  @Post(':id/transferir')
  async transferir(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { personal_nuevo_id: number; motivo?: string },
    @CurrentUser() user: UsuarioActual,
    @Req() req: Request,
  ) {
    const data = await this.lineaService.transferir(id, body.personal_nuevo_id, body.motivo, user?.id, req.ip);
    return { success: true, data, message: 'Línea transferida exitosamente' };
  }

  @Modulo('lineas_registrar')
  @Post(':id/cambiar-plan')
  async cambiarPlan(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { plan_nuevo_id: number; motivo?: string },
    @CurrentUser() user: UsuarioActual,
    @Req() req: Request,
  ) {
    const data = await this.lineaService.cambiarPlan(id, body.plan_nuevo_id, body.motivo, user?.id, req.ip);
    return { success: true, data, message: 'Plan de la línea actualizado exitosamente' };
  }

  @Modulo('lineas_registrar')
  @Post(':id/cambiar-equipo')
  async cambiarEquipo(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { activo_nuevo_id?: number | null; motivo?: string },
    @CurrentUser() user: UsuarioActual,
    @Req() req: Request,
  ) {
    const data = await this.lineaService.cambiarEquipo(id, body.activo_nuevo_id, body.motivo, user?.id, req.ip);
    return { success: true, data, message: 'Equipo celular actualizado exitosamente' };
  }

  @Modulo('lineas_registrar')
  @Post(':id/dar-baja')
  async darDeBaja(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { motivo_baja: string; fecha_baja?: string },
    @CurrentUser() user: UsuarioActual,
    @Req() req: Request,
  ) {
    const data = await this.lineaService.darDeBaja(id, body.motivo_baja, body.fecha_baja, user?.id, req.ip);
    return { success: true, data, message: 'Línea dada de baja exitosamente' };
  }

  @Modulo('lineas_registrar')
  @Delete(':id')
  async delete(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: UsuarioActual, @Req() req: Request) {
    return this.lineaService.delete(id, user?.id, req.ip);
  }
}
