import { Controller, Get, Post, Put, Delete, Body, Param, Query, ParseIntPipe, UseGuards, Req } from '@nestjs/common';
import { PlanService } from '../services/plan.service';
import { CreatePlanDto, QueryPlanDto } from '../dto/create-plan.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { ModuloGuard } from '@/common/guards/modulo.guard';
import { Modulo } from '@/common/decorators/modulo.decorator';
import { UsuarioActual } from '@/common/tipos/usuario';
import type { Request } from 'express';

@Controller('plan')
@UseGuards(JwtAuthGuard, ModuloGuard)
@Modulo('lineas')
export class PlanController {
  constructor(private readonly planService: PlanService) {}

  @Get()
  async findAll(@Query() query: QueryPlanDto) {
    const data = await this.planService.findAll(query);
    return { success: true, data };
  }

  @Get(':id')
  async findById(@Param('id', ParseIntPipe) id: number) {
    const data = await this.planService.findById(id);
    return { success: true, data };
  }

  @Modulo('lineas_registrar')
  @Post()
  async create(@Body() dto: CreatePlanDto, @CurrentUser() user: UsuarioActual, @Req() req: Request) {
    const data = await this.planService.create(dto, user?.id, req.ip);
    return { success: true, data };
  }

  @Modulo('lineas_registrar')
  @Put(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreatePlanDto,
    @CurrentUser() user: UsuarioActual,
    @Req() req: Request,
  ) {
    const data = await this.planService.update(id, dto, user?.id, req.ip);
    return { success: true, data };
  }

  @Modulo('lineas_registrar')
  @Delete(':id')
  async delete(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: UsuarioActual, @Req() req: Request) {
    return this.planService.delete(id, user?.id, req.ip);
  }
}
