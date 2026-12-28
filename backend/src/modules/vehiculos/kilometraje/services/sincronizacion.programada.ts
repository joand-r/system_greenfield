import { Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { entorno } from '@/config';
import { KilometrajeService } from './kilometraje.service';

const ESPERA_INICIAL_MS = 30_000;

@Injectable()
export class SincronizacionProgramada implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(SincronizacionProgramada.name);
  private inicio?: NodeJS.Timeout;
  private ciclo?: NodeJS.Timeout;

  constructor(private readonly servicio: KilometrajeService) {}

  onApplicationBootstrap() {
    const { configurada, minutosEntreLecturas } = entorno.hojaKilometraje;
    if (!configurada || !minutosEntreLecturas) return;
    const ejecutar = () =>
      this.servicio
        .sincronizarSiHaceFalta()
        .catch((e: Error) => this.logger.warn(`Lectura automática omitida: ${e.message}`));
    this.inicio = setTimeout(ejecutar, ESPERA_INICIAL_MS);
    this.ciclo = setInterval(ejecutar, Math.max(1, minutosEntreLecturas) * 60_000);
    this.inicio.unref();
    this.ciclo.unref();
  }

  onModuleDestroy() {
    clearTimeout(this.inicio);
    clearInterval(this.ciclo);
  }
}
