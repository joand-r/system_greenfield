/**
 * Zona horaria del servidor = Bolivia (UTC-4, sin horario de verano).
 * Las columnas DATE llegan de PostgreSQL como "medianoche en la zona del servidor". Render corre en UTC, así que
 * una fecha 2026-12-15 viajaba como 2026-12-15T00:00Z y el navegador (UTC-4) la mostraba como el 14.
 * En local el servidor ya está en hora de Bolivia y por eso no se notaba. Debe ejecutarse antes de cualquier fecha.
 */
process.env.TZ = 'America/La_Paz';

import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { entorno } from './config';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false });

  // Las fotos llegan en base64 dentro del JSON: el límite por defecto (100 KB) las rechaza
  app.useBodyParser('json', { limit: '10mb' });
  app.useBodyParser('urlencoded', { extended: true, limit: '10mb' });

  // Prefijo global de API
  app.setGlobalPrefix('api');

  // CORS habilitado para frontend (Vite en localhost:5173 o dominio prod)
  app.enableCors({
    origin: entorno.frontendUrl,
    credentials: true,
  });

  // Validación global de DTOs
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
  console.log(`🚀 Backend NestJS corriendo en http://localhost:${port}/api`);
}

bootstrap();
