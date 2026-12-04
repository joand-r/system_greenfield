/**
 * 015 · Gestión de usuarios comerciales
 *
 * Crea el módulo de permisos `usuarios_comerciales` (grupo Gestión): quien lo tenga puede ver a los usuarios con
 * rol Comercial, restablecerles la clave (se muestra una sola vez) y desbloquearlos. No da acceso por defecto a
 * ningún rol, salvo Administrador; se enciende por usuario o por rol desde la matriz de permisos.
 *
 * Idempotente.
 */

export async function up(client) {
  await client.query(`
    INSERT INTO modulo (clave, nombre, descripcion, ruta, grupo, orden) VALUES
      ('usuarios_comerciales', 'Usuarios comerciales',
       'Ver los usuarios con rol Comercial, restablecer su PIN o contraseña y desbloquearlos.',
       '/admin/usuarios-comerciales', 'Gestión', 18)
    ON CONFLICT (clave) DO UPDATE SET nombre = EXCLUDED.nombre, descripcion = EXCLUDED.descripcion, ruta = EXCLUDED.ruta,
                                      grupo = EXCLUDED.grupo, orden = EXCLUDED.orden;

    UPDATE rol_modulo rm SET acceso = TRUE
      FROM roles r, modulo m
     WHERE rm.rol_id = r.id AND rm.modulo_id = m.id
       AND r.nombre = 'Administrador' AND m.clave = 'usuarios_comerciales';
  `);
}

export async function down(client) {
  await client.query(`DELETE FROM modulo WHERE clave = 'usuarios_comerciales';`);
}
