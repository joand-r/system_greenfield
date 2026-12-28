import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';
import { Fila } from '@/database/fila';

@Injectable()
export class ReportesRepository {
  constructor(private readonly db: DatabaseService) {}

  async entradasDelPeriodo(desde: string | null, hasta: string | null, tope: number | null): Promise<Fila[]> {
    const r = await this.db.query(
      `SELECT e.id::int AS id, e.numero, to_char(e.fecha, 'YYYY-MM-DD') AS fecha, c.nombre AS contacto, e.referencia, e.anulada, it.id::int AS "itemId", it.codigo, it.nombre AS item, it.categoria, it.unidad, ei.cantidad::float AS cantidad
           FROM rec_entrada e JOIN rec_entrada_item ei ON ei.entrada_id = e.id JOIN rec_item it ON it.id = ei.item_id LEFT JOIN rec_contacto c ON c.id = e.contacto_id
          WHERE e.fecha BETWEEN $1 AND $2 ORDER BY e.fecha DESC, e.id DESC, it.nombre LIMIT ${tope}`,
      [desde, hasta],
    );
    return r.rows;
  }

  async salidasDelPeriodo(desde: string | null, hasta: string | null, tope: number | null): Promise<Fila[]> {
    const r = await this.db.query(
      `SELECT s.id::int AS id, s.numero, to_char(s.fecha, 'YYYY-MM-DD') AS fecha, p.nombre AS "entregadoA", s.motivo, s.anulada, it.id::int AS "itemId", it.codigo, it.nombre AS item, it.categoria, it.unidad, si.cantidad::float AS cantidad
           FROM rec_salida s JOIN rec_salida_item si ON si.salida_id = s.id JOIN rec_item it ON it.id = si.item_id JOIN personal p ON p.id = s.personal_id
          WHERE s.fecha BETWEEN $1 AND $2 ORDER BY s.fecha DESC, s.id DESC, it.nombre LIMIT ${tope}`,
      [desde, hasta],
    );
    return r.rows;
  }

  async itemsConStock(): Promise<Fila[]> {
    const r = await this.db.query(
      `SELECT i.id::int AS id, i.codigo, i.nombre, i.categoria, i.unidad, i.stock_minimo::float AS "stockMinimo", i.activo, COALESCE(s.stock, 0)::float AS stock FROM rec_item i LEFT JOIN rec_stock s ON s.item_id = i.id ORDER BY lower(i.nombre)`,
    );
    return r.rows;
  }

  async personalCompleto(conFamilia: boolean): Promise<Fila[]> {
    const r = await this.db.query(
      `SELECT p.id::int AS id, p.nombre, d.nombre AS departamento, c.nombre AS cargo, p.estado, p.ci, p.tipo, to_char(p.fecha_nacimiento, 'YYYY-MM-DD') AS "fechaNacimiento",
                p.celular_personal AS "celularPersonal", p.celular_corporativo AS "celularCorporativo", p.emergencia_nombre AS "emergenciaNombre", p.emergencia_telefono AS "emergenciaTelefono",
                to_char(p.carnet_vence, 'YYYY-MM-DD') AS "carnetVence", to_char(p.licencia_vence, 'YYYY-MM-DD') AS "licenciaVence", (p.carnet_pdf_id IS NOT NULL) AS "tieneCarnet", (p.licencia_pdf_id IS NOT NULL) AS "tieneLicencia"
           FROM personal p LEFT JOIN cargo c ON c.id = p.cargo_id LEFT JOIN departamento d ON d.id = c.departamento_id
          ${conFamilia ? '' : "WHERE p.tipo <> 'FAMILIA'"} ORDER BY lower(p.nombre)`,
    );
    return r.rows;
  }

  async contactosCompletos(): Promise<Fila[]> {
    const r = await this.db.query(
      `SELECT id::int AS id, nombre, empresa, cargo, categoria, telefono, telefono2, email, direccion, activo FROM rec_contacto ORDER BY lower(nombre)`,
    );
    return r.rows;
  }

  async itemsBajoMinimo(limite: number | null): Promise<Fila[]> {
    const r = await this.db.query(
      `SELECT i.id::int AS id, i.codigo, i.nombre, i.unidad, i.stock_minimo::float AS "stockMinimo", s.stock::float AS stock
             FROM rec_item i JOIN rec_stock s ON s.item_id = i.id WHERE i.activo AND s.stock <= i.stock_minimo ORDER BY (s.stock - i.stock_minimo), lower(i.nombre) LIMIT ${limite}`,
    );
    return r.rows;
  }

  async movimientosDeHoy(hoy: string | null): Promise<Fila> {
    const r = await this.db.query(
      `SELECT (SELECT COUNT(*)::int FROM rec_entrada WHERE fecha = $1 AND NOT anulada) AS entradas, (SELECT COUNT(*)::int FROM rec_salida WHERE fecha = $1 AND NOT anulada) AS salidas`,
      [hoy],
    );
    return r.rows[0];
  }

  async salidasPorDia(desde: string | null, hasta: string | null): Promise<Fila[]> {
    const r = await this.db.query(
      `SELECT to_char(s.fecha, 'YYYY-MM-DD') AS fecha, SUM(si.cantidad)::float AS cantidad FROM rec_salida s JOIN rec_salida_item si ON si.salida_id = s.id
            WHERE NOT s.anulada AND s.fecha BETWEEN $1 AND $2 GROUP BY s.fecha`,
      [desde, hasta],
    );
    return r.rows;
  }

  async totalItemsActivos(): Promise<Fila> {
    const r = await this.db.query(
      `SELECT COUNT(*)::int AS items, COUNT(*) FILTER (WHERE i.activo AND s.stock <= i.stock_minimo)::int AS bajo FROM rec_item i JOIN rec_stock s ON s.item_id = i.id WHERE i.activo`,
    );
    return r.rows[0];
  }

  async personalActivoParaInicio(conFamilia: boolean): Promise<Fila[]> {
    const r = await this.db.query(
      `SELECT p.id::int AS id, p.nombre, c.nombre AS cargo, to_char(p.fecha_nacimiento, 'YYYY-MM-DD') AS nac, to_char(p.carnet_vence, 'YYYY-MM-DD') AS carnet, to_char(p.licencia_vence, 'YYYY-MM-DD') AS lic, p.celular_personal, p.emergencia_nombre
           FROM personal p LEFT JOIN cargo c ON c.id = p.cargo_id WHERE p.estado = 'ACTIVO' ${conFamilia ? '' : "AND p.tipo <> 'FAMILIA'"}`,
    );
    return r.rows;
  }

  async contactosPorCategoria(): Promise<Fila[]> {
    const r = await this.db.query(
      `SELECT categoria, COUNT(*)::int AS n FROM rec_contacto WHERE activo GROUP BY categoria`,
    );
    return r.rows;
  }
}
