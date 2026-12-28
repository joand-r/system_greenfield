# Cumplimiento de normas

Estado al cierre de la Etapa 6. **Cumple** = verificado en el código; **Parcial** = hay base pero falta algo.

## Calidad del producto (ISO/IEC 25010)

| Característica | Estado | Evidencia |
|---|---|---|
| Adecuación funcional | Cumple | Módulos por dominio (activos, telefonía, vehículos, propiedades, recepción, patrimonio) |
| Eficiencia | Cumple | Frontend con carga diferida por página; build con `vite build` sin avisos |
| Compatibilidad | Cumple | API REST con prefijo `/api`; CORS limitado a `FRONTEND_URL` |
| Usabilidad | Parcial | Accesibilidad mejorada (sección WCAG); contraste pendiente de decisión |
| Fiabilidad | Cumple | `enableShutdownHooks`; transacciones en operaciones compuestas; migraciones reversibles (excepto 001) |
| Seguridad | Cumple | Auth, roles, bloqueo, auditoría, cabeceras, límite de peticiones y sesiones revocables (ver `docs/seguridad.md`) |
| Mantenibilidad | Parcial | Capas controlador → servicio → repositorio; `tsc` estricto; 26 pruebas de backend; `linea.repository.ts` sigue largo (1297 líneas) |
| Portabilidad | Cumple | Configuración por entorno, sin rutas absolutas; despliegue Cloudflare + Render + Neon |

## Seguridad de la información (ISO/IEC 27001 / 27002)

| Control | Estado | Evidencia |
|---|---|---|
| A.5.15 Control de acceso | Cumple | `JwtAuthGuard`, `ModuloGuard`, `RolesGuard` con pruebas |
| A.5.17 Autenticación | Parcial | bcrypt, bloqueo tras 5 intentos, límite por IP y cuenta, revocación al cambiar clave; falta segundo factor |
| A.5.34 Privacidad de datos personales | Parcial | `docs/datos-personales.md`; faltan plazos aprobados |
| A.8.13 Respaldo | Cumple | Respaldo semanal cifrado AES-256 (clave obligatoria) |
| A.8.15 Registro de eventos | Cumple | Tabla `bitacora_auditoria` inmutable; logs a stdout sin correos |
| A.8.24 Criptografía | Cumple | Respaldos cifrados AES-256; TLS con verificación de certificado hacia Neon; HSTS |
| A.8.25 Desarrollo seguro | Parcial | TypeScript estricto, ESLint, pruebas; quedan avisos de `npm audit` que exigen subir versión mayor |
| A.8.28 Codificación segura | Cumple | Consultas parametrizadas con `pg`; sin `innerHTML`; HTML escapado en el reporte de líneas; subida de imágenes validada |

## OWASP ASVS 4.0 nivel 2 / Top 10

| Área | Estado | Evidencia |
|---|---|---|
| V2 Autenticación | Cumple | Mensajes genéricos, tiempo de respuesta igual con usuario inexistente, límite de intentos |
| V3 Sesión | Parcial | Tokens revocados al cambiar la clave; expiración configurable; el token sigue en el navegador (ver `docs/seguridad.md`) |
| V4 Control de acceso | Cumple | Guardias por módulo y rol en cada controlador |
| V5 Validación | Cumple | `ValidationPipe` con `whitelist` y `forbidNonWhitelisted`; validadores de dominio probados |
| V7 Registros | Cumple | Sin datos personales en logs |
| V12 Archivos | Cumple | Tipo y contenido real verificados; PDF privados con enlace de 5 minutos |
| V8 Datos protegidos | Parcial | Ver ISO 27002 A.5.34 |
| V14 Configuración | Cumple | Cabeceras de seguridad, CSP, HSTS y límite de peticiones (CSP del frontend en modo reporte) |
| A03 Inyección | Cumple | SQL parametrizado |
| A01 Control de acceso roto | Cumple | Catálogos públicos ahora exigen sesión |
| A05 Mala configuración | Cumple | Cabeceras de seguridad, sin `X-Powered-By` |
| A06 Componentes vulnerables | Parcial | `npm audit fix` sin cambio de versión mayor; el resto en `docs/seguridad.md` |
| A07 Fallas de autenticación | Cumple | Bloqueo y límite de intentos |
| A10 SSRF | Cumple | La subida de imágenes ya no acepta URLs ni rutas |

## Ciclo de vida y requisitos (ISO/IEC/IEEE 12207 y 29148)

| Práctica | Estado | Evidencia |
|---|---|---|
| Documentación de arquitectura | Cumple | `docs/` con arquitectura y base de datos (103 tablas, 195 FK) |
| Gestión de cambios en BD | Cumple | Migraciones por módulo con subida y bajada |
| Verificación | Parcial | 26 pruebas de backend; sin pruebas de frontend |
| Trazabilidad de requisitos | Parcial | Planes por módulo en el proyecto; sin matriz formal |

## Usabilidad y accesibilidad (ISO 9241 / WCAG 2.2 AA)

| Criterio | Estado | Cambio |
|---|---|---|
| 1.1.1 Alternativas de texto | Cumple | 26 imágenes con `alt` |
| 1.3.1 Información y relaciones | Cumple | `CampoFormulario` enlaza etiqueta y control; ~130 controles sueltos con `aria-label`; errores con `role="alert"` |
| 1.4.3 Contraste mínimo | **No cumple** | `body-color #788293` (3.9:1) y `text-gray-400` (2.5:1) bajo el 4.5:1. No se cambió para no alterar el diseño. Opción: `#667085` (4.97:1) y `gray-500` |
| 2.1.1 Teclado | Cumple | Imagen ampliable y selector `ComboboxCreator` operables con teclado |
| 2.1.2 Sin trampas de teclado | Cumple | Esc cierra el modal |
| 2.4.1 Saltar bloques | Cumple | Enlace "Saltar al contenido" en el layout |
| 2.4.3 Orden del foco | Cumple | Los modales llevan el foco dentro, lo atrapan con Tab y lo devuelven al cerrar |
| 3.3.1 Identificación de errores | Cumple | Mensajes asociados con `aria-describedby` |
| 4.1.2 Nombre, función, valor | Cumple | `role` y `aria-*` en diálogos, combobox y opciones |

## 12 factores

| Factor | Estado |
|---|---|
| III Configuración | Cumple: todo por variables de entorno (incluidas las VAPID, ahora en `entorno.config.ts`); `.env.example` coincide con las variables usadas |
| XI Registros | Cumple: salida estándar, sin `console.*` |
| IX Desechabilidad | Cumple: cierre ordenado con `enableShutdownHooks` |
| X Paridad dev/prod | Cumple: mismas migraciones y mismo motor (PostgreSQL) |

## Pendiente para las siguientes etapas

- **Seguridad pendiente:** subir versiones mayores de Nest, React Router y Vite; token en cookie `HttpOnly`; segundo factor (ver `docs/seguridad.md`).
- **Etapa 7:** README, licencia, `.gitignore`, CI, lista de verificación de versión, reescribir `frontend/ESTRUCTURA.md`.
- **Decisión del dueño:** contraste de color (ver tabla WCAG).
