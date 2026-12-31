# Respaldo y restauración

Un respaldo que nunca se restauró no es un respaldo. Esta guía es la prueba paso a paso. Se repite **cada 3 meses** y antes de una migración grande.

## Qué hay hoy

| Copia | Dónde | Dura | Sirve para |
|---|---|---|---|
| Rama de Neon | Neon | 6 h | volver atrás un error de hoy |
| `pg_dump` cifrado | GitHub → Actions → **backup** → Artifacts → `db-backup` | 14 días, un solo archivo (cada corrida reemplaza al anterior) | perder la base entera |

Se genera cada domingo 07:00 UTC (03:00 Bolivia) y a mano con **Run workflow**. Está cifrado con la clave `BACKUP_PASSPHRASE`, que también debe estar guardada fuera de GitHub.

## La prueba (≈ 20 min)

```
Descargar → Descifrar → Descomprimir → Restaurar en una base de PRUEBA → Comparar → Borrar todo
```

**Nunca se restaura sobre la base de producción.** El destino es una base local o un proyecto de Neon nuevo y gratuito.

### 1. Descargar
GitHub → Actions → **backup** → la última ejecución → Artifacts → `db-backup`. Si no hay ejecución reciente, **Run workflow** y esperar el ✅.

### 2. Descifrar y descomprimir
En PowerShell, dentro de la carpeta donde quedó el archivo:

```powershell
gpg --output respaldo.sql.gz --decrypt backup_XXXX.sql.gz.gpg
node -e "const fs=require('fs'),z=require('zlib'),s=require('stream');s.pipeline(fs.createReadStream('respaldo.sql.gz'),z.createGunzip(),fs.createWriteStream('respaldo.sql'),e=>{if(e)throw e})"
```

`gpg` pide la clave `BACKUP_PASSPHRASE`. Si pide una clave y no la tienes, el respaldo no se puede abrir: **esa es la falla más grave que esta prueba detecta**.

### 3. Crear la base de prueba (una de las dos)

| Opción | Cómo |
|---|---|
| Local | `createdb -U postgres prueba_restauracion` |
| Neon | proyecto nuevo (gratis) → copiar la cadena **directa** (sin `-pooler`) |

### 4. Restaurar
Usa `psql` de la versión 18 (la misma con la que se genera el respaldo). Con una versión más vieja puede fallar en líneas como `\restrict` o `transaction_timeout`.

```powershell
psql -v ON_ERROR_STOP=1 "<cadena de la base de prueba>" -f respaldo.sql
```

Debe terminar sin ningún `ERROR`. Anota cuánto tardó: ese es tu tiempo real de recuperación.

### 5. Comparar con producción
Solo lee (la conexión se abre en modo solo lectura). Desde la carpeta `backend`:

```powershell
$env:BD_ORIGEN="<cadena directa de producción>"
$env:BD_RESTAURADA="<cadena de la base de prueba>"
npm run db:comparar-bases
```

| Resultado | Qué significa |
|---|---|
| ✅ idéntica | todo volvió |
| ✅ estructura completa, filas distintas | normal: hubo actividad entre el respaldo y hoy |
| ❌ tablas, vistas, índices o disparadores faltantes | la restauración está incompleta: no vale el respaldo |

Al terminar, cierra la consola o ejecuta `Remove-Item Env:BD_ORIGEN, Env:BD_RESTAURADA` para que las cadenas no queden en la sesión.

### 6. Probar el sistema (opcional, 5 min)
Con la base de prueba, levantar el backend local y entrar con el Administrador:

```powershell
$env:DATABASE_URL="<cadena de la base de prueba>"
npm run start:dev -w backend
```

Abrir Activos, Vehículos y Caja chica. Si las pantallas cargan con datos, la restauración sirve de verdad.

### 7. Borrar todo
El respaldo tiene datos personales. Al terminar:

- borrar `respaldo.sql`, `respaldo.sql.gz` y el `.gpg` descargado;
- borrar la base de prueba (`dropdb` o el proyecto de Neon).

## Si se pierde producción de verdad
1. Restaurar el respaldo (pasos 1–4) en una base **nueva** de Neon.
2. Cambiar `DATABASE_URL` en Render a la cadena nueva y reiniciar.
3. Revisar el paso 5 contra la base nueva y entrar con el Administrador.

## Registro de pruebas

| Fecha | Respaldo usado | Destino | Tardó | Resultado | Quién |
|---|---|---|---|---|---|
| 2026-12-31 | base de ensayo local (105 tablas, simulado) | Postgres local | — | ✅ idéntica; ❌ detectó una tabla borrada a propósito | asistente |
| _pendiente_ | respaldo real de GitHub | | | | |
