# Estructura del proyecto

Todo se organiza **por módulo**, con los mismos nombres en el frontend y en el backend.

```
.
├── backend/        API NestJS
├── frontend/       Aplicación React
├── docs/           Documentación
├── .github/        Integración continua y respaldos
└── wrangler.jsonc  Publicación del frontend (archivos estáticos)
```

## Módulos

| Módulo | Backend (`modules/`) | Frontend (`pages/`, `components/`, `services/`) |
|---|---|---|
| Activos | `activos/` (activos, lugares, marcas, movimientos, proveedores) | `activos` |
| Vehículos | `vehiculos/` (control, información, solicitudes, catálogos) | `vehiculos` |
| Telefonía | `telefonia/` (líneas, planes, telefonía) | `telefonia` |
| Organización | `organizacion/` (organización, personal) | `organizacion` |
| Propiedades | `propiedades/` | `propiedades` |
| Recepción | `recepcion/` | `recepcion` |
| Caja chica | `caja-chica/` | `cajaChica` |
| Trials | `trials/` | `trials` |
| Administración | `administracion/` (catálogos, permisos, superadmin, usuarios comerciales) | `administracion` |
| Inicio | `inicio/` (comentarios, dashboard, notificaciones) | `inicio` |
| Compartidos | `auth/`, `upload/` | `auth`, `ui`, `layout`, `marca`, `historial`, `notificaciones` |

## Frontend (`frontend/src`)

```
pages/<modulo>/          Una página por ruta
components/<modulo>/     Componentes del módulo (modals/ con su index.ts)
components/ui/           Componentes genéricos: botones, modales, campos, toasts
services/<modulo>/       Llamadas a la API del módulo
services/http/           Cliente HTTP común
config/ hooks/ contexts/ utils/ mocks/ routes/ layouts/ styles/
```

- Imports con el alias `@/` (apunta a `src/`).
- Si dos módulos usan un componente, va en `components/ui` o en la carpeta compartida que corresponda.
- Colores y modo oscuro: `tailwind.config.js` (verde principal `#06402B`, modo oscuro por clase).

## Backend (`backend/src`)

```
modules/<dominio>/<modulo>/
  ├─ controllers/    Rutas HTTP y permisos
  ├─ services/       Reglas de negocio
  ├─ repositories/   Consultas SQL con pg
  └─ dto/            Validación de lo que entra
common/              decorators, guards, middleware (cabeceras, límite de peticiones), utils
config/              Lectura de variables de entorno y de la base
database/            Conexión (DatabaseService) y auditoría
```

- Un controlador no consulta la base; un repositorio no conoce HTTP.
- Todo campo que entra por el cuerpo de una petición debe estar en su DTO (se rechazan los campos desconocidos).
- Permisos: `@Modulo('clave')` en el controlador. El `ModuloGuard` consulta la base en cada petición.

## Base de datos (`backend/database`)

- `migrations/`: archivos `.mjs` numerados, con `up` y `down`, idempotentes.
- Las tablas de Propiedades viven en el schema `propiedades` y las de Recepción en `recepcion`; el resto, en `public`.
- Crear una migración nueva: `npm run db:nueva-migracion -w backend nombre`.
- Nunca se edita una migración que ya se aplicó en producción: los cambios van en una nueva.

## Agregar un módulo nuevo

1. Migración: tablas y un `INSERT INTO modulo` con su clave de permiso.
2. Backend: carpeta en `modules/<dominio>/`, con controller, service, repository y DTO; `@Modulo('clave')` en el controlador.
3. Frontend: `pages/<modulo>/`, `components/<modulo>/`, `services/<modulo>/` y su ruta.
4. Pruebas en `backend/test/` y `npm run verificar` en verde.
