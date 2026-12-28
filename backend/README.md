# Backend - NestJS (Arquitectura Limpia Multicapas)

Servidor persistente Node.js sin entorno Serverless, optimizado para PostgreSQL y preparado para producción continua.

## 🚀 Inicio Rápido

1. Instalar dependencias:
   ```bash
   cd backend
   npm install
   ```

2. Configurar variables de entorno: copia `.env.example` a `.env` y completa los valores (la plantilla explica cada uno).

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

**Migraciones** (`database/migrations/`): un archivo por módulo, cada uno con `up` y `down` y siempre idempotente.

| Archivo | Módulo |
|---|---|
| `001_esquema_base` | Esquema base, tipos, vistas y datos iniciales |
| `002_organizacion` | Departamentos, cargos y personal |
| `003_usuarios_permisos` | Usuarios, permisos y sesiones revocables |
| `004_trials` | Mapa de Trials: centros, campañas, lotes y parcelas |
| `005_vehiculos` | Control vehicular |
| `006_caja_chica` | Cajas chicas, gastos, reposiciones y alertas |
| `007_activos` | Activos y líneas, código automático por lugar |
| `008_propiedades` | Propiedades (schema `propiedades`) |
| `009_recepcion` | Recepción (schema `recepcion`) |

Un cambio nuevo de un módulo ya publicado va en una migración nueva (`npm run db:nueva-migracion nombre`); al cerrar la etapa se une al archivo de su módulo.

`npm run db:migrate` aplica solo las pendientes. El historial de una base que ya tenía las migraciones anteriores se ajusta solo, sin ejecutar nada. Una migración que ya se aplicó en producción no se edita: el cambio va en una nueva.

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
│   └── migrations/    Migraciones (.mjs) numeradas
└── scripts/           Se ejecutan a mano con npm run …
    ├── db/            migrate, crear-bd, crear-superadmin, crear-migracion, verificar-produccion, datos de demostración
    ├── cloudinary/    uso (espacio usado), mover-imagenes
    └── lib/           entorno.mjs: carga del .env y conexión, compartido por los scripts
```

| Comando | Qué hace |
| :--- | :--- |
| `npm run db:create` | Crea la base local si no existe |
| `npm run db:migrate` / `db:rollback` | Aplica / revierte migraciones |
| `npm run db:nueva-migracion nombre` | Crea una migración vacía |
| `npm run db:seed` | Crea el superadmin (`SUPERADMIN_PASSWORD` en .env) |
| `npm run db:setup` | Crea la base, migra y crea el superadmin |
| `npm run db:verificar` | Revisa la base de producción (solo lectura) |
| `npm run push:claves` | Genera las claves VAPID de los avisos push |
| `npm run img:uso` / `img:mover` | Espacio de Cloudinary / mover fotos a las carpetas nuevas |
