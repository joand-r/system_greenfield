process.env.TZ = 'America/La_Paz';

import { HttpAdapterHost, NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { entorno } from './config';
import { FiltroErrores } from './common/filtros/errores.filter';
import { cabecerasSeguridad } from './common/middleware/cabeceras-seguridad.middleware';
import { limiteComentarios, limiteGeneral, limiteLoginPorCuenta, limiteLoginPorIp } from './common/middleware/limites';

const registroProceso = new Logger('Proceso');

process.on('unhandledRejection', (motivo) => {
  registroProceso.error(
    `Promesa rechazada sin manejar: ${motivo instanceof Error ? (motivo.stack ?? motivo.message) : String(motivo)}`,
  );
});

process.on('uncaughtException', (error) => {
  registroProceso.error(`Excepción sin capturar: ${error.stack ?? error.message}`);
  process.exit(1);
});

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false });

  app.disable('x-powered-by');
  app.set('trust proxy', entorno.saltosProxy);
  app.use(cabecerasSeguridad({ produccion: entorno.esProduccion }));

  app.enableCors({
    origin: entorno.frontendUrl,
    credentials: true,
  });

  app.useBodyParser('json', { limit: '10mb' });
  app.useBodyParser('urlencoded', { extended: true, limit: '10mb' });

  if (entorno.limitesActivos) {
    app.use('/api', limiteGeneral());
    app.use('/api/auth/login', limiteLoginPorIp(), limiteLoginPorCuenta());
    app.use('/api/comentarios', limiteComentarios());
  }

  app.useGlobalFilters(new FiltroErrores(app.get(HttpAdapterHost).httpAdapter));

  app.setGlobalPrefix('api');
  app.enableShutdownHooks();

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  const port = entorno.puerto;
  await app.listen(port);
  new Logger('Bootstrap').log(`🚀 Backend NestJS corriendo en http://localhost:${port}/api`);
}

bootstrap();
