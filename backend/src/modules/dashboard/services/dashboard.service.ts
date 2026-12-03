import { Injectable, BadRequestException } from '@nestjs/common';
import { DashboardRepository, FilaMantenimiento } from '../repositories/dashboard.repository';
import { DashboardQueryDto } from '../dto/dashboard-query.dto';

const ZONA = { timeZone: 'America/La_Paz' };
const DIA = 86400000;
const aFecha = (d: Date) => d.toISOString().slice(0, 10);
const aMs = (f: string) => Date.parse(`${f}T00:00:00Z`);
const redondear = (n: number) => Math.round(n * 100) / 100;

@Injectable()
export class DashboardService {
  constructor(private readonly repo: DashboardRepository) {}

  private hoy(): string {
    return new Date().toLocaleDateString('en-CA', ZONA);
  }

  /** Meses (YYYY-MM) entre dos fechas, ambos incluidos */
  private meses(desde: string, hasta: string): string[] {
    const out: string[] = [];
    let [y, m] = desde.slice(0, 7).split('-').map(Number);
    const [yf, mf] = hasta.slice(0, 7).split('-').map(Number);
    while (y < yf || (y === yf && m <= mf)) {
      out.push(`${y}-${String(m).padStart(2, '0')}`);
      if (++m > 12) { m = 1; y++; }
    }
    return out;
  }

  async vehiculos(q: DashboardQueryDto) {
    const hasta = q.hasta ?? this.hoy();
    const d = new Date(aMs(hasta));
    d.setUTCMonth(d.getUTCMonth() - 5, 1);
    const desde = q.desde ?? aFecha(d);
    if (aMs(desde) > aMs(hasta)) throw new BadRequestException('La fecha "desde" no puede ser posterior a "hasta"');
    const dias = Math.round((aMs(hasta) - aMs(desde)) / DIA) + 1;
    if (dias > 1100) throw new BadRequestException('El período no puede superar 3 años');

    // Período anterior de la misma duración, para comparar
    const ant = { desde: aFecha(new Date(aMs(desde) - dias * DIA)), hasta: aFecha(new Date(aMs(desde) - DIA)) };
    const [todas, alertas, flota, vehiculos] = await Promise.all([
      this.repo.mantenimientos(ant.desde, hasta, q.activo_id),
      this.repo.alertas(q.activo_id),
      this.repo.flota(q.activo_id),
      this.repo.vehiculos(),
    ]);
    const actual = todas.filter((f) => f.inicio >= desde);
    const previo = todas.filter((f) => f.inicio < desde);

    const gasto = (l: FilaMantenimiento[]) => redondear(l.reduce((s, f) => s + (f.monto ?? 0), 0));
    const hoy = this.hoy();
    // Días que estuvo (o lleva) en el taller; un ingreso sin cerrar cuenta hasta hoy
    const diasTaller = (f: FilaMantenimiento) => Math.max(1, Math.round(((f.fin ? aMs(f.fin) : aMs(hoy)) - aMs(f.inicio)) / DIA) + 1);

    const gastoTotal = gasto(actual);
    const gastoPrevio = gasto(previo);

    // Por mes
    const por_mes = this.meses(desde, hasta).map((mes) => {
      const l = actual.filter((f) => f.inicio.startsWith(mes));
      return { mes, gasto: gasto(l), ingresos: l.length };
    });

    // Por vehículo
    const mapaV = new Map<number, FilaMantenimiento[]>();
    actual.forEach((f) => mapaV.set(f.activo_id, [...(mapaV.get(f.activo_id) ?? []), f]));
    const por_vehiculo = [...mapaV.entries()]
      .map(([activo_id, l]) => {
        const fechas = l.map((f) => aMs(f.inicio)).sort((a, b) => a - b);
        const entre = fechas.length > 1 ? Math.round((fechas[fechas.length - 1] - fechas[0]) / DIA / (fechas.length - 1)) : null;
        return {
          activo_id, placa: l[0].placa, vehiculo: l[0].vehiculo, gasto: gasto(l), ingresos: l.length,
          dias_taller: l.reduce((s, f) => s + diasTaller(f), 0), dias_entre_ingresos: entre,
        };
      })
      .sort((a, b) => b.gasto - a.gasto || b.ingresos - a.ingresos);

    // Por taller
    const mapaT = new Map<string, FilaMantenimiento[]>();
    actual.forEach((f) => mapaT.set(f.taller, [...(mapaT.get(f.taller) ?? []), f]));
    const por_taller = [...mapaT.entries()].map(([taller, l]) => ({ taller, gasto: gasto(l), ingresos: l.length })).sort((a, b) => b.gasto - a.gasto);

    const cerrados = actual.filter((f) => f.fin);
    const sin_factura = cerrados.filter((f) => f.monto == null).length;
    const por_validar = actual.filter((f) => f.fin && f.validacion === 'PENDIENTE').length;
    const en_taller_ahora = actual.filter((f) => !f.fin).length;

    const kpis = {
      gasto_total: gastoTotal,
      gasto_anterior: gastoPrevio,
      variacion_gasto: gastoPrevio > 0 ? redondear(((gastoTotal - gastoPrevio) / gastoPrevio) * 100) : null,
      ingresos: actual.length,
      ingresos_anterior: previo.length,
      gasto_promedio: actual.length ? redondear(gastoTotal / actual.length) : 0,
      dias_promedio_taller: actual.length ? redondear(actual.reduce((s, f) => s + diasTaller(f), 0) / actual.length) : 0,
      en_taller_ahora, sin_factura, por_validar,
    };

    // Lista de alertas: las de kilometraje/servicio repetido + los pendientes administrativos
    const lista_alertas = [
      ...alertas.map((a: any) => ({
        activo_id: a.activo_id, placa: a.placa, vehiculo: a.vehiculo,
        tipo: a.tipo === 'KM' ? 'KILOMETRAJE' : 'SERVICIO_REPETIDO',
        titulo: a.tipo === 'KM' ? `${a.servicio}: toca por kilometraje` : `${a.servicio}: se repite`,
        detalle: a.tipo === 'KM' ? `Lleva ${Number(a.km_recorridos).toLocaleString('es-BO')} km desde el último (cada ${Number(a.cada_km).toLocaleString('es-BO')} km)` : (a.comercial ? `Reportado por ${a.comercial}` : 'Servicio repetido'),
      })),
    ];

    return {
      periodo: { desde, hasta, anterior: ant },
      kpis, por_mes, por_vehiculo, por_taller,
      flota: flota.map((f) => ({ situacion: f.situacion, cantidad: f.n })),
      alertas: lista_alertas,
      vehiculos,
    };
  }
}
