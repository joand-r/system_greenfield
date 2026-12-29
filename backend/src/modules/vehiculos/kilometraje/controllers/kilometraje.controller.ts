import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { ModuloGuard } from '@/common/guards/modulo.guard';
import { Modulo } from '@/common/decorators/modulo.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { UsuarioActual } from '@/common/tipos/usuario';
import { KilometrajeService } from '../services/kilometraje.service';
import { CargasQueryDto, RevisarLecturaDto } from '../dto/kilometraje.dto';

@Controller('control-vehicular/kilometraje')
@UseGuards(JwtAuthGuard, ModuloGuard)
@Modulo('vehiculos')
export class KilometrajeController {
  constructor(private readonly servicio: KilometrajeService) {}

  @Get()
  resumen() {
    return this.servicio.resumen();
  }

  @Get('por-revisar')
  porRevisar() {
    return this.servicio.porRevisar();
  }

  @Get('cargas')
  cargas(@Query() q: CargasQueryDto) {
    return this.servicio.cargas(q.desde, q.hasta);
  }

  @Get('vehiculos/:id/lecturas')
  historial(@Param('id', ParseIntPipe) id: number) {
    return this.servicio.historial(id);
  }

  @Post('sincronizar')
  @HttpCode(HttpStatus.OK)
  @Modulo('vehiculos_registrar')
  sincronizar(@CurrentUser() u: UsuarioActual) {
    return this.servicio.sincronizar('MANUAL', u?.id ?? null);
  }

  @Put('lecturas/:id/revision')
  @Modulo('vehiculos_registrar')
  revisar(@Param('id', ParseIntPipe) id: number, @Body() dto: RevisarLecturaDto, @CurrentUser() u: UsuarioActual) {
    return this.servicio.revisar(id, dto.accion, u?.id ?? null);
  }
}
