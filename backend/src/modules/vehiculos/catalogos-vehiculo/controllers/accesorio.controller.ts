import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  Req,
  ParseIntPipe,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { CatalogoVehiculoService } from '../services/catalogo-vehiculo.service';
import { CreateAccesorioDto } from '../dto/catalogo.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { ModuloGuard } from '@/common/guards/modulo.guard';
import { Modulo } from '@/common/decorators/modulo.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { UsuarioActual } from '@/common/tipos/usuario';
import type { Request } from 'express';

@Controller('accesorios')
@UseGuards(JwtAuthGuard, ModuloGuard)
@Modulo('accesorios')
export class AccesorioController {
  constructor(private readonly servicio: CatalogoVehiculoService) {}

  @Get()
  listar(@Query('activos') activos?: string) {
    return this.servicio.listar('accesorio', activos === 'true');
  }

  @Get(':id')
  obtener(@Param('id', ParseIntPipe) id: number) {
    return this.servicio.obtener('accesorio', id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  crear(@Body() dto: CreateAccesorioDto, @CurrentUser() user: UsuarioActual, @Req() req: Request) {
    return this.servicio.crear('accesorio', dto, user?.id, req.ip);
  }

  @Put(':id')
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateAccesorioDto,
    @CurrentUser() user: UsuarioActual,
    @Req() req: Request,
  ) {
    return this.servicio.actualizar('accesorio', id, dto, user?.id, req.ip);
  }

  @Delete(':id')
  eliminar(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: UsuarioActual, @Req() req: Request) {
    return this.servicio.eliminar('accesorio', id, user?.id, req.ip);
  }
}
