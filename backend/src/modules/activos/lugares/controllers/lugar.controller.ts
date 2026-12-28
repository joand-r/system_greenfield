import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { LugarService } from '../services/lugar.service';
import { CreateLugarDto, UpdateLugarDto } from '../dto/create-lugar.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { ModuloGuard } from '@/common/guards/modulo.guard';
import { Modulo } from '@/common/decorators/modulo.decorator';

@Controller('lugares')
export class LugarController {
  constructor(private readonly lugarService: LugarService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  async obtenerLugares(@Query('tipo') tipo?: string) {
    return this.lugarService.obtenerLugares(tipo);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async obtenerLugarPorId(@Param('id', ParseIntPipe) id: number) {
    return this.lugarService.obtenerLugarPorId(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, ModuloGuard)
  @Modulo('lugares')
  @HttpCode(HttpStatus.CREATED)
  async crearLugar(@Body() createLugarDto: CreateLugarDto) {
    return this.lugarService.crearLugar(createLugarDto);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, ModuloGuard)
  @Modulo('lugares')
  async actualizarLugar(@Param('id', ParseIntPipe) id: number, @Body() updateLugarDto: UpdateLugarDto) {
    return this.lugarService.actualizarLugar(id, updateLugarDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, ModuloGuard)
  @Modulo('lugares')
  async eliminarLugar(@Param('id', ParseIntPipe) id: number) {
    return this.lugarService.eliminarLugar(id);
  }
}
