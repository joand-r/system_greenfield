import { Controller, Get, Post, Put, Delete, Body, Param, Query, Req, ParseIntPipe, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { CatalogoVehiculoService } from '../services/catalogo-vehiculo.service';
import { CreateTallerDto } from '../dto/catalogo.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { ModuloGuard } from '@/common/guards/modulo.guard';
import { Modulo } from '@/common/decorators/modulo.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';

/** Catálogo de talleres. Lectura para quien use Control Vehicular o este módulo; escritura solo con el permiso del módulo. */
@Controller('talleres')
@UseGuards(JwtAuthGuard, ModuloGuard)
@Modulo('talleres')
export class TallerController {
  constructor(private readonly servicio: CatalogoVehiculoService) {}

  @Get()
  listar(@Query('activos') activos?: string) {
    return this.servicio.listar('taller', activos === 'true');
  }

  @Get(':id')
  obtener(@Param('id', ParseIntPipe) id: number) {
    return this.servicio.obtener('taller', id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  crear(@Body() dto: CreateTallerDto, @CurrentUser() user: any, @Req() req: any) {
    return this.servicio.crear('taller', dto, user?.id, req.ip);
  }

  @Put(':id')
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: CreateTallerDto, @CurrentUser() user: any, @Req() req: any) {
    return this.servicio.actualizar('taller', id, dto, user?.id, req.ip);
  }

  @Delete(':id')
  eliminar(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: any, @Req() req: any) {
    return this.servicio.eliminar('taller', id, user?.id, req.ip);
  }
}
