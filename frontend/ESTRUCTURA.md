# Estructura del frontend (Greenfield)

```
src/
├── App.tsx / main.tsx          Arranque de la app
├── routes/AppRoutes.tsx        Todas las rutas (públicas y /admin/*)
├── layouts/AdminLayout.tsx     Marco del sistema: menú flotante + encabezado + contenido
│
├── pages/                      UNA pantalla = UN archivo. Solo arman componentes.
│   ├── home/HomePage.tsx           Portada pública ( / )
│   ├── auth/LoginPage.tsx          Iniciar sesión ( /signin )
│   └── admin/                      Pantallas del sistema ( /admin/* )
│       ├── PanelPage.tsx               Panel General: elegir módulo + carrusel
│       ├── PanelModuloPage.tsx         Módulo: buscador, Gestionar, lugares/planes
│       └── Activos, Líneas, Celulares, Planes, Movimientos, Catálogos...
│
├── components/                 Piezas reutilizables, agrupadas por tema
│   ├── ui/                         Genéricos, sin lógica de negocio
│   │   ├── Stepper/                    Stepper / línea de tiempo (horizontal y vertical)
│   │   ├── SegmentedSwitch.tsx         Interruptor de opciones (p. ej. Línea de tiempo | Tabla)
│   │   └── Toast, ConfirmModal, InfoModal, Loading, Pagination...
│   ├── layout/                     Menú flotante (Sidebar) y Header
│   ├── marca/                      Logo + lema "Guiados por el conocimiento" (MarcaGreenfield)
│   ├── vehiculos/                  Control Vehicular: tipos, historial de actividades, detalle, registro (wizard), catálogos y PDF del reporte
│   ├── solicitudes/                Solicitudes de mantenimiento: formulario del comercial, acciones del operador, PDF
│   ├── historial/                  Historiales: HistorialTimeline (línea de tiempo + tabla), adaptadores
│   ├── panel/                      Panel General: Carrusel, TabsBar, TarjetasGrid, datos y segmentos
│   ├── home/                       Portada: VideoBackground, ComentarioModal
│   ├── auth/                       Login: ImageSlideshow, PasswordInput
│   ├── activos/ lineas/            Formularios y tablas de cada módulo
│   └── modals/                     Modales por módulo (activos, lineas, celulares, catalogos...)
│
├── config/                     TODA la configuración: env.ts (API_URL, MODO_DEMO), menu.ts (módulos del menú),
│                               accesos.ts (ruta → permiso), carpetasImagen.ts (carpetas de Cloudinary)
├── mocks/                      Datos de ejemplo para el modo demo (vehiculos.demo.ts)
├── hooks/                      Lógica reutilizable (useDebounce, usePagination, useEscapeKey,
│                               usePrefersReducedMotion, useLoginLockout...)
├── contexts/                   Estado global: Auth, Theme, Toast, Loading
├── services/                   Llamadas al backend (una por módulo)
├── utils/                      Funciones sueltas (fecha.ts, image.ts)
├── types/                      Tipos compartidos
└── assets/login/               Fotos del login (copia aquí tus imágenes reales)

public/
├── videos/campo.mp4            Video de la portada (+ campo-poster.jpg)
└── images/logo/                Logos (negro y blanco)
```

## Reglas simples
1. **Una página no tiene estilos repetidos**: si algo se usa en 2 lugares, va a `components/`.
2. **Cada carpeta de `components/` tiene un `index.ts`** para importar corto: `import { Carrusel } from '../../components/panel'`.
3. **Los datos se piden en `services/`**, nunca con `fetch` suelto dentro de un componente.
4. Los colores salen de Tailwind (`primary` = `#06402B`); no se escriben verdes a mano.

## Componentes que conviene conocer

### Stepper (línea de progreso / de tiempo)
```tsx
import { Stepper, StepperProgress } from '../components/ui/Stepper';

// Horizontal, como el ejemplo de progreso
<StepperProgress
  steps={[{ id: 1 }, { id: 2 }, { id: 3 }]}
  activeStep={1}
  label="Descargando 2/3..."
  action={<button>Reiniciar</button>}
/>

// Vertical (historiales)
<Stepper orientation="vertical" steps={[{ id: 1, title: 'Cambio de plan', meta: '16 nov', content: <p>...</p> }]} />
```
`tone="dark"` sirve para paneles siempre oscuros.

### HistorialTimeline (historiales con interruptor Línea de tiempo | Tabla)
```tsx
import { HistorialTimeline, eventoLineaToItem } from '../components/historial';

<HistorialTimeline items={eventos.map(eventoLineaToItem)} cargando={cargando} />
```
- Vista **Línea de tiempo**: el stepper vertical.
- Vista **Tabla**: fecha, evento, resumen, responsable y un botón **Detalles** a la derecha.
- Para un historial nuevo (vehículos, personal...) solo se agrega una función en `components/historial/adapters.tsx` que convierta sus datos a `HistorialItem`.
- Ya se usa en: detalle de un activo (`HistorialActivo`) e historial de líneas.

