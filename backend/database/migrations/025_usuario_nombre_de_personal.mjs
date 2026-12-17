/**
 * 025 · El nombre del usuario sale de Personal
 *
 * Todo usuario se une a una persona de Personal y su nombre es el de esa persona:
 *  · al vincular (o cambiar) la persona, el nombre del usuario se copia de su ficha;
 *  · si se corrige el nombre en Personal, se corrige también en sus usuarios;
 *  · los usuarios que ya estaban vinculados se ponen al día ahora.
 * Los usuarios sin persona vinculada conservan su nombre hasta que se les vincule una.
 */
export async function up(client) {
  await client.query(`
    CREATE OR REPLACE FUNCTION trg_usuario_nombre_de_personal() RETURNS trigger AS $$
    BEGIN
      IF NEW.personal_id IS NOT NULL THEN
        NEW.nombre := COALESCE((SELECT p.nombre FROM personal p WHERE p.id = NEW.personal_id), NEW.nombre);
      END IF;
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;

    DROP TRIGGER IF EXISTS trg_usuario_nombre_de_personal ON usuario;
    CREATE TRIGGER trg_usuario_nombre_de_personal
      BEFORE INSERT OR UPDATE OF personal_id, nombre ON usuario
      FOR EACH ROW EXECUTE FUNCTION trg_usuario_nombre_de_personal();

    CREATE OR REPLACE FUNCTION trg_personal_nombre_a_usuario() RETURNS trigger AS $$
    BEGIN
      UPDATE usuario SET nombre = NEW.nombre WHERE personal_id = NEW.id AND nombre IS DISTINCT FROM NEW.nombre;
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;

    DROP TRIGGER IF EXISTS trg_personal_nombre_a_usuario ON personal;
    CREATE TRIGGER trg_personal_nombre_a_usuario
      AFTER UPDATE OF nombre ON personal
      FOR EACH ROW EXECUTE FUNCTION trg_personal_nombre_a_usuario();

    UPDATE usuario u SET nombre = p.nombre
      FROM personal p
     WHERE p.id = u.personal_id AND u.nombre IS DISTINCT FROM p.nombre;
  `);
}

export async function down(client) {
  await client.query(`
    DROP TRIGGER IF EXISTS trg_usuario_nombre_de_personal ON usuario;
    DROP TRIGGER IF EXISTS trg_personal_nombre_a_usuario ON personal;
    DROP FUNCTION IF EXISTS trg_usuario_nombre_de_personal();
    DROP FUNCTION IF EXISTS trg_personal_nombre_a_usuario();
  `);
}
