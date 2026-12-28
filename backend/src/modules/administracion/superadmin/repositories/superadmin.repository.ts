import { Injectable } from '@nestjs/common';
import { nombreBaseDatos } from '@/config';
import { DatabaseService } from '@/database/database.service';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class SuperadminRepository {
  constructor(private readonly db: DatabaseService) {}

  async getBitacora(paramsFilter: {
    tabla?: string;
    accion?: string;
    usuario_id?: number;
    limit?: number;
    offset?: number;
  }) {
    let query = `
      SELECT 
        ba.id,
        ba.accion,
        ba.tabla_afectada,
        ba.registro_id,
        ba.datos_anteriores,
        ba.datos_nuevos,
        ba.ip_usuario,
        ba.fecha AT TIME ZONE current_setting('TIMEZONE') AS fecha,
        u.nombre  AS usuario_nombre,
        u.email   AS usuario_email,
        r.nombre  AS usuario_rol
      FROM bitacora_auditoria ba
      LEFT JOIN usuario u ON ba.usuario_id = u.id
      LEFT JOIN roles r ON u.rol_id = r.id
      WHERE 1=1
    `;
    const params: unknown[] = [];
    let idx = 1;

    if (paramsFilter.tabla) {
      query += ` AND ba.tabla_afectada = $${idx++}`;
      params.push(paramsFilter.tabla);
    }
    if (paramsFilter.accion) {
      query += ` AND ba.accion = $${idx++}`;
      params.push(paramsFilter.accion);
    }
    if (paramsFilter.usuario_id) {
      query += ` AND ba.usuario_id = $${idx++}`;
      params.push(paramsFilter.usuario_id);
    }

    query += ` ORDER BY ba.fecha DESC LIMIT $${idx++} OFFSET $${idx++}`;
    params.push(paramsFilter.limit || 200, paramsFilter.offset || 0);

    const result = await this.db.query(query, params);

    let countQuery = `SELECT COUNT(*) FROM bitacora_auditoria WHERE 1=1`;
    const countParams: unknown[] = [];
    let cidx = 1;
    if (paramsFilter.tabla) {
      countQuery += ` AND tabla_afectada = $${cidx++}`;
      countParams.push(paramsFilter.tabla);
    }
    if (paramsFilter.accion) {
      countQuery += ` AND accion = $${cidx++}`;
      countParams.push(paramsFilter.accion);
    }
    if (paramsFilter.usuario_id) {
      countQuery += ` AND usuario_id = $${cidx++}`;
      countParams.push(paramsFilter.usuario_id);
    }
    const countResult = await this.db.query(countQuery, countParams);

    return {
      total: Number(countResult.rows[0].count),
      registros: result.rows,
    };
  }

  async getBitacoraTablas(): Promise<string[]> {
    const result = await this.db.query(
      `SELECT DISTINCT tabla_afectada FROM bitacora_auditoria ORDER BY tabla_afectada`,
    );
    return result.rows.map((r) => r.tabla_afectada);
  }

  async getBitacoraStats() {
    const [total, porAccion, porTabla, recientes] = await Promise.all([
      this.db.query(`SELECT COUNT(*) FROM bitacora_auditoria`),
      this.db.query(`SELECT accion, COUNT(*) as total FROM bitacora_auditoria GROUP BY accion ORDER BY total DESC`),
      this.db.query(
        `SELECT tabla_afectada, COUNT(*) as total FROM bitacora_auditoria GROUP BY tabla_afectada ORDER BY total DESC`,
      ),
      this.db.query(`SELECT COUNT(*) FROM bitacora_auditoria WHERE fecha >= NOW() - INTERVAL '24 hours'`),
    ]);

    return {
      total: Number(total.rows[0].count),
      ultimas_24h: Number(recientes.rows[0].count),
      por_accion: porAccion.rows,
      por_tabla: porTabla.rows,
    };
  }

  async getUsuarios() {
    const result = await this.db.query(
      `SELECT u.id, u.nombre, u.email, u.usuario, r.nombre AS rol, u.rol_id, u.created_at, (u.bloqueado_hasta IS NOT NULL AND u.bloqueado_hasta > NOW()) AS bloqueado,
              u.personal_id, pe.nombre AS personal_nombre,
              ve.id AS activo_id, ve.placa AS vehiculo_placa
       FROM usuario u
       LEFT JOIN LATERAL (SELECT v.id, v.placa FROM v_vehiculos_control v WHERE v.comercial_actual_id = u.id ORDER BY v.placa LIMIT 1) ve ON true
       LEFT JOIN roles r ON u.rol_id = r.id 
       LEFT JOIN v_personal pe ON pe.id = u.personal_id
       ORDER BY u.created_at DESC`,
    );
    return result.rows;
  }

  async getPersonal() {
    const r = await this.db.query(
      `SELECT p.id, p.nombre, p.cargo, p.departamento, p.ci, u.id AS usuario_id
         FROM v_personal p LEFT JOIN usuario u ON u.personal_id = p.id
        WHERE (p.estado = 'ACTIVO' OR u.id IS NOT NULL) AND p.tipo <> 'FAMILIA'
        ORDER BY p.nombre`,
    );
    return r.rows;
  }

  async personalPorId(personalId: number): Promise<{ id: number; nombre: string } | null> {
    const r = await this.db.query('SELECT id::int AS id, nombre FROM personal WHERE id = $1', [personalId]);
    return r.rows[0] || null;
  }

  async usuarioDePersonal(personalId: number) {
    const r = await this.db.query('SELECT id, email, usuario FROM usuario WHERE personal_id = $1', [personalId]);
    return r.rows[0] || null;
  }

  async getRoles() {
    const result = await this.db.query('SELECT id, nombre FROM roles ORDER BY nombre');
    return result.rows;
  }

  async checkEmailExists(email: string, excludeId?: number): Promise<boolean> {
    let query = 'SELECT id FROM usuario WHERE email = $1';
    const params: unknown[] = [email];
    if (excludeId) {
      query += ' AND id <> $2';
      params.push(excludeId);
    }
    const res = await this.db.query(query, params);
    return res.rows.length > 0;
  }

  async checkUsuarioExists(usuario: string, excludeId?: number): Promise<boolean> {
    const res = await this.db.query(
      'SELECT id FROM usuario WHERE LOWER(usuario) = LOWER($1) AND ($2::bigint IS NULL OR id <> $2)',
      [usuario, excludeId ?? null],
    );
    return res.rows.length > 0;
  }

  async crearUsuario(data: {
    nombre: string;
    email: string | null;
    usuario: string | null;
    password: string;
    rol_id: number;
    personal_id?: number | null;
  }) {
    const hashedPassword = await bcrypt.hash(data.password.trim(), 10);
    const result = await this.db.query(
      `INSERT INTO usuario (nombre, email, usuario, password, rol_id, personal_id) 
       VALUES ($1, $2, $3, $4, $5, $6) 
       RETURNING id, nombre, email, usuario, rol_id, personal_id, created_at`,
      [data.nombre, data.email, data.usuario, hashedPassword, Number(data.rol_id), data.personal_id ?? null],
    );
    return result.rows[0];
  }

  async actualizarUsuario(
    id: number,
    data: {
      nombre: string;
      email: string | null;
      usuario: string | null;
      password?: string;
      rol_id: number;
      personal_id?: number | null;
    },
  ) {
    let queryStr: string;
    let params: unknown[];

    if (data.password && data.password.trim() !== '') {
      const hashedPassword = await bcrypt.hash(data.password.trim(), 10);
      queryStr = `
        UPDATE usuario 
        SET nombre = $1, email = $2, usuario = $3, password = $4, rol_id = $5, personal_id = $6, intentos_fallidos = 0, bloqueado_hasta = NULL, sesion_valida_desde = NOW()
        WHERE id = $7 
        RETURNING id, nombre, email, usuario, rol_id, personal_id, created_at
      `;
      params = [
        data.nombre,
        data.email,
        data.usuario,
        hashedPassword,
        Number(data.rol_id),
        data.personal_id ?? null,
        id,
      ];
    } else {
      queryStr = `
        UPDATE usuario 
        SET nombre = $1, email = $2, usuario = $3, rol_id = $4, personal_id = $5 
        WHERE id = $6 
        RETURNING id, nombre, email, usuario, rol_id, personal_id, created_at
      `;
      params = [data.nombre, data.email, data.usuario, Number(data.rol_id), data.personal_id ?? null, id];
    }

    const result = await this.db.query(queryStr, params);
    return result.rows[0] || null;
  }

  async eliminarUsuario(id: number): Promise<boolean> {
    const result = await this.db.query('DELETE FROM usuario WHERE id = $1 RETURNING id', [id]);
    return result.rows.length > 0;
  }

  async getBackupsInfo() {
    const [tables, dbSize] = await Promise.all([
      this.db.query(`
        SELECT table_name,
               pg_size_pretty(pg_total_relation_size(quote_ident(table_schema) || '.' || quote_ident(table_name))) AS size,
               (SELECT COUNT(*) FROM information_schema.columns c WHERE c.table_schema = t.table_schema AND c.table_name = t.table_name) AS columnas
        FROM information_schema.tables t
        WHERE table_schema IN ('public', 'propiedades')
        ORDER BY pg_total_relation_size(quote_ident(table_schema) || '.' || quote_ident(table_name)) DESC
      `),
      this.db.query(`SELECT pg_size_pretty(pg_database_size(current_database())) AS db_size`),
    ]);

    return {
      config: {
        schedule: 'Semanal (Domingo) a las 3:00 AM UTC',
        destino: 'AWS S3 (bucket configurado en GitHub Secrets)',
        formato: 'pg_dump → gzip → cifrado SSE-S3',
        retencion: 'Gestionada por política S3',
      },
      base_de_datos: {
        nombre: nombreBaseDatos(),
        tamaño_total: dbSize.rows[0]?.db_size || 'N/A',
        tablas: tables.rows,
      },
    };
  }
}
