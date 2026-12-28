# Seguridad

Estado al cierre de la Etapa 6. Cubre OWASP Top 10, ASVS nivel 2 y los controles de ISO 27002 que aplican a este sistema.

## 1. Controles activos

| Área | Control | Dónde |
|---|---|---|
| Acceso | JWT en cada ruta privada, permisos por módulo y por rol | `JwtAuthGuard`, `ModuloGuard`, `RolesGuard` |
| Acceso | Los catálogos de lugares, marcas y proveedores ya exigen sesión (antes se podían leer sin ingresar) | controladores de `activos/*` |
| Sesión | La clave que cambia un administrador deja sin valor los tokens anteriores (`usuario.sesion_valida_desde`) | `jwt.strategy.ts`, `sesion.ts`, migración 025 |
| Ingreso | Bloqueo de la cuenta tras 5 intentos (15 min); mensaje genérico; tiempo de respuesta igual si el usuario no existe | `auth.service.ts` |
| Ingreso | Límite por IP y por cuenta: 10 intentos por cuenta y 300 por IP cada 15 min | `limites.ts` |
| Público | Comentarios del inicio: 10 por hora por IP | `limites.ts` |
| API | Límite general de 2400 peticiones por minuto por IP | `limites.ts` |
| API | Cabeceras: `nosniff`, `X-Frame-Options: DENY`, CSP restrictiva, `Cache-Control: no-store`, `Referrer-Policy`, `Permissions-Policy`, HSTS en producción; sin `X-Powered-By` | `cabeceras-seguridad.middleware.ts` |
| Entrada | `ValidationPipe` con lista blanca; los envíos de imágenes y PDF tienen DTO | `main.ts`, `upload.dto.ts` |
| Archivos | Solo se aceptan imágenes en data URI (JPG, PNG, WEBP, GIF) y se comprueba el contenido real; ya no se aceptan rutas ni URLs | `formatos.ts`, `upload.service.ts` |
| Archivos | Carnet, licencia y archivos de los documentos de Recepción en Cloudinary tipo `authenticated`; el enlace vence en 5 minutos (carnet y licencia) o 15 (documentos) y cada apertura queda auditada | `upload.service.ts`, `documentos.service.ts` |
| Base de datos | Consultas parametrizadas; TLS con verificación de certificado en Neon (se puede forzar con `DB_SSL_VERIFICAR`) | `base-datos.config.ts` |
| Frontend | El reporte imprimible de líneas escapa todos los datos antes de armar el HTML | `utils/html.ts`, `reporteLineas.ts` |
| Frontend | `_headers` de Cloudflare: HSTS, `Permissions-Policy`, COOP y CSP en modo solo reporte | `frontend/public/_headers` |
| Secretos | Todo por variables de entorno; `.env*` fuera de Git; respaldo cifrado obligatorio | `.gitignore`, `backup.yml` |

## 2. Hallazgos de esta etapa

| Gravedad | Hallazgo | Estado |
|---|---|---|
| Alta | `/upload/image` pasaba el texto recibido a Cloudinary tal cual; un texto con una ruta del servidor o una URL se leía o descargaba | Corregido |
| Alta | Lugares, marcas y proveedores se podían listar sin ingresar | Corregido |
| Alta | El reporte de líneas insertaba datos de la base sin escapar en una ventana nueva (XSS almacenado) | Corregido |
| Media | Sin límite de peticiones ni de intentos de ingreso por IP | Corregido |
| Media | Sin cabeceras de seguridad en la API | Corregido |
| Media | Tokens de 30 días que seguían valiendo después de un cambio de clave hecho por un administrador | Corregido |
| Media | Conexión a Neon sin verificar el certificado | Corregido |
| Baja | Se notaba si un usuario existía por el tiempo de respuesta | Corregido |
| Baja | Cabeceras del frontend incompletas | Corregido (CSP en modo reporte) |
| Media | Dependencias con avisos de seguridad | Parcial: `npm audit fix` y versiones mayores, ver sección 4 |
| Media | Sesión de 30 días guardada en `localStorage` si se marca "recordar" | Abierto, ver sección 5 |

