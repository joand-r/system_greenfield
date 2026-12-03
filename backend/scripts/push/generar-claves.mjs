// Genera las claves VAPID para los avisos push. Se corre UNA vez y se pegan en el .env del backend.
import { createRequire } from 'node:module';
const webpush = createRequire(import.meta.url)('web-push');
const k = webpush.generateVAPIDKeys();
console.log('\nPega estas líneas en backend/.env (y en las variables del servidor de producción):\n');
console.log(`VAPID_PUBLIC_KEY=${k.publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${k.privateKey}`);
console.log('VAPID_SUBJECT=mailto:tu-correo@empresa.com\n');
console.log('No cambies las claves después: los celulares ya suscritos dejarían de recibir avisos.\n');
