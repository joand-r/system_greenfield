# Base de datos

PostgreSQL (Neon en producción). Todas las tablas del sistema, columna por columna, están en [`base-de-datos-diccionario.md`](base-de-datos-diccionario.md).

## Cómo está organizada

| Schema | Módulo | Prefijo |
|---|---|---|
| `public` | Base, Organización, Usuarios y permisos, Activos, Telefonía, Vehículos, Caja chica, Comercial, Inicio | sin prefijo (`caja_` en Caja chica) |
| `propiedades` | Propiedades | `prop_` |
| `recepcion` | Recepción | `rec_` |
| `trials` | Ensayos (Trials) | sin prefijo |

- La base queda con `search_path = public, propiedades, recepcion`; las consultas no necesitan escribir el schema. `trials` siempre se escribe completo (`trials.lote`).
- Una migración nueva de Propiedades o Recepción empieza con `SELECT set_config('search_path', 'propiedades, public', true)` para crear lo nuevo en su schema.
- `lote`, `campana` y `lote_campana` son solo de Propiedades pero siguen en `public` (decisión del 2026-12-23).

## Convenciones

| Tema | Regla |
|---|---|
| Nombres | `snake_case`, en español, singular (salvo los históricos: `celulares`, `motorizados`, `contenedores`, `roles`) |
| Llaves | `id BIGSERIAL` en todas las tablas; las FK se llaman `<tabla>_id` y siempre tienen índice |
| Estados | `ENUM` de PostgreSQL para los estados de Activos y Vehículos; `VARCHAR` con `CHECK` en la mayoría del resto |
| Borrado | las tablas de detalle usan `ON DELETE CASCADE`; `registrado_por` y similares usan el valor por defecto (no permite borrar usuarios con historial) |
| Auditoría | `bitacora_auditoria` es inmutable (un trigger impide editar o borrar sus filas) |
| Integridad | las reglas de negocio críticas viven también en triggers y `CHECK`, no solo en el código |

## Migraciones

Un archivo por módulo en `backend/database/migrations/`, todas idempotentes y dentro de una transacción:

| Archivo | Módulo |
|---|---|
| `001_esquema_base` | Base |
| `002_organizacion` | Departamentos, cargos y personal |
| `003_usuarios_permisos` | Usuarios, permisos y sesiones revocables |
| `004_trials` | Trials |
| `005_vehiculos` | Control vehicular |
| `006_caja_chica` | Caja chica |
| `007_activos` | Activos y líneas |
| `008_propiedades` | Propiedades |
| `009_recepcion` | Recepción |

Se comprobó que **bajar todas las migraciones de la 009 a la 002 y volver a subirlas deja el esquema idéntico**, y que una base nueva queda igual a una migrada con los archivos anteriores.

Una base que ya tenía las migraciones anteriores (003, 014 a 025) pasa sola al historial nuevo la primera vez que se ejecuta `npm run db:migrate`: no ejecuta nada, solo renombra el historial. Si le faltaba alguna de las anteriores, se detiene y lo avisa.

Los cambios con fecha que ya estaban en producción (2026-12-28) se sumaron al archivo de su módulo:

| Cambio | Ahora en |
|---|---|
| Tipo de personal (GREENFIELD, EXTERNO, FAMILIA) y permiso `rec_personal_familia` | `009_recepcion` |
| Vencimiento del carnet (`personal.carnet_vence`) | `009_recepcion` |
| Observaciones al devolver un préstamo de camioneta | `005_vehiculos` |
| Cantidad de activos menores (`activo.cantidad`) | `007_activos` |

El tipo de personal va en la 009 y no en la 002 porque sus disparadores recorren todas las tablas que apuntan a `personal`, y esas tablas se crean en archivos posteriores. Una base que ya tenía esos cambios con fecha no ejecuta nada. Una base que tenía el archivo del módulo pero no el cambio vuelve a ejecutar ese módulo (es idempotente) y lo recibe. El script `tools/limpieza/absorber-migraciones.mjs` borra los 4 archivos sueltos.

La `001_esquema_base` no se puede revertir (borraría todo `public`): para volver atrás se restaura un respaldo.

Para generar el diccionario de nuevo, contra una base **local** con todo migrado:

```
node tools/refactor/documentar-bd.mjs --url=postgres://postgres@127.0.0.1:5432/activos_greenfield
```

El script se niega a conectarse a cualquier servidor que no sea local.

## Respaldo

Cómo se genera, cómo se restaura y cómo se comprueba: [`respaldo-y-restauracion.md`](respaldo-y-restauracion.md).

## Deuda conocida (decidida con el equipo)

| Tema | Detalle | Decisión |
|---|---|---|
| PDFs en la base | `documento_vehiculo.contenido` guarda archivos de hasta 25 MB dentro de PostgreSQL | se deja; vigilar el tamaño en Neon |
| Fechas sin zona | 24 columnas `timestamp` (por ejemplo `created_at` de `usuario`, `taller`, `solicitud_mantenimiento`; `bitacora_auditoria.fecha`) mezcladas con 40 `timestamptz` | se deja; el código compensa con `AT TIME ZONE` |
| Dinero | precisiones distintas (`10,2`, `12,2`, `14,2`, `15,2`); `caja_rendicion_config.valor` es `text` | se deja |
| Largos de texto | `nombre` va de 30 a 255 caracteres, `email` de 120 a 255, `placa` 10 o 15 | se deja |
| Nombres | `campana` (Propiedades) y `trials.campania` escriben distinto la misma palabra | se deja |
