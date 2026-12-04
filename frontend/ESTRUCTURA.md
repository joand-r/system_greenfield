# Estructura del proyecto

Todo se organiza **por módulo** con los mismos nombres en frontend y backend.

| Módulo | Qué contiene |
|---|---|
| `vehiculos` | Control vehicular, información vehicular, solicitudes de mantenimiento, catálogo de vehículos, dashboard y reportes |
| `activos` | Activos, movimientos, lugares, marcas, proveedores |
| `telefonia` | Líneas, celulares, planes, telefonías |
| `organizacion` | Personal y departamentos |
| `administracion` | Superadmin, permisos, usuarios comerciales, catálogos |
| `inicio` | Home, paneles, dashboard general, comentarios, notificaciones |

Fuera de los módulos (compartido): `auth`, `trials`, `upload`.

## Frontend (`frontend/src`)

```
pages/<modulo>/          Páginas (una por ruta). auth y trials son propios.
components/<modulo>/     Componentes del módulo
  └─ modals/             Modales del módulo (con index.ts que los exporta)
components/ui/           Componentes genéricos (botones, modales base, toasts…)
components/layout|marca|historial|panel|notificaciones   Compartidos
services/<modulo>/       Llamadas a la API del módulo
services/                Compartido: api.ts, sesion.ts, auth, notificaciones, upload
config/  hooks/  contexts/  utils/  types/  mocks/  routes/  layouts/
```

Reglas:
- Una página nueva va en `pages/<modulo>/NombrePage.tsx`.
- Su servicio va en `services/<modulo>/nombre.service.ts`.
- Si un componente lo usan dos módulos, va en `components/ui` o en la carpeta compartida que corresponda.
- Imports: se usa el alias `@/` (apunta a `src/`).

## Backend (`backend/src`)

```
modules/<dominio>/<modulo>/
  ├─ controllers/   Rutas HTTP
  ├─ services/      Lógica de negocio
  ├─ repositories/  Consultas SQL (pg)
  ├─ dto/           Validación de entrada
  └─ entities/      Tipos (si aplica)
modules/auth | upload | trials     Módulos compartidos (sin dominio)
common/                            decorators, guards, utils
config/  database/ (migraciones)
```

Dominios y módulos:
- `vehiculos`: control-vehicular, informacion-vehicular, solicitudes-mantenimiento, catalogos-vehiculo
- `activos`: activos, movimientos, lugares, marcas, proveedores
- `telefonia`: lineas, planes, telefonia
- `organizacion`: personal, organizacion
- `administracion`: superadmin, permisos, usuarios-comerciales, catalogos
- `inicio`: dashboard, comentarios, notificaciones

Los permisos por módulo (`usuario_modulo`) usan el **nombre del módulo**, no la carpeta, así que mover carpetas no cambia nada en la base de datos.

## Antes de subir cambios

```
npm run build --workspace=frontend      # tsc + vite build
cd backend && npx tsc --noEmit
```
