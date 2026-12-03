import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { DashboardService } from '../services/dashboard.service';
import { DashboardQueryDto } from '../dto/dashboard-query.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { ModuloGuard } from '@/common/guards/modulo.guard';
import { Modulo } from '@/common/decorators/modulo.decorator';

@Controller('dashboard')
@UseGuards(JwtAuthGuard, ModuloGuard)
export class DashboardController {
  constructor(private readonly servicio: DashboardService) {}

  @Get('vehiculos')
  @Modulo('dashboard_vehiculos')
  vehiculos(@Query() q: DashboardQueryDto) {
    return this.servicio.vehiculos(q);
  }
}
