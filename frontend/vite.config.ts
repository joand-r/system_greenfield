import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

// Escribe en dist/sw.js la lista de archivos que la app guarda para abrir sin internet
const precacheSw = () => ({
  name: 'precache-sw',
  apply: 'build' as const,
  closeBundle() {
    const dist = path.resolve(__dirname, 'dist');
    const swPath = path.join(dist, 'sw.js');
    if (!fs.existsSync(swPath)) return;
    const archivos: string[] = [];
    const recorrer = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const ruta = path.join(dir, e.name);
        if (e.isDirectory()) recorrer(ruta);
        else if (/\.(js|css)$/.test(e.name)) archivos.push('/' + path.relative(dist, ruta).split(path.sep).join('/'));
      }
    };
    recorrer(path.join(dist, 'assets'));
    archivos.sort();
    const lista = ['/', '/manifest.webmanifest', '/icons/icon-192.png', ...archivos];
    const version = crypto.createHash('sha1').update(archivos.join('|')).digest('hex').slice(0, 10);
    const texto = fs
      .readFileSync(swPath, 'utf8')
      .replace('/*__PRECACHE__*/ []', JSON.stringify(lista))
      .replace('__BUILD__', version);
    fs.writeFileSync(swPath, texto);
  },
});

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, __dirname, '');
  const proxyTarget = env.VITE_PROXY_TARGET || 'http://localhost:3000';

  return {
    plugins: [react(), precacheSw()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      port: 5173,
      // permite abrir el sistema desde el celular por un túnel https (cloudflared / ngrok) para probar los avisos push
      allowedHosts: true,
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
        },
      },
    },
  };
});
