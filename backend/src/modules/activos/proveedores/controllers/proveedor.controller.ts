import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ProveedorService } from '../services/proveedor.service';
import { CreateProveedorDto, UpdateProveedorDto } from '../dto/create-proveedor.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { ModuloGuard } from '@/common/guards/modulo.guard';
import { Modulo } from '@/common/decorators/modulo.decorator';

@Controller('proveedores')
export class ProveedorController {
  constructor(private readonly proveedorService: ProveedorService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  async obtenerProveedores() {
    return this.proveedorService.obtenerProveedores();
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async obtenerProveedorPorId(@Param('id', ParseIntPipe) id: number) {
    return this.proveedorService.obtenerProveedorPorId(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, ModuloGuard)
  @Modulo('proveedores')
  @HttpCode(HttpStatus.CREATED)
  async crearProveedor(@Body() createProveedorDto: CreateProveedorDto) {
    return this.proveedorService.crearProveedor(createProveedorDto);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, ModuloGuard)
  @Modulo('proveedores')
  async actualizarProveedor(@Param('id', ParseIntPipe) id: number, @Body() updateProveedorDto: UpdateProveedorDto) {
    return this.proveedorService.actualizarProveedor(id, updateProveedorDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, ModuloGuard)
  @Modulo('proveedores')
  async eliminarProveedor(@Param('id', ParseIntPipe) id: number) {
    return this.proveedorService.eliminarProveedor(id);
  }
}
