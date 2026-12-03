import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, UseGuards } from '@nestjs/common';
import { OrganizacionService } from '../services/organizacion.service';
import { CreateCargoDto, CreateDepartamentoDto, UpdateCargoDto, UpdateDepartamentoDto } from '../dto/organizacion.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { ModuloGuard } from '@/common/guards/modulo.guard';
import { Modulo } from '@/common/decorators/modulo.decorator';

/** Departamentos y sus cargos (Gestión). Los cargos definen el rol de cada persona en `personal`. */
@Controller('organizacion')
export class OrganizacionController {
  constructor(private readonly service: OrganizacionService) {}

  // Leer lo puede cualquier usuario con sesión (se usa en los formularios de personal)
  @Get()
  @UseGuards(JwtAuthGuard)
  async obtenerTodo() {
    return { success: true, data: await this.service.obtenerTodo() };
  }

  // Modificar requiere el mismo permiso que Personal
  @Post('departamentos')
  @UseGuards(JwtAuthGuard, ModuloGuard)
  @Modulo('lineas')
  async crearDepartamento(@Body() dto: CreateDepartamentoDto) {
    return { success: true, data: await this.service.crearDepartamento(dto) };
  }

  @Put('departamentos/:id')
  @UseGuards(JwtAuthGuard, ModuloGuard)
  @Modulo('lineas')
  async actualizarDepartamento(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateDepartamentoDto) {
    return { success: true, data: await this.service.actualizarDepartamento(id, dto) };
  }

  @Delete('departamentos/:id')
  @UseGuards(JwtAuthGuard, ModuloGuard)
  @Modulo('lineas')
  async eliminarDepartamento(@Param('id', ParseIntPipe) id: number) {
    return this.service.eliminarDepartamento(id);
  }

  @Post('cargos')
  @UseGuards(JwtAuthGuard, ModuloGuard)
  @Modulo('lineas')
  async crearCargo(@Body() dto: CreateCargoDto) {
    return { success: true, data: await this.service.crearCargo(dto) };
  }

  @Put('cargos/:id')
  @UseGuards(JwtAuthGuard, ModuloGuard)
  @Modulo('lineas')
  async actualizarCargo(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCargoDto) {
    return { success: true, data: await this.service.actualizarCargo(id, dto) };
  }

  @Delete('cargos/:id')
  @UseGuards(JwtAuthGuard, ModuloGuard)
  @Modulo('lineas')
  async eliminarCargo(@Param('id', ParseIntPipe) id: number) {
    return this.service.eliminarCargo(id);
  }
}
