import { Injectable } from "@nestjs/common";
import { DatabaseService } from "@/database/database.service";
import { AuditoriaService } from "@/database/auditoria.service";

export interface NuevoDocumento {
  activo_id: number;
  nombre: string;
  archivo_nombre: string;
  tamano_bytes: number;
  archivo_public_id: string | null;
  contenido: Buffer | null;
  actividad_id?: number | null;
}

@Injectable()
export class InformacionVehicularRepository {
  constructor(
    private readonly db: DatabaseService,
    private readonly auditoria: AuditoriaService,
  ) {}

  async vehiculos(q?: string) {
    const t = (q || "").trim();
    const r = await this.db.query(
      `SELECT v.id, v.codigo, v.nombre, v.placa, v.modelo, v.tipo_vehiculo, v.imagen, v.comercial_actual,
              (SELECT COUNT(*)::int FROM documento_vehiculo d WHERE d.activo_id = v.id) AS docs_total,
              COALESCE((SELECT json_agg(json_build_object('id', d.id, 'nombre', d.nombre, 'archivo_nombre', d.archivo_nombre, 'tamano_bytes', d.tamano_bytes) ORDER BY d.created_at, d.id)
                          FROM documento_vehiculo d WHERE d.activo_id = v.id), '[]'::json) AS documentos
         FROM v_vehiculos_control v
        WHERE $1 = '' OR v.placa ILIKE $2 OR v.codigo ILIKE $2 OR v.modelo ILIKE $2 OR v.nombre ILIKE $2
        ORDER BY v.placa LIMIT 100`,
      [t, `%${t}%`],
    );
    return r.rows;
  }

  async vehiculo(id: number) {
    const r = await this.db.query(
      "SELECT id, codigo, nombre, placa, modelo, color, anho, tipo_vehiculo, imagen, comercial_actual FROM v_vehiculos_control WHERE id = $1",
      [id],
    );
    return r.rows[0] || null;
  }

  async documentos(activoId: number) {
    const r = await this.db.query(
      `SELECT d.id, d.activo_id, d.nombre, d.archivo_nombre, d.tamano_bytes, u.nombre AS subido_por, d.created_at
         FROM documento_vehiculo d LEFT JOIN usuario u ON u.id = d.subido_por
        WHERE d.activo_id = $1
        ORDER BY d.created_at DESC, d.id DESC`,
      [activoId],
    );
    return r.rows;
  }

  async esEntregaDe(actividadId: number, activoId: number) {
    const r = await this.db.query(
      `SELECT 1 FROM actividad_entrega e JOIN actividad_vehicular a ON a.id = e.actividad_id WHERE a.id = $1 AND a.activo_id = $2`,
      [actividadId, activoId],
    );
    return r.rows.length > 0;
  }

  async actas() {
    const r = await this.db.query(
      `SELECT d.id, d.activo_id, d.actividad_id, d.nombre, d.archivo_nombre, d.tamano_bytes, d.created_at, u.nombre AS subido_por,
              e.receptor_nombre AS colaborador, e.receptor_cargo AS cargo, e.veh_placa AS placa, e.fecha AS fecha_entrega,
              NOT EXISTS (SELECT 1 FROM actividad_baja b WHERE b.entrega_id = e.actividad_id) AS vigente
         FROM documento_vehiculo d
         JOIN actividad_entrega e ON e.actividad_id = d.actividad_id
         LEFT JOIN usuario u ON u.id = d.subido_por
        ORDER BY e.receptor_nombre, e.fecha DESC, d.id DESC`,
    );
    return r.rows;
  }

  async documento(id: number) {
    const r = await this.db.query(
      "SELECT id, nombre, archivo_nombre, archivo_public_id, contenido FROM documento_vehiculo WHERE id = $1",
      [id],
    );
    return r.rows[0] || null;
  }

  async crear(d: NuevoDocumento, usuarioId?: number, ip?: string) {
    const r = await this.db.query(
      `INSERT INTO documento_vehiculo (activo_id, nombre, archivo_nombre, tamano_bytes, archivo_public_id, contenido, subido_por, actividad_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [
        d.activo_id,
        d.nombre,
        d.archivo_nombre,
        d.tamano_bytes,
        d.archivo_public_id,
        d.contenido,
        usuarioId || null,
        d.actividad_id ?? null,
      ],
    );
    const id = r.rows[0].id as number;
    await this.auditoria.registrar(this.db, {
      usuario_id: usuarioId,
      accion: "SUBIR_DOCUMENTO",
      tabla_afectada: "documento_vehiculo",
      registro_id: id,
      datos_nuevos: {
        activo_id: d.activo_id,
        nombre: d.nombre,
        archivo_nombre: d.archivo_nombre,
        tamano_bytes: d.tamano_bytes,
      },
      ip,
    });
    return id;
  }

  async eliminar(id: number, usuarioId?: number, ip?: string) {
    const r = await this.db.query(
      "DELETE FROM documento_vehiculo WHERE id = $1 RETURNING id, activo_id, nombre, archivo_nombre, archivo_public_id",
      [id],
    );
    const fila = r.rows[0];
    if (fila) {
      await this.auditoria.registrar(this.db, {
        usuario_id: usuarioId,
        accion: "ELIMINAR_DOCUMENTO",
        tabla_afectada: "documento_vehiculo",
        registro_id: id,
        datos_anteriores: fila,
        ip,
      });
    }
    return fila || null;
  }
}
