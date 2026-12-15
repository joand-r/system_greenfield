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
  Req,
} from '@nestjs/common';
import { TelefoniaService } from '../services/telefonia.service';
import { CreateTelefoniaDto } from '../dto/create-telefonia.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { ModuloGuard } from '@/common/guards/modulo.guard';
import { Modulo } from '@/common/decorators/modulo.decorator';

@Controller('telefonia')
@UseGuards(JwtAuthGuard, ModuloGuard)
@Modulo('lineas')
export class TelefoniaController {
  constructor(private readonly telefoniaService: TelefoniaService) {}

  @Get()
  async findAll() {
    const data = await this.telefoniaService.findAll();
    return { success: true, data };
  }

  @Get(':id')
  async findById(@Param('id', ParseIntPipe) id: number) {
    const data = await this.telefoniaService.findById(id);
    return { success: true, data };
  }

  @Modulo('lineas_registrar')
  @Post()
  async create(
    @Body() dto: CreateTelefoniaDto,
    @CurrentUser() user: any,
    @Req() req: any,
  ) {
    const data = await this.telefoniaService.create(dto, user?.id, req.ip);
    return { success: true, data };
  }

  @Modulo('lineas_registrar')
  @Put(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateTelefoniaDto,
    @CurrentUser() user: any,
    @Req() req: any,
  ) {
    const data = await this.telefoniaService.update(id, dto, user?.id, req.ip);
    return { success: true, data };
  }

  @Modulo('lineas_registrar')
  @Delete(':id')
  async delete(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: any,
    @Req() req: any,
  ) {
    return this.telefoniaService.delete(id, user?.id, req.ip);
  }
}
