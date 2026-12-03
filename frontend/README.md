# Frontend - Vite + React + Tailwind CSS

Interfaz moderna y de alto rendimiento desacoplada del backend, estilizada con la tipografía **Fruitela / Fruitella** y la iconografía oficial **VS Code Icons (`react-icons/vsc`)**.

## 🚀 Inicio Rápido

1. Instalar dependencias:
   ```bash
   cd frontend
   npm install
   ```

2. Configurar variables de entorno (opcional, por defecto usa el proxy a localhost:3000):
   ```env
   VITE_API_URL=/api
   ```

3. Iniciar servidor de desarrollo:
   ```bash
   npm run dev
   ```

4. Generar build para producción:
   ```bash
   npm run build
   ```

## 🎨 Tipografía e Iconos

- **Tipografía Fruitela**: Configurada mediante `@font-face` en `src/styles/index.css` y clases de Tailwind (`font-fruitela`), con fallback geométrico a Google Fonts Quicksand. Si posees los archivos `.woff2` o `.ttf` de Fruitela, colócalos en `public/fonts/Fruitela.woff2`.
- **VS Code Icons**: Todas las vistas utilizan la familia `react-icons/vsc`.
