# Frontend

React 18 + Vite 5 + TypeScript + Tailwind CSS 3.4. Iconos de `react-icons/vsc`. Modo oscuro por clase.

## Desarrollo

```bash
npm install                 # desde la raíz del repositorio
npm run dev:frontend        # http://localhost:5173
```

El servidor de desarrollo reenvía `/api` al backend (`http://localhost:3000` por defecto).

## Variables de entorno

| Variable | Para qué |
|---|---|
| `VITE_API_URL` | Dirección de la API. Por defecto `/api` |
| `VITE_DATOS_DEMO` | Con cualquier valor distinto de `false` se usan datos de demostración |
| `VITE_PROXY_TARGET` | Solo desarrollo: destino del proxy hacia el backend |

Solo van variables públicas: todo lo que empieza con `VITE_` queda dentro del código que baja al navegador.

## Producción

```bash
VITE_DATOS_DEMO=false npm run build:frontend
```

Genera `frontend/dist`, que se publica como archivos estáticos (`wrangler.jsonc` en la raíz). Las cabeceras de seguridad y el caché están en `public/_headers`.

La organización de carpetas está en [`docs/estructura.md`](../docs/estructura.md).
