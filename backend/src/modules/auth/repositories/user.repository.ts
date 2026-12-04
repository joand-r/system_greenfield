import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';

export interface UserRecord {
  id: number;
  nombre: string;
  email: string | null;
  usuario?: string | null;
  password?: string;
  intentos_fallidos?: number;
  bloqueado_hasta?: Date | null;
  /** La clave actual es temporal (la generó un administrador): debe cambiarla al entrar */
  debe_cambiar_clave?: boolean;
  rol?: string;
  rol_id?: number;
  created_at: Date;
}

@Injectable()
export class UserRepository {
  constructor(private readonly db: DatabaseService) {}

  async findByEmail(email: string): Promise<UserRecord | null> {
    const query = `
      SELECT u.*, r.nombre AS rol 
      FROM usuario u 
      LEFT JOIN roles r ON u.rol_id = r.id 
      WHERE LOWER(u.email) = LOWER($1)
      LIMIT 1
    `;
    const result = await this.db.query<UserRecord>(query, [email.trim()]);
    return result.rows[0] || null;
  }

  /** Busca por correo o por usuario (sin distinguir mayúsculas) */
  async findByLogin(identificador: string): Promise<UserRecord | null> {
    const result = await this.db.query<UserRecord>(
      `SELECT u.*, r.nombre AS rol
         FROM usuario u LEFT JOIN roles r ON u.rol_id = r.id
        WHERE LOWER(u.email) = LOWER($1) OR LOWER(u.usuario) = LOWER($1)
        LIMIT 1`,
      [identificador.trim()],
    );
    return result.rows[0] || null;
  }

  /** Suma un intento fallido; al llegar a 5 bloquea el acceso 15 minutos. Devuelve hasta cuándo queda bloqueado (si lo está). */
  async registrarFallo(id: number): Promise<Date | null> {
    const r = await this.db.query<{ bloqueado_hasta: Date | null }>(
      `UPDATE usuario
          SET intentos_fallidos = CASE WHEN intentos_fallidos + 1 >= 5 THEN 0 ELSE intentos_fallidos + 1 END,
              bloqueado_hasta   = CASE WHEN intentos_fallidos + 1 >= 5 THEN NOW() + INTERVAL '15 minutes' ELSE bloqueado_hasta END
        WHERE id = $1
        RETURNING bloqueado_hasta`,
      [id],
    );
    const hasta = r.rows[0]?.bloqueado_hasta;
    return hasta && new Date(hasta).getTime() > Date.now() ? hasta : null;
  }

  async limpiarFallos(id: number): Promise<void> {
    await this.db.query('UPDATE usuario SET intentos_fallidos = 0, bloqueado_hasta = NULL WHERE id = $1 AND (intentos_fallidos <> 0 OR bloqueado_hasta IS NOT NULL)', [id]);
  }

  async findById(id: number): Promise<UserRecord | null> {
    const query = `
      SELECT u.id, u.nombre, u.email, u.usuario, r.nombre AS rol, u.created_at, u.debe_cambiar_clave 
      FROM usuario u 
      LEFT JOIN roles r ON u.rol_id = r.id 
      WHERE u.id = $1
    `;
    const result = await this.db.query<UserRecord>(query, [id]);
    return result.rows[0] || null;
  }

  /** Datos mínimos para validar el cambio de clave (incluye la clave cifrada actual) */
  async findForClave(id: number): Promise<{ password: string; email: string | null; debe_cambiar_clave: boolean } | null> {
    const r = await this.db.query('SELECT password, email, debe_cambiar_clave FROM usuario WHERE id = $1', [id]);
    return r.rows[0] || null;
  }

  /** Guarda la clave elegida por la persona y quita la marca de clave temporal */
  async guardarClavePropia(id: number, hash: string): Promise<void> {
    await this.db.query(
      'UPDATE usuario SET password = $2, debe_cambiar_clave = FALSE, intentos_fallidos = 0, bloqueado_hasta = NULL WHERE id = $1',
      [id, hash],
    );
  }

  async getRoleIdByName(roleName: string): Promise<number | null> {
    const query = 'SELECT id FROM roles WHERE nombre = $1 LIMIT 1';
    const result = await this.db.query<{ id: number }>(query, [roleName]);
    return result.rows[0]?.id || null;
  }

  async create(nombre: string, email: string, passwordHash: string, rolId: number | null): Promise<UserRecord> {
    const query = `
      INSERT INTO usuario (nombre, email, password, rol_id) 
      VALUES ($1, $2, $3, $4) 
      RETURNING id, nombre, email, created_at
    `;
    const result = await this.db.query<UserRecord>(query, [nombre.trim(), email.trim().toLowerCase(), passwordHash, rolId]);
    return result.rows[0];
  }
}
