/**
 * Crea (o corrige) el usuario superadmin con rol "Administrador".
 * Uso: npm run db:seed   (desde backend/)
 *
 * Variables en backend/.env:
 *   SUPERADMIN_PASSWORD  (obligatoria al crear el usuario)
 *   SUPERADMIN_EMAIL     (opcional)
 *   SUPERADMIN_NOMBRE    (opcional)
 */
import bcrypt from 'bcryptjs';
import { crearPool } from '../lib/entorno.mjs';

const pool = crearPool();

const SUPERADMIN_EMAIL = process.env.SUPERADMIN_EMAIL || 'joandanielrr0@gmail.com';
const SUPERADMIN_NOMBRE = process.env.SUPERADMIN_NOMBRE || 'Joan Daniel (Owner)';
const SUPERADMIN_PASSWORD = process.env.SUPERADMIN_PASSWORD;

async function seedSuperAdmin() {
  try {
    console.log('🔍 Verificando si el superadmin ya existe...');

    // El rol vive en la tabla "roles" (usuario.rol_id). El superadmin es "Administrador".
    const rolRes = await pool.query("SELECT id FROM roles WHERE nombre = 'Administrador' LIMIT 1");
    if (rolRes.rows.length === 0) {
      throw new Error('No existe el rol "Administrador". Ejecuta primero: npm run db:migrate');
    }
    const adminRolId = rolRes.rows[0].id;

    const existing = await pool.query(
      'SELECT id, email, rol_id FROM usuario WHERE LOWER(email) = LOWER($1)',
      [SUPERADMIN_EMAIL]
    );

    if (existing.rows.length > 0) {
      const user = existing.rows[0];
      if (String(user.rol_id) !== String(adminRolId)) {
        await pool.query('UPDATE usuario SET rol_id = $1 WHERE id = $2', [adminRolId, user.id]);
        console.log(`✅ Usuario ${SUPERADMIN_EMAIL} actualizado a rol "Administrador".`);
      } else {
        console.log(`ℹ️  El usuario ${SUPERADMIN_EMAIL} ya existe con rol "Administrador". No se realizaron cambios.`);
      }
    } else {
      if (!SUPERADMIN_PASSWORD) {
        throw new Error('Define SUPERADMIN_PASSWORD en backend/.env para crear el superadmin');
      }
      const hashedPassword = await bcrypt.hash(SUPERADMIN_PASSWORD, 10);

      const result = await pool.query(
        `INSERT INTO usuario (nombre, email, password, rol_id)
         VALUES ($1, $2, $3, $4)
         RETURNING id, nombre, email`,
        [SUPERADMIN_NOMBRE, SUPERADMIN_EMAIL, hashedPassword, adminRolId]
      );

      console.log('✅ Superadmin creado:', { ...result.rows[0], rol: 'Administrador' });
      console.log('🔑 Contraseña: la definida en SUPERADMIN_PASSWORD (puedes quitarla del .env).');
    }
  } catch (error) {
    console.error('❌ Error al crear superadmin:', error.message);
    process.exit(1);
  } finally {
    await pool.end();
    console.log('🔌 Conexión cerrada.');
  }
}

seedSuperAdmin();