## 3. Qué configurar tú

**Render (backend)**
- `NODE_ENV=production` y `JWT_SECRET` largo y aleatorio (32 caracteres o más).
- `FRONTEND_URL` con la dirección exacta del frontend, sin barra final.
- `JWT_EXPIRES_IN=7d` si quieres sesiones más cortas (hoy son de 30 días).
- Después de desplegar, prueba el ingreso. Si el límite bloquea a todos a la vez, el proxy está agrupando las IP: pon `TRUST_PROXY=2`, o `LIMITE_PETICIONES_DESACTIVADO=true` mientras lo revisas.
- Si la conexión a la base falla por el certificado: `DB_SSL_VERIFICAR=false` (y avísame).

**Cloudflare (frontend)**
- SSL/TLS en modo "Full (strict)" y "Always Use HTTPS" activados.
- WAF: activar las reglas administradas gratuitas y "Bot Fight Mode".
- Regla de límite para `/signin` si el dominio pasa por Cloudflare.
- La CSP del `_headers` está en modo reporte. Abre la aplicación, mira la consola del navegador durante unos días y, si no aparecen avisos de bloqueo, cambia `Content-Security-Policy-Report-Only` por `Content-Security-Policy`.

**Correo del dominio (anti-suplantación)**
La aplicación no envía correo, así que esto es del dominio de la empresa. En el DNS:
- SPF: `v=spf1 include:<tu-proveedor-de-correo> -all`
- DKIM: el proveedor te da la clave pública; se publica como TXT.
- DMARC: `_dmarc` con `v=DMARC1; p=quarantine; rua=mailto:<buzón-de-reportes>`; cuando los reportes salgan limpios, pasar a `p=reject`.

**GitHub**
- Activar Dependabot y "Secret scanning" en Settings → Code security.
- Proteger la rama principal (revisión obligatoria).

## 4. Dependencias (`npm audit`)

Los arreglos sin cambio de versión mayor (`cross-spawn`, `dompurify`, `qs`, `terser`) se aplican con `npm audit fix` desde la raíz; no toqué `package-lock.json`. Quedan avisos que solo se resuelven subiendo versión mayor:

| Paquete | Riesgo en producción | Qué exige |
|---|---|---|
| `@nestjs/platform-express`, `body-parser`, `multer` | Denegación de servicio con cuerpos manipulados (el límite de tamaño y de peticiones lo reduce) | Nest 10 → versión nueva |
| `@nestjs/config` (`lodash`) | Bajo: solo se lee la configuración propia | Nest 10 → versión nueva |
| `react-router-dom` 6 | Redirección abierta con rutas que llevan `\` | React Router 6 → 7 |
| `vite`, `esbuild`, `@nestjs/cli` y herramientas de compilación | Solo afectan al equipo de desarrollo; no están en lo que se publica | Vite 5 → nueva |

Se recomienda hacerlo como un trabajo aparte, con pruebas visuales de todo el sistema.

## 5. Riesgos que quedan

- **Token en el navegador.** La sesión vive en `sessionStorage` y, si se marca "recordar", también en `localStorage`. Mover el token a una cookie `HttpOnly` exige un cambio de CORS, de cookies entre dominios y del cliente HTTP; se deja como mejora futura. Mientras tanto, la CSP y el escapado de HTML reducen el riesgo de que un script lo lea.
- **Límites en memoria.** Se reinician al reiniciar el servidor y no se comparten entre varias instancias. Con una sola instancia en Render alcanza.
- **Bloqueo visible.** El mensaje de cuenta bloqueada solo aparece para usuarios que existen; es el costo de avisar al usuario legítimo.
- **Contraseñas.** Mínimo de 8 caracteres en el cambio de clave temporal; no hay lista de claves prohibidas ni segundo factor.
