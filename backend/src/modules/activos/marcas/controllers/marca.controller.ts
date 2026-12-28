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
import { MarcaService } from '../services/marca.service';
import { CreateMarcaDto, UpdateMarcaDto } from '../dto/create-marca.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { ModuloGuard } from '@/common/guards/modulo.guard';
import { Modulo } from '@/common/decorators/modulo.decorator';

@Controller('marcas')
export class MarcaController {
  constructor(private readonly marcaService: MarcaService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  async obtenerMarcas() {
    return this.marcaService.obtenerMarcas();
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async obtenerMarcaPorId(@Param('id', ParseIntPipe) id: number) {
    return this.marcaService.obtenerMarcaPorId(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, ModuloGuard)
  @Modulo('marcas')
  @HttpCode(HttpStatus.CREATED)
  async crearMarca(@Body() createMarcaDto: CreateMarcaDto) {
    return this.marcaService.crearMarca(createMarcaDto);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, ModuloGuard)
  @Modulo('marcas')
  async actualizarMarca(@Param('id', ParseIntPipe) id: number, @Body() updateMarcaDto: UpdateMarcaDto) {
    return this.marcaService.actualizarMarca(id, updateMarcaDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, ModuloGuard)
  @Modulo('marcas')
  async eliminarMarca(@Param('id', ParseIntPipe) id: number) {
    return this.marcaService.eliminarMarca(id);
  }
}
