import { Controller, Get, Post, Put, Delete, Body, Param, Query, ParseIntPipe, UseGuards, Req } from '@nestjs/common';
import { ActivoService } from '../services/activo.service';
import { CreateActivoDto } from '../dto/create-activo.dto';
import { QueryActivoDto } from '../dto/query-activo.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { ModuloGuard } from '@/common/guards/modulo.guard';
import { Modulo } from '@/common/decorators/modulo.decorator';
import { UsuarioActual } from '@/common/tipos/usuario';
import type { Request } from 'express';

@Controller('activos')
@UseGuards(JwtAuthGuard, ModuloGuard)
@Modulo('activos')
export class ActivoController {
  constructor(private readonly activoService: ActivoService) {}

  @Get()
  async findAll(@Query() filters: QueryActivoDto) {
    return this.activoService.findAll(filters);
  }

  @Get('proximo-codigo/:lugarId')
  async getNextCodigo(@Param('lugarId', ParseIntPipe) lugarId: number) {
    return this.activoService.getNextCodigo(lugarId);
  }

  @Get(':id')
  async findById(@Param('id', ParseIntPipe) id: number) {
    return this.activoService.findById(id);
  }

  @Modulo('activos_registrar')
  @Post()
  async create(@Body() createActivoDto: CreateActivoDto, @CurrentUser() user: UsuarioActual, @Req() req: Request) {
    return this.activoService.create(createActivoDto, user?.id, req.ip);
  }

  @Modulo('activos_registrar')
  @Put(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateActivoDto: Partial<CreateActivoDto>,
    @CurrentUser() user: UsuarioActual,
    @Req() req: Request,
  ) {
    return this.activoService.update(id, updateActivoDto, user?.id, req.ip);
  }

  @Modulo('activos_registrar')
  @Delete(':id')
  async delete(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: UsuarioActual, @Req() req: Request) {
    return this.activoService.delete(id, user?.id, req.ip);
  }
}
