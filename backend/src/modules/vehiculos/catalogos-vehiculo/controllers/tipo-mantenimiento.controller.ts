import { Controller, Get, Post, Put, Delete, Body, Param, Query, Req, ParseIntPipe, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { CatalogoVehiculoService } from '../services/catalogo-vehiculo.service';
import { CreateTipoMantenimientoDto } from '../dto/catalogo.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { ModuloGuard } from '@/common/guards/modulo.guard';
import { Modulo } from '@/common/decorators/modulo.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';

/** Catálogo de tipos de mantenimiento. Lectura para quien use Control Vehicular o este módulo; escritura solo con el permiso del módulo. */
@Controller('tipos-mantenimiento')
@UseGuards(JwtAuthGuard, ModuloGuard)
@Modulo('tipos_mantenimiento')
export class TipoMantenimientoController {
  constructor(private readonly servicio: CatalogoVehiculoService) {}

  @Get()
  listar(@Query('activos') activos?: string) {
    return this.servicio.listar('tipo_mantenimiento', activos === 'true');
  }

  @Get(':id')
  obtener(@Param('id', ParseIntPipe) id: number) {
    return this.servicio.obtener('tipo_mantenimiento', id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  crear(@Body() dto: CreateTipoMantenimientoDto, @CurrentUser() user: any, @Req() req: any) {
    return this.servicio.crear('tipo_mantenimiento', dto, user?.id, req.ip);
  }

  @Put(':id')
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: CreateTipoMantenimientoDto, @CurrentUser() user: any, @Req() req: any) {
    return this.servicio.actualizar('tipo_mantenimiento', id, dto, user?.id, req.ip);
  }

  @Delete(':id')
  eliminar(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: any, @Req() req: any) {
    return this.servicio.eliminar('tipo_mantenimiento', id, user?.id, req.ip);
  }
}
