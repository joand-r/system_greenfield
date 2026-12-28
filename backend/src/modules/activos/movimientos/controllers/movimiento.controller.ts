import { Controller, Get, Post, Put, Delete, Body, Param, Query, ParseIntPipe, UseGuards, Req } from '@nestjs/common';
import { MovimientoService } from '../services/movimiento.service';
import { CreateMovimientoDto } from '../dto/create-movimiento.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { ModuloGuard } from '@/common/guards/modulo.guard';
import { Modulo } from '@/common/decorators/modulo.decorator';
import { UsuarioActual } from '@/common/tipos/usuario';
import type { Request } from 'express';

@Controller('movimientos')
@UseGuards(JwtAuthGuard, ModuloGuard)
@Modulo('movimientos')
export class MovimientoController {
  constructor(private readonly movimientoService: MovimientoService) {}

  @Get()
  async findAll(@Query('activo_id') activoId?: string) {
    return this.movimientoService.findAll(activoId ? Number(activoId) : undefined);
  }

  @Get(':id')
  async findById(@Param('id', ParseIntPipe) id: number) {
    return this.movimientoService.findById(id);
  }

  @Modulo('movimientos_registrar')
  @Post()
  async create(
    @Body() createMovimientoDto: CreateMovimientoDto,
    @CurrentUser() user: UsuarioActual,
    @Req() req: Request,
  ) {
    return this.movimientoService.create(createMovimientoDto, user?.id, req.ip);
  }

  @Modulo('movimientos_registrar')
  @Put(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: Partial<CreateMovimientoDto>,
    @CurrentUser() user: UsuarioActual,
    @Req() req: Request,
  ) {
    return this.movimientoService.update(id, body, user?.id, req.ip);
  }

  @Modulo('movimientos_registrar')
  @Delete(':id')
  async delete(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: UsuarioActual, @Req() req: Request) {
    return this.movimientoService.delete(id, user?.id, req.ip);
  }
}
