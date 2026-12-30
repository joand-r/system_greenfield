import { ArgumentsHost, Catch, HttpException, Logger } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';

interface PeticionConUsuario {
  method?: string;
  originalUrl?: string;
  url?: string;
  user?: { id?: number };
}

export const rutaSinConsulta = (url?: string): string => (url ?? '').split('?')[0];

@Catch()
export class FiltroErrores extends BaseExceptionFilter {
  private readonly logger = new Logger('Errores');

  catch(excepcion: unknown, host: ArgumentsHost) {
    const estado = excepcion instanceof HttpException ? excepcion.getStatus() : 500;

    if (estado >= 500) {
      const peticion = host.switchToHttp().getRequest<PeticionConUsuario>();
      const donde = `${peticion.method ?? '?'} ${rutaSinConsulta(peticion.originalUrl ?? peticion.url)}`;
      const usuario = peticion.user?.id ?? 'sin sesión';
      this.logger.error(`${estado} en ${donde} (usuario ${usuario})`);
    }

    super.catch(excepcion, host);
  }
}
