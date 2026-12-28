# Datos personales: inventario y tratamiento

Documento de apoyo para ISO 27001/27002 (A.5.34 privacidad) y buenas prácticas de protección de datos. Describe qué datos personales guarda el sistema, dónde, quién accede y cuánto tiempo se conservan.

## 1. Inventario

| Dato | Dónde se guarda | Acceso | Sensibilidad |
|---|---|---|---|
| Nombre, usuario, correo de acceso | `usuario` | Superadmin; el propio usuario | Media |
| Contraseña | `usuario.password` (hash bcrypt, 10 rondas) | Nadie (nunca sale por la API) | Alta |
| Fecha de nacimiento | `personal.fecha_nacimiento` | Por permiso de módulo | Media |
| Celular personal y corporativo | `personal.celular_personal`, `celular_corporativo` | Por permiso de módulo | Media |
| Contacto de emergencia (nombre y teléfono) | `personal.emergencia_nombre`, `emergencia_telefono` | Por permiso de módulo | Alta (datos de terceros) |
| Carnet de identidad (PDF) y licencia (PDF) | Cloudinary privado; en BD solo el identificador (`carnet_pdf_id`, `licencia_pdf_id`) | Por permiso de módulo | Alta |
| Archivos de documentos de Recepción (PDF o foto) | Cloudinary privado; en BD solo la referencia `privado://…` (los anteriores siguen con enlace público) | Por permiso de módulo, aperturas auditadas | Media |
| Vencimiento de licencia | `personal.licencia_vence` | Por permiso de módulo | Baja |
| CI de personas externas (propiedades) | `prop_persona.ci` (único) | Por permiso de módulo | Alta |
| CI de quien recibe una entrega | `actividad_entrega.receptor_ci` | Entregas de activos | Alta |
| Dirección de lugares y proveedores | `lugar`, `proveedor` | Por permiso de módulo | Baja |
| Placa, chasis, IMEI, número de línea | `activo`, `motorizados`, `celulares`, `linea` | Por permiso de módulo | Media (identifican a una persona si se cruzan) |
| Documentos de vehículos (PDF) | `documento_vehiculo.contenido` (bytea, hasta 25 MB) | Por permiso de módulo | Media |
| Suscripciones de avisos push | `push_suscripcion` | El propio usuario | Baja |
| Registro de auditoría | `bitacora_auditoria` (inmutable) | Superadmin | Media |

## 2. Principios aplicados

- **Mínimo necesario:** la API no devuelve `password`, intentos fallidos ni bloqueos al frontend.
- **Acceso por módulo y rol:** `JwtAuthGuard` + `ModuloGuard` + `RolesGuard`; el permiso se evalúa en cada petición.
- **Registros sin datos personales:** los logs del servidor identifican al usuario por su `id`, no por correo ni nombre (cambio de la Etapa 5).
- **Archivos privados:** los PDF personales van a Cloudinary en modo privado y en la base solo se guarda su identificador; la revisión del acceso a esos archivos queda para la Etapa 6.
- **Respaldos cifrados:** el respaldo semanal se cifra con AES-256 y es obligatorio tener `BACKUP_PASSPHRASE` (de lo contrario el flujo falla en vez de guardar sin cifrar).
- **Datos de ejemplo ficticios:** el repositorio, las pruebas y la documentación no contienen datos reales.

## 3. Conservación

| Dato | Plazo recomendado | Estado actual |
|---|---|---|
| Cuenta de usuario | Mientras haya relación laboral; luego desactivar | Se desactiva, no se borra (trazabilidad) |
| Auditoría | Mínimo 2 años | Sin purga automática |
| Respaldo en GitHub | 14 días | Configurado (`retention-days: 14`) |
| PDF de carnet/licencia | Mientras la persona esté activa | Pendiente definir purga al dar de baja |
| Suscripciones push vencidas | Hasta que el servicio devuelva 404/410 | Se borran automáticamente |

### Familia de gerencia

Las personas de tipo `FAMILIA` son un dato sensible: solo se ven con el permiso `rec_personal_familia` (por defecto, Administrador), salvo en Telefonía, donde pueden ser titulares de línea. No pueden tener usuario, vehículo, caja ni documentos.

## 4. Pendientes para el responsable de datos

1. Aprobar los plazos de la tabla anterior.
2. Definir el procedimiento de baja (borrar o anonimizar PDF personales al terminar la relación).
3. Informar a las personas registradas qué datos se guardan y para qué (aviso de privacidad interno).
4. Revisar quién tiene el rol con acceso al módulo Personal.
