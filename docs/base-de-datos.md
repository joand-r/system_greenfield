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

La `001_esquema_base` no se puede revertir (borraría todo `public`): para volver atrás se restaura un respaldo.

Para generar el diccionario de nuevo, contra una base **local** con todo migrado:

```
node tools/refactor/documentar-bd.mjs --url=postgres://postgres@127.0.0.1:5432/activos_greenfield
```

El script se niega a conectarse a cualquier servidor que no sea local.

## Tipos de personal

`personal.tipo` vale `GREENFIELD` (en planilla), `EXTERNO` (mismos datos, fuera de planilla) o `FAMILIA` (familia de gerencia, dato sensible). Solo `FAMILIA` puede tener `cargo_id` vacío.

Una persona `FAMILIA` solo puede ser titular de una línea. Para todo lo demás (vehículos, cajas, documentos, lugares, usuarios…) la base lo rechaza con triggers `trg_<tabla>_<columna>_sin_familia`, creados en la migración `20261228_160000_tipo_personal`.

Si una tabla nueva referencia `personal`, debe crear su propio trigger con `trg_personal_sin_familia('<columna>')` (excepto líneas).

## Deuda conocida (decidida con el equipo)

| Tema | Detalle | Decisión |
|---|---|---|
| PDFs en la base | `documento_vehiculo.contenido` guarda archivos de hasta 25 MB dentro de PostgreSQL | se deja; vigilar el tamaño en Neon |
| Fechas sin zona | 24 columnas `timestamp` (por ejemplo `created_at` de `usuario`, `taller`, `solicitud_mantenimiento`; `bitacora_auditoria.fecha`) mezcladas con 40 `timestamptz` | se deja; el código compensa con `AT TIME ZONE` |
| Dinero | precisiones distintas (`10,2`, `12,2`, `14,2`, `15,2`); `caja_rendicion_config.valor` es `text` | se deja |
| Largos de texto | `nombre` va de 30 a 255 caracteres, `email` de 120 a 255, `placa` 10 o 15 | se deja |
| Nombres | `campana` (Propiedades) y `trials.campania` escriben distinto la misma palabra | se deja |
