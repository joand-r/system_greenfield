import { Controller, Get } from '@nestjs/common';

/**
 * Ruta pública y liviana para monitores (UptimeRobot, cron-job.org…).
 * NO consulta la base de datos: así mantiene despierto a Render sin despertar a Neon.
 */
@Controller('health')
export class HealthController {
  @Get()
  estado() {
    return { ok: true };
  }
}
