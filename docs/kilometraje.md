# Kilometraje desde Google Sheets

Vehículos → **Kilometraje**: muestra el km al día de cada camioneta, leído de la hoja de rendiciones de combustible.

## Qué muestra la pantalla
Solo las camionetas **asignadas a alguien** (con acta de entrega vigente). Tres tarjetas filtran la lista:

- **Asignadas**: todas, con su km actual, la fecha y la fuente del último registro.
- **Desactualizadas**: asignadas sin ningún registro de km en los últimos 7 días (o sin ninguno), las más atrasadas primero.
- **Por revisar de la hoja**: lecturas dudosas de la hoja, de cualquier placa. Se aprueban o se descartan ahí.

Al tocar una camioneta se abre su página de cargas de combustible (`/admin/panel/vehiculos/kilometraje/:id`): km actual, cargas y recorrido de los últimos 30 días, promedio entre cargas y la tabla compacta de cargas con su recorrido desde la carga anterior.

## En los reportes
Vehículos → Reportes tiene la vista **Combustible**: las cargas del período, con filtro por camioneta y estado, en PDF o Excel. El reporte de cada camioneta incluye su sección «Cargas de combustible» (las últimas 60).

## Qué lee
Pestaña `RENDICIONES` (nombre configurable). Se buscan las columnas **por su nombre**, no por su posición:

| Columna | Uso |
|---|---|
| `ID_RENDICION` | Identifica la fila: leer dos veces no duplica |
| `PLACA` | Se normaliza (mayúsculas, sin espacios ni guiones) y se busca entre los vehículos |
| `KM` | Entero. Solo cuentan las filas con km |
| `FECHA_DOCUMENTO` (o `FECHA_REGISTRO`) | Fecha de la lectura |
| `RESPONSABLE` | Quién la reportó (solo se muestra) |

No se leen ni se guardan teléfonos, NIT, montos ni imágenes.

## Reglas
Las lecturas de cada camioneta se ordenan por fecha. El sistema busca la serie más larga que nunca baja y no sube más de 1.500 km por día transcurrido; esas lecturas son **válidas**. Un solo km equivocado (por ejemplo, uno demasiado alto) queda fuera de la serie y no arrastra a las lecturas buenas que le siguen. Si hay empate, la lectura más nueva es la que va a revisión. Las que quedan fuera van a **Por revisar** con su motivo, y la tabla muestra el km y la fecha válidos de antes y de después:

| Motivo | Qué pasó |
|---|---|
| Sin placa / Placa no registrada | La fila no se puede ligar a una camioneta |
| Km no válido | Vacío, negativo o con decimales (por ejemplo `9.431`) |
| Km menor al anterior / Km fuera de serie | Probable error de digitación |

Desde la pantalla (permiso `vehiculos_registrar`) se puede **aprobar** una lectura con km bajo o con salto, o **descartarla**. Esa decisión se conserva al volver a leer la hoja.

**Al día**: última lectura válida de hace 7 días o menos.

## Filas que desaparecen de la hoja

- Cada lectura deja en el sistema exactamente lo que hay en la hoja: una fila borrada, sin km o con la fecha ilegible se retira también de las lecturas guardadas.
- Protecciones: si la hoja llega vacía no se borra nada; la lectura automática no retira de golpe más de la mitad de lo guardado (con 20 lecturas o más). En ese caso la pantalla avisa y se resuelve con «Leer la hoja ahora», que sí las retira.
- Las aprobaciones o descartes hechos a mano sobre una fila retirada se pierden con ella.
- El desplegable «Qué se leyó de la hoja» muestra filas leídas, ignoradas, con su causa, y retiradas.

## Un solo km por camioneta

La vista `v_vehiculo_km` da, por camioneta, su km más reciente por fecha (si el mismo día hay varios, el mayor), con su fuente:

- actividades no anuladas: revisión, mantenimiento, entrega, baja, préstamo (y su devolución), siniestro, incidencia;
- lecturas **válidas** del combustible (hoja). Las que están por revisar o descartadas no cuentan.

Ese km es el `kilometraje_actual` de `v_vehiculos_control` (con `kilometraje_fecha` y `kilometraje_fuente`) y el que usan las alertas de mantenimiento por km. Es una vista: anular una actividad o descartar una lectura corrige el km solo.

## Configuración (Render)
1. En Google Cloud: crear un proyecto, activar **Google Sheets API** y crear una **cuenta de servicio**. Descargar su clave JSON (no subirla al repo).
2. Compartir la hoja con el correo de la cuenta de servicio, como **lector**.
3. En Render → Environment:

| Variable | Valor |
|---|---|
| `KM_HOJA_ID` | El texto entre `/d/` y `/edit` en la URL de la hoja |
| `KM_HOJA_PESTANA` | `RENDICIONES` (opcional) |
| `GOOGLE_CUENTA_EMAIL` | `client_email` del JSON |
| `GOOGLE_CUENTA_CLAVE` | `private_key` del JSON, en una sola línea con `\n` |
| `KM_SINCRONIZAR_CADA_MINUTOS` | `60` por defecto; `0` = solo con el botón |

4. Reiniciar el backend. Sin estas variables la pantalla funciona, pero avisa que la hoja no está conectada.

## Base de datos
Base de datos (todo en `005_vehiculos`): tablas `lectura_km` (una fila por fila de la hoja) y `lectura_km_sync` (registro de cada lectura), y la vista `v_vehiculo_km`.

## Puntos técnicos
- La lectura usa la API de Sheets con un token firmado (RS256) con `node:crypto`: sin dependencias nuevas.
- Cada ciclo automático lee solo si pasó el tiempo configurado desde la última lectura correcta. Una lectura a la vez.
- API: `GET /control-vehicular/kilometraje`, `GET …/por-revisar`, `GET …/cargas?desde&hasta`, `GET …/vehiculos/:id/lecturas`, `POST …/sincronizar`, `PUT …/lecturas/:id/revision`.

## Qué se guarda y cuánto

- Una fila por registro de combustible con placa, km y fecha (`lectura_km`). No hay una tabla de "km actual": el km vigente se calcula en `v_vehiculo_km` y no ocupa espacio.
- El km de revisiones, mantenimientos y demás actividades ya vive en cada actividad; no se copia a ninguna parte.
- El registro de lecturas de la hoja (`lectura_km_sync`) conserva solo las últimas 50 y la última correcta.
