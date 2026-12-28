# Lista antes de publicar

Marca cada punto antes de subir una versión a producción.

## 1. Código

- [ ] `npm run verificar` pasa (lint, formato, tipos, pruebas).
- [ ] `npm run build:backend` y `npm run build:frontend` compilan sin errores.
- [ ] La integración continua (`.github/workflows/ci.yml`) está en verde en la rama.
- [ ] No hay `console.log`, código muerto ni comentarios sobrantes.

## 2. Secretos y repositorio

- [ ] `git ls-files | findstr /i ".env"` solo muestra archivos `.env.example`.
- [ ] No hay claves, tokens ni cadenas de conexión en el código ni en la historia (`tools/limpieza/limpiar-historial.mjs` si hace falta).
- [ ] Los datos de prueba son ficticios; no hay nombres, placas ni documentos reales.
- [ ] Los secrets de GitHub existen: `NEON_DATABASE_URL`, `BACKUP_PASSPHRASE`.

## 3. Base de datos

- [ ] Respaldo reciente (workflow de respaldo o `pg_dump`) antes de migrar.
- [ ] Las migraciones nuevas se probaron con `up` y `down` en una base de pruebas.
- [ ] `npm run db:migrate -w backend` aplicado en producción.
- [ ] Backend reiniciado después de migrar (las conexiones nuevas toman el `search_path`).

## 4. Variables de entorno

- [ ] Backend: `NODE_ENV=production`, `JWT_SECRET` largo y único, `FRONTEND_URL`, `TRUST_PROXY=1` si hay proxy, credenciales de Cloudinary, claves VAPID.
- [ ] Frontend: `VITE_DATOS_DEMO=false` y `VITE_API_URL` apuntando al backend.
- [ ] `frontend/.env.production` sin claves duplicadas ni variables de desarrollo (`VITE_PROXY_TARGET`).

## 5. Seguridad

- [ ] `npm audit --omit=dev`: sin vulnerabilidades altas nuevas; las pendientes están en `docs/seguridad.md`.
- [ ] Cabeceras de `frontend/public/_headers` activas; la política CSP pasa de "solo informar" a obligatoria cuando no haya avisos.
- [ ] HTTPS en el frontend y en el backend.

## 6. Después de publicar

- [ ] Entrar con un usuario de cada rol y revisar el flujo principal.
- [ ] Revisar los registros del backend durante unos minutos.
- [ ] Anotar la versión y la fecha.
