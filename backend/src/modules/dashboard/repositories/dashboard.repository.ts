import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';

export interface FilaMantenimiento {
  id: number;
  activo_id: number;
  placa: string | null;
  vehiculo: string;
  taller: string;
  inicio: string; // YYYY-MM-DD
  fin: string | null;
  monto: number | null;
  validacion: string;
}

@Injectable()
export class DashboardRepository {
  constructor(private readonly db: DatabaseService) {}

  /** Mantenimientos no anulados cuyo ingreso cae entre dos fechas (con vehículo y taller) */
  async mantenimientos(desde: string, hasta: string, activoId?: number): Promise<FilaMantenimiento[]> {
    const r = await this.db.query(
      `SELECT a.id::int, a.activo_id::int, v.placa, v.nombre AS vehiculo, t.nombre AS taller,
              to_char(m.fecha_inicio, 'YYYY-MM-DD') AS inicio,
              to_char(m.fecha_fin, 'YYYY-MM-DD')    AS fin,
              m.factura_monto::float8               AS monto,
              m.validacion::text                    AS validacion
         FROM actividad_vehicular a
         JOIN actividad_mantenimiento m ON m.actividad_id = a.id
         JOIN taller t ON t.id = m.taller_id
         JOIN v_vehiculos_control v ON v.id = a.activo_id
        WHERE a.tipo = 'MANTENIMIENTO' AND a.estado <> 'ANULADA'
          AND m.fecha_inicio BETWEEN $1::date AND $2::date
          AND ($3::bigint IS NULL OR a.activo_id = $3)
        ORDER BY m.fecha_inicio`,
      [desde, hasta, activoId ?? null],
    );
    return r.rows;
  }

  /** Alertas vigentes (por km y por servicio repetido) con los datos del vehículo */
  async alertas(activoId?: number) {
    const r = await this.db.query(
      `SELECT al.activo_id::int, v.placa, v.nombre AS vehiculo, al.tipo, al.servicio,
              al.cada_km, al.km_recorridos, al.comercial
         FROM v_alertas_vehiculo al
         JOIN v_vehiculos_control v ON v.id = al.activo_id
        WHERE ($1::bigint IS NULL OR al.activo_id = $1)
        ORDER BY al.tipo, v.placa`,
      [activoId ?? null],
    );
    return r.rows;
  }

  /** Cuántos vehículos hay en cada situación */
  async flota(activoId?: number) {
    const r = await this.db.query(
      `SELECT situacion, COUNT(*)::int AS n FROM v_vehiculos_control
        WHERE ($1::bigint IS NULL OR id = $1) GROUP BY situacion`,
      [activoId ?? null],
    );
    return r.rows as { situacion: string; n: number }[];
  }

  /** Vehículos para el filtro */
  async vehiculos() {
    const r = await this.db.query('SELECT id::int, placa, nombre FROM v_vehiculos_control ORDER BY placa');
    return r.rows;
  }
}
