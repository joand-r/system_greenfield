import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';
import { AuditoriaService } from '@/database/auditoria.service';
import { PlanEntity } from '../entities/plan.entity';
import { CreatePlanDto, QueryPlanDto } from '../dto/create-plan.dto';

@Injectable()
export class PlanRepository {
  constructor(
    private readonly db: DatabaseService,
    private readonly auditoria: AuditoriaService,
  ) {}

  async findAll(queryDto: QueryPlanDto): Promise<PlanEntity[]> {
    let query = `
      SELECT 
        pt.*,
        t.nombre as telefonia_nombre,
        COUNT(l.id)::int as total_lineas
      FROM plan_telefonia pt
      LEFT JOIN telefonia t ON pt.telefonia_id = t.id
      LEFT JOIN linea l ON l.plan_id = pt.id
      WHERE 1=1
    `;
    const params: unknown[] = [];
    let paramCount = 1;

    if (queryDto.telefonia_id) {
      query += ` AND pt.telefonia_id = $${paramCount}`;
      params.push(queryDto.telefonia_id);
      paramCount++;
    }

    if (queryDto.estado) {
      query += ` AND pt.estado = $${paramCount}`;
      params.push(queryDto.estado);
      paramCount++;
    }

    query += ` GROUP BY pt.id, t.nombre ORDER BY pt.nombre ASC`;

    const result = await this.db.query<PlanEntity>(query, params);
    return result.rows;
  }

  async findById(id: number): Promise<PlanEntity | null> {
    const query = `
      SELECT 
        pt.*,
        t.nombre as telefonia_nombre,
        COUNT(l.id)::int as total_lineas
      FROM plan_telefonia pt
      LEFT JOIN telefonia t ON pt.telefonia_id = t.id
      LEFT JOIN linea l ON l.plan_id = pt.id
      WHERE pt.id = $1
      GROUP BY pt.id, t.nombre
    `;
    const result = await this.db.query<PlanEntity>(query, [id]);
    return result.rows[0] || null;
  }

  async countLineasByPlanId(id: number): Promise<number> {
    const res = await this.db.query('SELECT COUNT(*) FROM linea WHERE plan_id = $1', [id]);
    return parseInt(res.rows[0]?.count || '0', 10);
  }

  async create(dto: CreatePlanDto, usuarioId?: number, ip?: string): Promise<PlanEntity> {
    const client = await this.db.getPool().connect();
    try {
      await client.query('BEGIN');
      const result = await client.query(
        `INSERT INTO plan_telefonia (telefonia_id, nombre, costo, estado, descripcion)
         VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [
          dto.telefonia_id,
          dto.nombre.trim(),
          dto.costo ? Number(dto.costo) : 0.0,
          dto.estado || 'DISPONIBLE',
          dto.descripcion || null,
        ],
      );
      const nuevo = result.rows[0];

      await this.auditoria.registrar(client, {
        tabla_afectada: 'plan_telefonia',
        registro_id: nuevo.id,
        accion: 'CREAR',
        datos_nuevos: nuevo,
        usuario_id: usuarioId || null,
        ip_usuario: ip || null,
      });

      await client.query('COMMIT');
      return nuevo;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async update(id: number, dto: CreatePlanDto, usuarioId?: number, ip?: string): Promise<PlanEntity | null> {
    const client = await this.db.getPool().connect();
    try {
      await client.query('BEGIN');
      const prevResult = await client.query('SELECT * FROM plan_telefonia WHERE id = $1', [id]);
      if (prevResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return null;
      }
      const prev = prevResult.rows[0];

      const result = await client.query(
        `UPDATE plan_telefonia 
         SET telefonia_id = COALESCE($1, telefonia_id),
             nombre = $2,
             costo = $3,
             estado = $4,
             descripcion = $5,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $6 RETURNING *`,
        [
          dto.telefonia_id || prev.telefonia_id,
          dto.nombre.trim(),
          dto.costo !== undefined ? Number(dto.costo) : prev.costo,
          dto.estado || prev.estado,
          dto.descripcion !== undefined ? dto.descripcion : prev.descripcion,
          id,
        ],
      );
      const updated = result.rows[0];

      await this.auditoria.registrar(client, {
        tabla_afectada: 'plan_telefonia',
        registro_id: id,
        accion: 'ACTUALIZAR',
        datos_anteriores: prev,
        datos_nuevos: updated,
        usuario_id: usuarioId || null,
        ip_usuario: ip || null,
      });

      await client.query('COMMIT');
      return updated;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async delete(id: number, usuarioId?: number, ip?: string): Promise<boolean> {
    const client = await this.db.getPool().connect();
    try {
      await client.query('BEGIN');
      const prevResult = await client.query('SELECT * FROM plan_telefonia WHERE id = $1', [id]);
      if (prevResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return false;
      }

      await client.query('DELETE FROM plan_telefonia WHERE id = $1', [id]);

      await this.auditoria.registrar(client, {
        tabla_afectada: 'plan_telefonia',
        registro_id: id,
        accion: 'ELIMINAR',
        datos_anteriores: prevResult.rows[0],
        usuario_id: usuarioId || null,
        ip_usuario: ip || null,
      });

      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}