### Control Vehicular
- Rutas: `/admin/panel/vehiculos` (tarjetas por tipo de vehículo, con solicitudes pendientes), `/admin/panel/vehiculos/:id` (actividad, solicitudes y reporte PDF de una camioneta), `/admin/panel/vehiculos/registrar` (nuevo evento) y `/admin/panel/vehiculos/solicitudes` (bandeja del operador).
- El comercial (rol Comercial) entra solo a **Mi Vehículo** (`/admin/panel/mi-vehiculo`) y pide ahí sus mantenimientos.
- Trámite de una solicitud, todo en su misma pantalla: **Validar y agendar → Ingresó al taller → Devolución del taller** (+ validación con la factura).
- Datos: `services/vehiculos.service.ts` y `services/solicitudes.service.ts`. Con `VITE_DATOS_DEMO` distinto de `false` usan datos de ejemplo en memoria (`mocks/vehiculos.demo.ts`, `mocks/solicitudes.demo.ts`).
- Tipos de actividad: Préstamo, Traspaso, Revisión, Mantenimiento y Siniestro.

### Skeletons (carga con previsualización gris) — `components/ui/Skeleton/`
Regla: **toda pantalla o componente que carga datos muestra un skeleton, nunca un spinner ni el texto "Cargando..."**. El spinner global (`showLoading`) queda solo para acciones de guardar/eliminar.
```tsx
import { SkeletonTabla, SkeletonStats, SkeletonFormulario } from '../../components/ui/Skeleton';
import { useCarga } from '../../hooks';

const { cargando, conCarga } = useCarga();                 // empieza en true
useEffect(() => { conCarga(async () => setDatos(await servicio.getAll())); }, []);

{cargando ? <SkeletonTabla filas={8} columnas={5} /> : <MiTabla datos={datos} />}
```
- Base: `Skeleton` (bloque con destello; `tono="oscuro"` para fondos oscuros fijos).
- Plantillas: `SkeletonTabla`, `SkeletonStats`, `SkeletonTarjetas`, `SkeletonFormulario`, `SkeletonTimeline`, `SkeletonLista`, `SkeletonListado` (búsqueda+tabla), `SkeletonPagina`, `SkeletonAplicacion` (menú+página, al verificar sesión), `SkeletonModal`.
- `ConSkeleton` es un atajo: `<ConSkeleton cargando={c} skeleton={<SkeletonTabla />}>...</ConSkeleton>`.
- Si la tabla ya va dentro de una tarjeta con borde, usa `sinMarco`.
- La animación `animate-shimmer` está en `styles/index.css` y respeta "reducir movimiento".

### Tipografía y marca
- `font-titulo` = Twentieth Century Pro (Medium/Bold) para títulos y el lema; el texto va en Fruitela con Quicksand de respaldo. Ver `public/fonts/LEEME.txt` para poner los archivos oficiales.
- `MarcaGreenfield` (`components/marca`) = logo + barra + "GUIADOS POR / EL CONOCIMIENTO". No se escribe el nombre "Greenfield" como texto en la interfaz; solo logo y lema.

### Diseño unificado (una sola pieza por función)
Antes de crear algo nuevo, usa lo que ya existe:
| Función | Pieza única |
|---|---|
| Volver atrás ("vuelta", "atrás", "inicio") | `components/ui/BotonRegresar` — siempre dice **Regresar** |
| Encabezado de página (regresar + ícono + título + descripción + acciones) | `components/ui/EncabezadoPagina` |
| Buscador | `components/ui/CampoBusqueda` (`tamano="grande"` = píldora de portada) |
| Botones | clases `btn btn-md|sm|lg` + `btn-primary | btn-secondary | btn-soft | btn-danger` |
| Inputs / select / textarea | clase `campo` (`campo-sm` en barras de filtros) |
| Tarjetas / paneles | clase `tarjeta` |

Reglas:
- Toda página admin empieza con `<EncabezadoPagina regresarA="..."/>`; el botón principal de la página va en `acciones`.
- En asistentes (pasos) el botón de la izquierda es "Cancelar" en el paso 1 y "Regresar" en los demás.
- Los modales se cierran solo con la X (no llevan flecha de volver).
- Variantes pensadas aparte (no mezclar en pantallas normales): píldoras del login, buscador grande del Panel/Vehículos y botón "Entrar" del carrusel.
- Login: imágenes en `src/assets/login/` (cambian con desvanecimiento, `ImageSlideshow`). Home: videos en `public/videos/`, lista `VIDEOS` en `HomePage.tsx` (`VideoBackground` los rota).

## Archivos que ya no se usan (se pueden borrar)
- `public/fonts/jost-*.woff2` y `public/fonts/montserrat-*.woff2` (las fuentes del sistema son Twentieth Century Pro y Fruitela)
- `public/demo/` (8 fotos de ejemplo que ningún archivo usa)

## Permisos por módulo (matriz del Superadmin)
- `config/accesos.ts`: relación ruta → clave de módulo y a dónde mandar al usuario si no puede entrar.
- `contexts/AuthContext.tsx`: `tienePermiso(clave)` y `refrescarPermisos()`; el login/`/auth/me` trae `permisos`.
- `components/ui/ModuloRoute.tsx`: ruta de diseño que protege todo `/admin/*` según el módulo; `InicioAdmin` entra al primer módulo permitido.
- `Sidebar` y `PanelPage` solo muestran lo permitido.
- `components/superadmin/MatrizPermisos.tsx`: pestaña "Permisos por Módulo" (por rol y por usuario, crear/eliminar roles).

## Control Vehicular

- `components/vehiculos/` → `registro/` (pasos del formulario), `detalle/` (datos, cierre, validación), `catalogos/` (config + modal únicos), `demo.ts` (datos de prueba).
- Páginas: `ControlVehicularPage`, `RegistrarActividadVehicularPage`, `ActividadVehicularDetallePage`, `CatalogoVehiculoPage`.
- Modo demo: por defecto usa datos estáticos en memoria (mockup). Para usar el backend real pon `VITE_DATOS_DEMO=false` en `frontend/.env`.
