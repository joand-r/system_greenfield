import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';

@Injectable()
export class OrganizacionRepository {
  constructor(private readonly db: DatabaseService) {}

  async findAll() {
    const result = await this.db.query(`
      SELECT d.id, d.nombre, d.estado,
             COALESCE((SELECT COUNT(*) FROM personal p JOIN cargo c ON c.id = p.cargo_id WHERE c.departamento_id = d.id AND p.tipo = 'GREENFIELD'), 0)::int AS total_personal,
             COALESCE((SELECT COUNT(*) FROM personal p JOIN cargo c ON c.id = p.cargo_id WHERE c.departamento_id = d.id AND p.tipo = 'EXTERNO'), 0)::int AS total_externos,
             COALESCE((
               SELECT json_agg(json_build_object(
                        'id', c.id, 'nombre', c.nombre, 'estado', c.estado, 'departamento_id', c.departamento_id,
                        'total_personal', (SELECT COUNT(*) FROM personal p WHERE p.cargo_id = c.id AND p.tipo = 'GREENFIELD'),
                        'total_externos', (SELECT COUNT(*) FROM personal p WHERE p.cargo_id = c.id AND p.tipo = 'EXTERNO')
                      ) ORDER BY c.nombre)
                 FROM cargo c WHERE c.departamento_id = d.id
             ), '[]'::json) AS cargos
        FROM departamento d
       ORDER BY d.nombre ASC`);
    return result.rows;
  }

  async crearDepartamento(nombre: string) {
    const r = await this.db.query('INSERT INTO departamento (nombre) VALUES ($1) RETURNING *', [nombre.trim()]);
    return r.rows[0];
  }

  async actualizarDepartamento(id: number, nombre: string, estado?: string) {
    const r = await this.db.query(
      'UPDATE departamento SET nombre = $1, estado = COALESCE($2, estado) WHERE id = $3 RETURNING *',
      [nombre.trim(), estado ?? null, id],
    );
    return r.rows[0] || null;
  }

  async eliminarDepartamento(id: number): Promise<boolean> {
    const r = await this.db.query('DELETE FROM departamento WHERE id = $1', [id]);
    return (r.rowCount ?? 0) > 0;
  }

  async contarCargosDeDepartamento(id: number): Promise<number> {
    const r = await this.db.query('SELECT COUNT(*)::int AS n FROM cargo WHERE departamento_id = $1', [id]);
    return r.rows[0].n;
  }

  async crearCargo(departamentoId: number, nombre: string) {
    const r = await this.db.query('INSERT INTO cargo (departamento_id, nombre) VALUES ($1, $2) RETURNING *', [
      departamentoId,
      nombre.trim(),
    ]);
    return r.rows[0];
  }

  async actualizarCargo(id: number, nombre: string, departamentoId?: number, estado?: string) {
    const r = await this.db.query(
      `UPDATE cargo SET nombre = $1,
                        departamento_id = COALESCE($2, departamento_id),
                        estado = COALESCE($3, estado)
        WHERE id = $4 RETURNING *`,
      [nombre.trim(), departamentoId ?? null, estado ?? null, id],
    );
    return r.rows[0] || null;
  }

  async eliminarCargo(id: number): Promise<boolean> {
    const r = await this.db.query('DELETE FROM cargo WHERE id = $1', [id]);
    return (r.rowCount ?? 0) > 0;
  }

  async contarPersonalDeCargo(id: number): Promise<number> {
    const r = await this.db.query('SELECT COUNT(*)::int AS n FROM personal WHERE cargo_id = $1', [id]);
    return r.rows[0].n;
  }
}
