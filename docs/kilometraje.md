# Kilometraje desde Google Sheets

Vehículos → **Kilometraje**: muestra el km al día de cada camioneta, leído de la hoja de rendiciones de combustible.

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
Las lecturas de cada camioneta se ordenan por fecha. Una lectura es **válida** si no baja respecto a la última válida y no sube más de 1.500 km por día transcurrido. Si no, va a **Por revisar** con su motivo:

| Motivo | Qué pasó |
|---|---|
| Sin placa / Placa no registrada | La fila no se puede ligar a una camioneta |
| Km no válido | Vacío, negativo o con decimales (por ejemplo `9.431`) |
| Km menor al anterior / Salto muy grande | Probable error de digitación |

Desde la pantalla (permiso `vehiculos_registrar`) se puede **aprobar** una lectura con km bajo o con salto, o **descartarla**. Esa decisión se conserva al volver a leer la hoja.

**Al día**: última lectura válida de hace 7 días o menos.

## Qué NO hace (todavía)
No cambia las alertas de mantenimiento ni el "kilometraje actual" del Control Vehicular. Son independientes: la pantalla muestra, de ser distinto, el km que hay en control.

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
Migración `20261228_210000_lectura_km`: tablas `lectura_km` (una fila por fila de la hoja) y `lectura_km_sync` (registro de cada lectura). Al cerrar la etapa se une a `005_vehiculos`.

## Puntos técnicos
- La lectura usa la API de Sheets con un token firmado (RS256) con `node:crypto`: sin dependencias nuevas.
- Cada ciclo automático lee solo si pasó el tiempo configurado desde la última lectura correcta. Una lectura a la vez.
- API: `GET /control-vehicular/kilometraje`, `GET …/por-revisar`, `GET …/vehiculos/:id/lecturas`, `POST …/sincronizar`, `PUT …/lecturas/:id/revision`.
