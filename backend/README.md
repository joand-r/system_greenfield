# Backend - NestJS (Arquitectura Limpia Multicapas)

Servidor persistente Node.js sin entorno Serverless, optimizado para PostgreSQL y preparado para producción continua.

## 🚀 Inicio Rápido

1. Instalar dependencias:
   ```bash
   cd backend
   npm install
   ```

2. Configurar variables de entorno (`.env` o `.env.local`):
   ```env
   PORT=3000
   DATABASE_URL=postgresql://postgres:password@localhost:5432/activos_greenfield
   JWT_SECRET=tu_secreto_super_seguro_jwt
   CLOUDINARY_CLOUD_NAME=tu_cloud_name
   CLOUDINARY_API_KEY=tu_api_key
   CLOUDINARY_API_SECRET=tu_api_secret
   FRONTEND_URL=http://localhost:5173
   ```

3. Iniciar en modo desarrollo:
   ```bash
   npm run start:dev
   ```

4. Compilar para producción:
   ```bash
   npm run build
   npm run start:prod
   ```

## 📂 Organización por Capas (Clean Architecture)

- **Controllers (`controllers/`)**: Solo manejan peticiones HTTP, DTOs y respuestas.
- **Services (`services/`)**: Contienen las reglas y lógica de negocio.
- **Repositories (`repositories/`)**: Encapsulan el acceso a PostgreSQL (`DatabaseService`).
- **DTOs (`dto/`)**: Validaciones de entrada automáticas con `class-validator`.
- **Entities (`entities/`)**: Interfaces y modelos de dominio.

---

## Base de datos: migraciones y permisos por módulo

**Migraciones** (`database/migrations/`), una por tema:

| Archivo | Contenido |
|---|---|
| `001_esquema_base.mjs` | Todo el esquema base: tipos, tablas (usuarios, roles, módulos, permisos, activos, movimientos, líneas, comentarios…), índices, triggers, vistas, Control Vehicular completo (actividades, solicitudes de mantenimiento, actas, alertas, notificaciones, dashboard) y los datos iniciales (roles, módulos, permisos base, operadoras). |
| `003_cargos_y_departamentos.mjs` | Personal normalizado: `departamento` → `cargo` → `personal`. |
| `013_catalogos_clientes.mjs` | Clientes compartidos entre módulos y su permiso `clientes`. |
| `014_trials_mapa.mjs` | Mapa de Trials: `center`, `cliente`, `trials.campania / lote / lote_fase / parcela_campo`, permisos `trials` y `trials_config`. En una base vieja borra además los restos de ensayos, evaluaciones y catálogos de Trials. |

`npm run db:migrate` aplica solo las pendientes. Los números no son consecutivos porque varias migraciones antiguas se unieron
en la 001; el historial de la base se limpia solo. Si la base quedó a medias de las migraciones antiguas de Control Vehicular,
el comando avisa: en una base de pruebas se recrea con `npm run db:create && npm run db:migrate`.

### Permisos por módulo (matriz del Superadmin)
- Tablas: `modulo` (catálogo), `rol_modulo` (permiso base del rol), `usuario_modulo` (excepción por usuario).
- Regla: **Administrador** entra a todo; el resto usa la excepción del usuario y, si no hay, el permiso de su rol; si tampoco hay, no entra.
- Función `fn_tiene_acceso(usuario, clave)` y vista `v_permisos_efectivos`.
- Backend: `@Modulo('clave')` + `ModuloGuard` en cada controlador (consulta la BD en cada petición: un cambio aplica al instante).
  Los catálogos Marcas/Proveedores/Lugares son de lectura libre (los usan los formularios); solo sus escrituras exigen permiso.
- API (solo Administrador): `GET/PUT /api/superadmin/permisos/roles…`, `…/usuarios…`, `POST/DELETE …/roles`.
- Triggers: `updated_at` automático, email en minúsculas, roles del sistema y último Administrador protegidos,
  módulos/roles nuevos aparecen solos en la matriz, bitácora inmutable.
- Para agregar un módulo nuevo: `INSERT INTO modulo …` (el trigger lo agrega a la matriz) y `@Modulo('clave')` en su controlador.

## Control Vehicular

- Vehículos = activos con `tipo_activo = 'VEHICULO'`. Las actividades (`actividad_vehicular` + tabla de detalle por tipo) son: préstamo, traspaso, revisión, mantenimiento y siniestro.
- **El comercial es un usuario** con rol Comercial (no una ficha de Personal). Un préstamo sin fecha de fin es la asignación vigente del vehículo; el mantenimiento puede convivir con él, así el comercial no pierde su vehículo en el taller.
- Solicitudes de mantenimiento (`/api/mi-vehiculo` para el comercial y `/api/control-vehicular/solicitudes` para el operador):
  `PENDIENTE → RESERVADA (validar y agendar) → COMPLETADA (ingreso al taller)`; la devolución y la validación con la factura se hacen sobre el mantenimiento creado.
- Catálogos editables: `accesorio`, `tipo_mantenimiento`, `taller` (rutas `/api/accesorios`, `/api/tipos-mantenimiento`, `/api/talleres`; permisos por módulo).
- Reglas en la base: sin cruces de fechas por vehículo (salvo préstamo + mantenimiento), el kilometraje no baja, máx. 10 fotos, el mantenimiento solo se valida después del retorno.
- API principal bajo `/api/control-vehicular` (vehiculos, opciones, actividades, prestamos, traspasos, revisiones, mantenimientos, siniestros, cierre, validar, anular).
- Aplicar con `npm run db:migrate`.


## Carpetas de imágenes en Cloudinary

```
greenfield/
  activos/
  actividad-vehicular/
    facturas/
agrosem/
  personal/
```

Las carpetas permitidas están en `src/config/carpetas-imagen.config.ts` (el frontend tiene la misma lista en `src/config/carpetasImagen.ts`); el backend rechaza cualquier otra.

Para mover las fotos ya subidas (haz respaldo de la base antes):

```bash
npm run img:mover -- --desde=activos-greenfield/activos            # simulacro
npm run img:mover -- --desde=activos-greenfield/activos --ejecutar # aplica y actualiza activo.imagen
```


## Dónde está cada cosa

```
backend/
├── src/
│   ├── config/        Configuración: entorno.config.ts (variables .env), base-datos.config.ts, carpetas-imagen.config.ts
│   ├── common/        Decoradores y guards compartidos
│   ├── database/      Conexión a PostgreSQL (DatabaseService) y auditoría
│   └── modules/       Un módulo por tema: controllers → services → repositories (+ dto)
├── database/
│   └── migrations/    Migraciones (.mjs) numeradas: 001, 003, 013, 014
└── scripts/           Se ejecutan a mano con npm run …
    ├── db/            migrate, crear-bd, crear-superadmin, crear-migracion, trials-imagen-center, trials-lotes-center
    ├── cloudinary/    uso (espacio usado), mover-imagenes
    └── lib/           entorno.mjs: carga del .env y conexión, compartido por los scripts
```

| Comando | Qué hace |
| :--- | :--- |
| `npm run db:create` | Crea la base local si no existe |
| `npm run db:migrate` / `db:rollback` | Aplica / revierte migraciones |
| `npm run db:nueva-migracion nombre` | Crea una migración vacía |
| `npm run db:seed` | Crea el superadmin (`SUPERADMIN_PASSWORD` en .env) |
| `npm run db:trials-imagen` / `db:trials-lotes` | Registra la imagen de un center y carga sus lotes (mapa de Trials) |
| `npm run img:uso` / `img:mover` | Espacio de Cloudinary / mover fotos a las carpetas nuevas |
