import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { CatalogosService } from '../services/catalogos.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { UsuarioActual } from '@/common/tipos/usuario';

@Controller('catalogos')
@UseGuards(JwtAuthGuard)
export class CatalogosController {
  constructor(private readonly service: CatalogosService) {}

  private ok<T>(data: T) {
    return { success: true, data };
  }

  @Get(':clave/definicion')
  async definicion(@Param('clave') clave: string, @CurrentUser() u: UsuarioActual) {
    return this.ok(await this.service.definicion(clave, u.id));
  }

  @Get(':clave')
  async listar(
    @Param('clave') clave: string,
    @Query('padre_id') padreId: string | undefined,
    @CurrentUser() u: UsuarioActual,
  ) {
    return this.ok(await this.service.listar(clave, u.id, padreId ? Number(padreId) : undefined));
  }

  @Post(':clave')
  async crear(@Param('clave') clave: string, @Body() body: Record<string, unknown>, @CurrentUser() u: UsuarioActual) {
    return this.ok(await this.service.crear(clave, body, u.id));
  }

  @Put(':clave/:id')
  async editar(
    @Param('clave') clave: string,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: Record<string, unknown>,
    @CurrentUser() u: UsuarioActual,
  ) {
    return this.ok(await this.service.editar(clave, id, body, u.id));
  }

  @Delete(':clave/:id')
  async borrar(@Param('clave') clave: string, @Param('id', ParseIntPipe) id: number, @CurrentUser() u: UsuarioActual) {
    return this.ok(await this.service.borrar(clave, id, u.id));
  }
}
