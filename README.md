# Sistema Greenfield

Sistema interno para gestionar **activos, vehículos, telefonía, propiedades, recepción y caja chica**, con permisos por rol y por usuario.

| | |
|---|---|
| **Frontend** | React 18 · Vite 5 · TypeScript · Tailwind CSS 3.4 (modo claro y oscuro) |
| **Backend** | NestJS 10 · PostgreSQL con `pg` (sin ORM) · JWT |
| **Archivos** | Imágenes y PDF en Cloudinary |
| **Repositorio** | npm workspaces: `backend/` y `frontend/` |

## Cómo se conecta

```
 Navegador ──► Frontend (archivos estáticos) ──► Backend /api ──► PostgreSQL
                                                     │
                                                     └──► Cloudinary (imágenes y PDF)
```

El backend sigue siempre el mismo recorrido: `controller → service → repository → base de datos`.

## Módulos

| Módulo | Para qué sirve |
|---|---|
| Activos | Registro con código automático por lugar, movimientos, bajas, marcas, proveedores y lugares |
| Vehículos | Control vehicular, préstamos, mantenimientos, siniestros y solicitudes |
| Telefonía | Líneas, celulares, planes y operadoras |
| Organización | Personal, cargos y departamentos |
| Propiedades | Equipos, bitácoras, combustible, inventario, mantenimiento y solicitudes |
| Recepción | Documentos enviados y recibidos, contactos e inventario de oficina |
| Caja chica | Cajas con fondo fijo, gastos con recibo, reposiciones, rendición mensual y alertas |
| Trials | Mapa de centros, lotes y campañas |
| Administración | Usuarios, roles y matriz de permisos |

## Puesta en marcha (desarrollo)

Requisitos: Node 20 o superior y PostgreSQL 14 o superior.

```bash
npm install
cp backend/.env.example backend/.env      # completa las claves (ver el archivo)
npm run db:setup -w backend               # crea la base, migra y crea el superadmin
npm run dev:backend                       # http://localhost:3000
npm run dev:frontend                      # http://localhost:5173
```

El frontend usa datos de demostración mientras `VITE_DATOS_DEMO` no sea `false`.

## Comandos útiles

| Comando | Qué hace |
|---|---|
| `npm run verificar` | Lint, formato, tipos y pruebas (lo mismo que corre la integración continua) |
| `npm run format` | Da formato a todo el código |
| `npm test -w backend` | Pruebas del backend |
| `npm run build:backend` / `build:frontend` | Compila para producción |
| `npm run db:migrate -w backend` | Aplica las migraciones pendientes |
| `npm run db:rollback -w backend` | Revierte la última migración |

## Documentación

| Documento | Contenido |
|---|---|
| [`docs/estructura.md`](docs/estructura.md) | Dónde va cada cosa y cómo agregar un módulo |
| [`docs/base-de-datos.md`](docs/base-de-datos.md) | Esquemas, migraciones y reglas de la base |
| [`docs/base-de-datos-diccionario.md`](docs/base-de-datos-diccionario.md) | Tablas y columnas |
| [`docs/seguridad.md`](docs/seguridad.md) | Medidas de seguridad y variables de entorno sensibles |
| [`docs/cumplimiento-normas.md`](docs/cumplimiento-normas.md) | Normas y accesibilidad |
| [`docs/datos-personales.md`](docs/datos-personales.md) | Qué datos personales se guardan y cómo se protegen |
| [`docs/lista-publicacion.md`](docs/lista-publicacion.md) | Pasos antes de cada publicación |

## Seguridad

- Nunca subas `.env`, claves ni datos reales. Usa `backend/.env.example` como plantilla.
- Para reportar una vulnerabilidad, escribe en privado al equipo responsable; no abras un issue público.

## Licencia

Software propietario. Todos los derechos reservados por Greenfield. Ver [`LICENSE`](LICENSE).
