import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditoriaService } from '@/database/auditoria.service';
import { PermisosService } from '@/modules/administracion/permisos/services/permisos.service';
import { CajaChicaRepository } from '../repositories/caja-chica.repository';
import { AlertaCaja, MESES_HABITUAL, VocabularioActivos, construirVocabulario, evaluarCaja, SALDO_MINIMO } from '../alertas/caja-alertas.reglas';
import {
  ActualizarCajaDto, ActualizarTipoGastoDto, AnularGastoDto, AprobadorDto, CajaDto, CrearGastoDto, CrearReposicionDto, TipoGastoDto,
} from '../dto/caja-chica.dto';

interface Usuario {
  id: number;
  rol: string;
  nombre?: string;
}

const PARAM_MONTO_APROBACION = 'monto_aprobacion';

/** Hoy en Bolivia (YYYY-MM-DD), sin depender de la zona horaria del servidor */
const hoyBolivia = (): string => new Date().toLocaleDateString('en-CA', { timeZone: 'America/La_Paz' });

const fechaValida = (s?: string | null): string | null => {
  if (!s) return null;
  const f = String(s).slice(0, 10);
  const d = new Date(`${f}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(f) && !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === f ? f : null;
};

const r2 = (n: number): number => Math.round(n * 100) / 100;
const texto = (s?: string | null): string | null => (s && s.trim() ? s.trim() : null);
const ultimoDiaDelMes = (periodo: string): string => {
  const [y, m] = periodo.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
};

/** Los `n` meses que terminan en `mes` (AAAA-MM), del más antiguo al actual */
const mesesHasta = (mes: string, n: number): string[] => {
  const [y, m] = mes.split('-').map(Number);
  return Array.from({ length: n }, (_, i) => new Date(Date.UTC(y, m - 1 - (n - 1 - i), 1)).toISOString().slice(0, 7));
};

@Injectable()
export class CajaChicaService {
  constructor(
    private readonly repo: CajaChicaRepository,
    private readonly permisos: PermisosService,
    private readonly auditoria: AuditoriaService,
  ) {}

  // ───────────────────────── Quién ve qué ─────────────────────────
  /**
   * Cada responsable ve SOLO sus cajas. Ven todas: el Administrador, quien tenga el permiso "Ver cajas chicas" (caja_ver,
   * solo lectura: gerencia) y quien tenga el de Reposición (Caja). Registrar y anular gastos es solo del responsable de la caja
   * (o del Administrador). Un usuario sin persona enlazada (usuario.personal_id) no ve ninguna, salvo que vea todas.
   */
  private async alcance(u: Usuario) {
    const [personalId, todas] = await Promise.all([
      this.repo.personalIdDeUsuario(u.id),
      u.rol === 'Administrador'
        ? Promise.resolve(true)
        : Promise.all([this.permisos.tieneAcceso(u.id, 'caja_ver'), this.permisos.tieneAcceso(u.id, 'caja_reposicion')]).then(([a, b]) => a || b),
    ]);
    return { personalId, todas };
  }

  private puedeRegistrar(u: Usuario, caja: { responsable_id: number }, personalId: number | null): boolean {
    return u.rol === 'Administrador' || (personalId != null && caja.responsable_id === personalId);
  }

  private async cajaVisible(u: Usuario, cajaId: number) {
    const [caja, a] = await Promise.all([this.repo.cajaPorId(cajaId), this.alcance(u)]);
    if (!caja || (!a.todas && caja.responsable_id !== a.personalId)) throw new NotFoundException('Caja no encontrada');
    return { caja, alcance: a };
  }

  // ───────────────────────── Responsable: registrar y ver ─────────────────────────
  async misCajas(u: Usuario) {
    const a = await this.alcance(u);
    const cajas = await this.repo.cajas({ ...a, soloActivas: true });
    return cajas.map((c: any) => ({ ...c, puede_registrar: this.puedeRegistrar(u, c, a.personalId) }));
  }

  // ───────────────────────── Dashboard (Inicio) ─────────────────────────
  /**
   * Estadísticas del Inicio de Caja chica de las cajas que el usuario ve (las suyas, o todas si es gerencia o Administrador):
   * gasto por mes, por tipo y por caja, los gastos más grandes, lo repuesto y las alertas del mes en curso.
   * `meses` = cuántos meses mira el gráfico (3, 6 o 12).
   */
  async dashboard(u: Usuario, mesesParam?: string) {
    const n = [3, 6, 12].includes(Number(mesesParam)) ? Number(mesesParam) : 6;
    const a = await this.alcance(u);
    const cajas = await this.repo.cajas({ ...a, soloActivas: true });
    const mes = hoyBolivia().slice(0, 7);
    const lista = mesesHasta(mes, n);
    const anterior = lista[n - 2];
    const hoy = hoyBolivia();
    const diasTranscurridos = Number(hoy.slice(8, 10));
    const vacio = {
      mes, meses: lista.map((m) => ({ mes: m, gastado: 0, cantidad: 0, repuesto: 0 })), cajas: [] as any[], por_tipo: [] as any[], mayores: [] as any[], diario: Array(diasTranscurridos).fill(0),
      totales: { gastado_mes: 0, gastado_anterior: 0, cantidad_mes: 0, cantidad_anterior: 0, repuesto_mes: 0, anulados_mes: 0, saldo: 0, fondo: 0, por_reponer: 0 },
      limite: 0, saldo_minimo: SALDO_MINIMO, ve_alertas: false, rojas: 0, ambar: 0,
    };
    if (!cajas.length) return vacio;

    const ids: number[] = cajas.map((c: any) => c.id);
    const desde = `${lista[0]}-01`;
    const hasta = ultimoDiaDelMes(mes);
    // Las alertas (rojas y ámbar) son solo de quien tiene el permiso Alertas (o el Administrador)
    const veAlertas = u.rol === 'Administrador' || (await this.permisos.tieneAcceso(u.id, 'caja_alertas'));
    const [mensual, diario, mayores, repos, anulados, limite, alertas] = await Promise.all([
      this.repo.gastoMensual(ids, desde),
      this.repo.gastoDiario(ids, `${mes}-01`, hasta),
      this.repo.mayoresGastos(ids, desde, hasta, 5),
      this.repo.reposicionesPorMes(ids, desde),
      this.repo.anuladosEntre(ids, `${mes}-01`, hasta),
      this.repo.parametro(PARAM_MONTO_APROBACION),
      veAlertas ? this.alertasPorCaja(ids, mes) : Promise.resolve(new Map<number, AlertaCaja[]>()),
    ]);

    const meses = lista.map((m) => {
      const filas = mensual.filter((x: any) => x.mes === m);
      return { mes: m, gastado: r2(filas.reduce((t: number, x: any) => t + x.monto, 0)), cantidad: filas.reduce((t: number, x: any) => t + x.n, 0), repuesto: r2(repos.filter((x: any) => x.mes === m).reduce((t: number, x: any) => t + x.monto, 0)) };
    });
    const delMes = meses[n - 1];
    const delAnterior = meses[n - 2];

    const porTipo = new Map<string, { tipo: string; monto: number; cantidad: number }>();
    for (const x of mensual) {
      const t = porTipo.get(x.tipo) ?? { tipo: x.tipo, monto: 0, cantidad: 0 };
      t.monto += x.monto;
      t.cantidad += x.n;
      porTipo.set(x.tipo, t);
    }

    const rank = { ROJO: 0, AMBAR: 1, VERDE: 2, NEUTRO: 3 } as const;
    const porCaja = cajas
      .map((c: any) => {
        const alc = alertas.get(c.id) ?? [];
        const gMes = r2(mensual.filter((x: any) => x.caja_id === c.id && x.mes === mes).reduce((t: number, x: any) => t + x.monto, 0));
        const gAnt = r2(mensual.filter((x: any) => x.caja_id === c.id && x.mes === anterior).reduce((t: number, x: any) => t + x.monto, 0));
        const estado: 'ROJO' | 'AMBAR' | 'VERDE' | 'NEUTRO' = c.saldo < 0 || alc.some((x) => x.nivel === 'ROJO') ? 'ROJO' : alc.length ? 'AMBAR' : c.saldo > 0 ? 'VERDE' : 'NEUTRO';
        return {
          id: c.id, nombre: c.nombre, lugar: c.lugar, responsable: c.responsable, fondo: r2(c.fondo), saldo: r2(c.saldo), por_reponer: r2(c.pendiente_reponer),
          gastado_mes: gMes, gastado_anterior: gAnt, estado, alertas_rojas: alc.filter((x) => x.nivel === 'ROJO').length, alertas_ambar: alc.filter((x) => x.nivel !== 'ROJO').length,
        };
      })
      .sort((x: any, y: any) => rank[x.estado as keyof typeof rank] - rank[y.estado as keyof typeof rank] || y.gastado_mes - x.gastado_mes);

    const gastoPorDia = new Map<string, number>(diario.map((d: any) => [d.fecha, d.monto]));
    const serieDiaria = Array.from({ length: diasTranscurridos }, (_, i) => r2(gastoPorDia.get(`${mes}-${String(i + 1).padStart(2, '0')}`) ?? 0));

    return {
      mes, meses, cajas: porCaja,
      por_tipo: [...porTipo.values()].map((t) => ({ ...t, monto: r2(t.monto) })).sort((x, y) => y.monto - x.monto),
      mayores, diario: serieDiaria,
      totales: {
        gastado_mes: delMes.gastado, gastado_anterior: delAnterior.gastado, cantidad_mes: delMes.cantidad, cantidad_anterior: delAnterior.cantidad,
        repuesto_mes: delMes.repuesto, anulados_mes: anulados,
        saldo: r2(porCaja.reduce((t: number, c: any) => t + c.saldo, 0)), fondo: r2(porCaja.reduce((t: number, c: any) => t + c.fondo, 0)),
        por_reponer: r2(porCaja.reduce((t: number, c: any) => t + c.por_reponer, 0)),
      },
      limite, saldo_minimo: SALDO_MINIMO, ve_alertas: veAlertas,
      rojas: veAlertas ? porCaja.filter((c: any) => c.estado === 'ROJO').length : 0, ambar: veAlertas ? porCaja.filter((c: any) => c.estado === 'AMBAR').length : 0,
    };
  }

  // ───────────────────────── Alertas programadas ─────────────────────────
  private vocabularioCache: { v: VocabularioActivos; hasta: number } | null = null;

  /** Palabras del catálogo de activos (se guardan 10 minutos para no leer todo el catálogo en cada pantalla) */
  private async vocabularioActivos(): Promise<VocabularioActivos> {
    if (this.vocabularioCache && this.vocabularioCache.hasta > Date.now()) return this.vocabularioCache.v;
    const v = construirVocabulario(await this.repo.catalogoActivos());
    this.vocabularioCache = { v, hasta: Date.now() + 10 * 60 * 1000 };
    return v;
  }

  /**
   * Alertas del mes `mes` (AAAA-MM) de cada caja, según las reglas de `alertas/caja-alertas.reglas.ts`.
   * El saldo que se evalúa es el del cierre del mes (para el mes en curso, el de hoy).
   */
  private async alertasPorCaja(cajaIds: number[] | null, mes: string): Promise<Map<number, AlertaCaja[]>> {
    const [y, m] = mes.split('-').map(Number);
    const inicio = (k: number) => new Date(Date.UTC(y, m - 1 - k, 1)).toISOString().slice(0, 7); // mes de hace k meses
    const desde = `${mes}-01`;
    const hasta = ultimoDiaDelMes(mes);
    const siguiente = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
    const [gastos, saldos, limite, vocabulario] = await Promise.all([
      this.repo.gastosParaAlertas(`${inicio(MESES_HABITUAL)}-01`, hasta, cajaIds),
      this.repo.saldosAntesDe(siguiente, cajaIds),
      this.repo.parametro(PARAM_MONTO_APROBACION),
      this.vocabularioActivos(),
    ]);
    const salida = new Map<number, AlertaCaja[]>();
    for (const [cajaId, saldo] of saldos) {
      const propios = gastos.filter((g: any) => g.caja_id === cajaId);
      const delMes = (k: number) => propios.filter((g: any) => g.fecha.slice(0, 7) === (k === 0 ? mes : inicio(k)));
      salida.set(cajaId, evaluarCaja({
        gastosMes: delMes(0),
        gastosPrevios: Array.from({ length: MESES_HABITUAL }, (_, i) => delMes(i + 1)),
        saldo: r2(saldo),
        limite,
        vocabulario,
      }));
    }
    return salida;
  }

  async opciones() {
    const [tipos, monto] = await Promise.all([this.repo.tiposGasto(true), this.repo.parametro(PARAM_MONTO_APROBACION)]);
    return { tipos_gasto: tipos, monto_aprobacion: monto };
  }

  async aprobadores(u: Usuario, cajaId: number) {
    await this.cajaVisible(u, cajaId);
    return this.repo.aprobadores(cajaId, true);
  }

  async gastos(u: Usuario, cajaId: number, f: { desde?: string; hasta?: string; estado?: string }) {
    const { caja } = await this.cajaVisible(u, cajaId);
    const [filas, pendientes] = await Promise.all([
      this.repo.gastos({
        cajaId,
        desde: fechaValida(f.desde),
        hasta: fechaValida(f.hasta),
        estado: f.estado === 'VIGENTE' || f.estado === 'ANULADO' ? f.estado : null,
      }),
      this.repo.gastos({ cajaId, soloPendientes: true }),
    ]);
    // Un gasto es "por reponer" solo desde el que pasa el fondo: los anteriores salieron del dinero entregado a la caja.
    // Se suman los gastos aún sin reponer en orden cronológico; los que dejan el acumulado por encima del fondo exceden.
    const sobreFondo = new Set<number>();
    let acumulado = 0;
    [...pendientes]
      .sort((a: any, b: any) => (a.fecha === b.fecha ? a.id - b.id : a.fecha < b.fecha ? -1 : 1))
      .forEach((g: any) => {
        acumulado = r2(acumulado + g.monto);
        if (acumulado > caja.fondo) sobreFondo.add(g.id);
      });
    return filas.map((g: any) => ({ ...g, sobre_fondo: sobreFondo.has(g.id) }));
  }

  async crearGasto(u: Usuario, dto: CrearGastoDto, ip?: string) {
    const { caja, alcance } = await this.cajaVisible(u, dto.caja_id);
    if (!this.puedeRegistrar(u, caja, alcance.personalId)) throw new ForbiddenException('Solo el responsable de la caja puede registrar gastos');
    if (!caja.activa) throw new BadRequestException('Esta caja está desactivada');

    const fecha = fechaValida(dto.fecha);
    if (!fecha) throw new BadRequestException('La fecha no es válida');
    if (fecha > hoyBolivia()) throw new BadRequestException('La fecha del gasto no puede ser futura');

    const tipo = await this.repo.tipoGastoPorId(dto.tipo_gasto_id);
    if (!tipo || !tipo.activo) throw new BadRequestException('El tipo de gasto no existe o está desactivado');

    let origen: string | null = null;
    let destino: string | null = null;
    if (tipo.pide_origen_destino) {
      origen = texto(dto.origen);
      destino = texto(dto.destino);
      if (!origen || !destino) throw new BadRequestException(`El tipo "${tipo.nombre}" exige origen y destino`);
    }

    const monto = r2(dto.monto);
    const limite = await this.repo.parametro(PARAM_MONTO_APROBACION);
    const requiereAprobacion = monto > limite;

    let aprobadorId: number | null = null;
    if (dto.aprobador_id != null || requiereAprobacion) {
      if (dto.aprobador_id == null) throw new BadRequestException(`Un gasto mayor a ${limite} Bs necesita que indiques quién lo aprobó`);
      const ap = await this.repo.aprobadorPorId(dto.aprobador_id);
      if (!ap || ap.caja_id !== caja.id || !ap.activo) throw new BadRequestException('La persona elegida no está designada para aprobar en esta caja');
      aprobadorId = ap.id;
    }

    // Una sola constancia por gasto: factura (con su número) o recibo (del proveedor, o generado por la empresa si no hay número)
    const esFactura = dto.tipo_constancia === 'FACTURA';
    const factura = esFactura ? texto(dto.factura_numero) : null;
    const recibo = esFactura ? null : texto(dto.recibo_numero);
    if (esFactura && !factura) throw new BadRequestException('Escribe el número de la factura');

    // Forma de pago del recibo generado: efectivo / cheque / banco, combinables; si se llena algún monto deben sumar el total
    let pago: { efectivo: number; cheque: number; cheque_nro: string; banco: number; banco_nombre: string } | null = null;
    if (!esFactura && !recibo) {
      const efectivo = r2(dto.pago_efectivo ?? 0);
      const cheque = r2(dto.pago_cheque ?? 0);
      const banco = r2(dto.pago_banco ?? 0);
      const chequeNro = texto(dto.pago_cheque_nro) ?? '';
      const bancoNombre = texto(dto.pago_banco_nombre) ?? '';
      if (efectivo + cheque + banco > 0 && Math.abs(efectivo + cheque + banco - monto) > 0.005) {
        throw new BadRequestException(`La forma de pago debe sumar ${monto} Bs (efectivo + cheque + banco)`);
      }
      // Se guarda todo lo que se haya llenado: montos, Nº de cheque y banco
      if (efectivo + cheque + banco > 0 || chequeNro || bancoNombre) {
        pago = { efectivo, cheque, cheque_nro: chequeNro, banco, banco_nombre: bancoNombre };
      }
    }

    const id = await this.repo.transaccion(async (c) => {
      const gastoId = await this.repo.insertarGasto(c, {
        caja_id: caja.id, fecha, tipo_gasto_id: tipo.id, origen, destino, detalle: dto.detalle, monto, registrado_por: u.id,
      });
      if (esFactura) await this.repo.insertarComprobante(c, gastoId, 'FACTURA', factura, false);
      // Sin número de recibo del proveedor, la empresa genera uno (serie única, 6 dígitos) con el concepto que escribió quien registra
      else await this.repo.insertarComprobante(c, gastoId, 'RECIBO', recibo, !recibo, texto(dto.recibo_concepto) ?? dto.detalle.trim().slice(0, 200), pago);
      if (aprobadorId != null) await this.repo.insertarAprobacion(c, gastoId, aprobadorId, u.id);
      await this.auditoria.registrar(c, {
        usuario_id: u.id, accion: 'CREAR', tabla_afectada: 'caja_gasto', registro_id: gastoId, ip_usuario: ip,
        datos_nuevos: { caja: caja.nombre, fecha, tipo: tipo.nombre, monto, constancia: dto.tipo_constancia, factura, recibo: esFactura ? null : (recibo ?? 'por generar'), aprobador_id: aprobadorId },
      });
      return gastoId;
    });
    return this.repo.gastoPorId(id);
  }

  async anularGasto(u: Usuario, id: number, dto: AnularGastoDto, ip?: string) {
    const gasto = await this.repo.gastoPorId(id);
    if (!gasto) throw new NotFoundException('Gasto no encontrado');
    const { caja, alcance } = await this.cajaVisible(u, gasto.caja_id);
    if (!this.puedeRegistrar(u, caja, alcance.personalId)) throw new ForbiddenException('Solo el responsable de la caja puede anular gastos');
    if (gasto.estado === 'ANULADO') throw new BadRequestException('El gasto ya está anulado');
    if (gasto.reposicion_id != null) throw new BadRequestException('Este gasto ya fue repuesto y está cerrado: no se puede anular');

    await this.repo.transaccion(async (c) => {
      await this.repo.anularGasto(c, id, dto.motivo, u.id);
      await this.auditoria.registrar(c, {
        usuario_id: u.id, accion: 'ANULAR', tabla_afectada: 'caja_gasto', registro_id: id, ip_usuario: ip,
        datos_anteriores: { monto: gasto.monto, detalle: gasto.detalle }, datos_nuevos: { motivo: dto.motivo },
      });
    });
    return this.repo.gastoPorId(id);
  }

  /**
   * Rendición mensual de la caja (formulario FOR-CON-01), lista para dibujar el PDF.
   *  · Total Caja Chica = fondo de la caja; Fondo asignado = Total + reposición del mes (así sale en el talonario de Operaciones).
   *  · Saldo anterior = lo que sobró del mes pasado por encima del fondo (normalmente 0).
   *  · Saldo del mes = Total − gastos del mes. Verde si sobra, rojo si queda en contra.
   *  · Gasto en rojo = MAYOR al límite de aprobación (300 Bs por defecto). Solo cuentan los gastos vigentes.
   */
  async rendicion(u: Usuario, cajaId: number, f: { mes?: string; desde?: string; hasta?: string } = {}) {
    const { caja } = await this.cajaVisible(u, cajaId);
    // Un mes (AAAA-MM) o un período libre (desde / hasta). Sin nada: el mes actual. Con un solo extremo: el otro se completa
    // (sin "desde" arranca en el primer gasto de la caja; sin "hasta" llega hasta hoy).
    const hoy = hoyBolivia();
    let desde: string;
    let hasta: string;
    if (f.mes && /^[0-9]{4}-(0[1-9]|1[0-2])$/.test(f.mes)) {
      desde = `${f.mes}-01`;
      hasta = ultimoDiaDelMes(f.mes);
    } else if (f.desde || f.hasta) {
      hasta = fechaValida(f.hasta) ?? hoy;
      desde = fechaValida(f.desde) ?? (await this.repo.primerGastoFecha(cajaId)) ?? hasta;
      if (desde > hasta) throw new BadRequestException('La fecha "desde" no puede ser posterior a "hasta"');
    } else {
      desde = `${hoy.slice(0, 7)}-01`;
      hasta = ultimoDiaDelMes(hoy.slice(0, 7));
    }
    const m = desde.slice(0, 7);
    const [filas, repos, previo, limite, cfg] = await Promise.all([
      this.repo.gastos({ cajaId, desde, hasta, estado: 'VIGENTE' }),
      this.repo.reposicionesDeCajaEntre(cajaId, desde, hasta),
      this.repo.saldoAntesDe(cajaId, desde),
      this.repo.parametro(PARAM_MONTO_APROBACION),
      this.repo.rendicionConfig(),
    ]);
    const gastos = [...filas]
      .sort((a: any, b: any) => (a.fecha === b.fecha ? a.id - b.id : a.fecha < b.fecha ? -1 : 1))
      .map((g: any) => ({
        id: g.id,
        fecha: g.fecha,
        item: g.detalle,
        descripcion: g.origen ? `Ruta: ${g.origen} - ${g.destino}` : '',
        documento: g.factura_numero ? 'Factura' : 'Recibo',
        nro_documento: g.factura_numero || g.recibo_numero || '',
        tipo_gasto: g.tipo_gasto,
        valor: g.monto,
        aprobado_por: g.aprobado_por,
        mayor_al_limite: g.monto > limite,
        repuesto: g.reposicion_id != null,
      }));

    const reposicion = r2(repos.reduce((s: number, x: any) => s + x.monto, 0));
    const total_caja = r2(caja.fondo);
    const total_gastos = r2(gastos.reduce((s: number, g: any) => s + g.valor, 0));
    const saldo_mes = r2(total_caja - total_gastos);
    const mayores = gastos.filter((g: any) => g.mayor_al_limite);
    return {
      caja: { id: caja.id, nombre: caja.nombre, lugar: caja.lugar, responsable: caja.responsable, fondo: caja.fondo },
      mes: m,
      desde,
      hasta,
      fondo_asignado: r2(total_caja + reposicion),
      reposicion,
      fecha_reposicion: repos.length ? repos[repos.length - 1].fecha : null,
      saldo_anterior: r2(Math.max(0, previo + reposicion - caja.fondo)),
      total_caja,
      gastos,
      total_gastos,
      saldo_mes,
      /** Parte de los gastos del mes que ya fue cubierta por una reposición */
      reposicion_de_gastos: r2(gastos.filter((g: any) => g.repuesto).reduce((s: number, g: any) => s + g.valor, 0)),
      limite,
      alerta: {
        saldo: saldo_mes < 0 ? 'ROJO' : saldo_mes > 0 ? 'VERDE' : null,
        gastos_mayores: mayores.length,
        monto_mayores: r2(mayores.reduce((s: number, g: any) => s + g.valor, 0)),
      },
      firmas: {
        elaborado_por: caja.responsable,
        revisado_por: cfg.revisado_por || '',
        aprobado_por: cfg.aprobado_por || '',
      },
      formulario: { codigo: cfg.codigo || '', revision: cfg.revision || '', emision: cfg.emision || '' },
      generado_por: u.nombre || '',
      generado_el: new Date().toISOString(),
    };
  }

  // ───────────────────────── Caja: reposición mensual ─────────────────────────
  cajasParaReponer() {
    return this.repo.cajas({ todas: true, personalId: null, soloActivas: true });
  }

  async pendientes(cajaId: number, periodo?: string) {
    if (!(await this.repo.cajaPorId(cajaId))) throw new NotFoundException('Caja no encontrada');
    const per = periodo && /^[0-9]{4}-(0[1-9]|1[0-2])$/.test(periodo) ? periodo : null;
    return this.repo.gastos({ cajaId, hasta: per ? ultimoDiaDelMes(per) : null, soloPendientes: true });
  }

  async historialReposiciones(cajaId: number) {
    if (!(await this.repo.cajaPorId(cajaId))) throw new NotFoundException('Caja no encontrada');
    return this.repo.historialReposiciones(cajaId);
  }

  async reponer(u: Usuario, dto: CrearReposicionDto, ip?: string) {
    const caja = await this.repo.cajaPorId(dto.caja_id);
    if (!caja) throw new NotFoundException('Caja no encontrada');
    const pend = await this.repo.pendientesHastaPeriodo(caja.id, dto.periodo);
    if (pend.n === 0) throw new BadRequestException('No hay gastos pendientes de reponer hasta ese mes');
    const monto = r2(dto.monto ?? pend.total);

    const id = await this.repo.transaccion(async (c) => {
      const reposId = await this.repo.insertarReposicion(c, { caja_id: caja.id, periodo: dto.periodo, monto, nota: texto(dto.nota), registrado_por: u.id });
      const cerrados = await this.repo.cerrarGastos(c, caja.id, dto.periodo, reposId);
      await this.auditoria.registrar(c, {
        usuario_id: u.id, accion: 'REPONER', tabla_afectada: 'caja_reposicion', registro_id: reposId, ip_usuario: ip,
        datos_nuevos: { caja: caja.nombre, periodo: dto.periodo, monto, gastos_cerrados: cerrados, suma_gastos: pend.total },
      });
      return reposId;
    });
    return { id, caja_id: caja.id, periodo: dto.periodo, monto, gastos_cerrados: pend.n, saldo: (await this.repo.cajaPorId(caja.id)).saldo };
  }

  // ───────────────────────── Gestión: cajas, aprobadores, tipos de gasto ─────────────────────────
  opcionesConfig() {
    return this.repo.opcionesConfig();
  }

  async cajasConfig() {
    const cajas = await this.repo.cajas({ todas: true, personalId: null, soloActivas: false });
    return Promise.all(cajas.map(async (c: any) => ({ ...c, aprobadores: await this.repo.aprobadores(c.id, false) })));
  }

  private errorDeCaja(e: any): never {
    if (e?.code === '23505') throw new BadRequestException('Ya existe una caja con ese nombre en ese lugar');
    if (e?.code === '23503') throw new BadRequestException('El lugar o el responsable elegido no existe');
    throw e;
  }

  async crearCaja(u: Usuario, dto: CajaDto, ip?: string) {
    try {
      const id = await this.repo.transaccion(async (c) => {
        const cajaId = await this.repo.crearCaja(c, dto);
        await this.auditoria.registrar(c, { usuario_id: u.id, accion: 'CREAR', tabla_afectada: 'caja_chica', registro_id: cajaId, datos_nuevos: dto, ip_usuario: ip });
        return cajaId;
      });
      return this.repo.cajaPorId(id);
    } catch (e) {
      this.errorDeCaja(e);
    }
  }

  async actualizarCaja(u: Usuario, id: number, dto: ActualizarCajaDto, ip?: string) {
    const antes = await this.repo.cajaPorId(id);
    if (!antes) throw new NotFoundException('Caja no encontrada');
    try {
      await this.repo.transaccion(async (c) => {
        await this.repo.actualizarCaja(c, id, dto);
        await this.auditoria.registrar(c, {
          usuario_id: u.id, accion: 'EDITAR', tabla_afectada: 'caja_chica', registro_id: id, ip_usuario: ip,
          datos_anteriores: { nombre: antes.nombre, lugar_id: antes.lugar_id, responsable_id: antes.responsable_id, fondo: antes.fondo, activa: antes.activa },
          datos_nuevos: dto,
        });
      });
      return this.repo.cajaPorId(id);
    } catch (e) {
      this.errorDeCaja(e);
    }
  }

  async agregarAprobador(u: Usuario, cajaId: number, dto: AprobadorDto, ip?: string) {
    if (!(await this.repo.cajaPorId(cajaId))) throw new NotFoundException('Caja no encontrada');
    try {
      const id = await this.repo.agregarAprobador(cajaId, dto.personal_id);
      await this.auditoria.registrar(null, { usuario_id: u.id, accion: 'CREAR', tabla_afectada: 'caja_aprobador', registro_id: id, datos_nuevos: { caja_id: cajaId, ...dto }, ip_usuario: ip });
    } catch (e: any) {
      if (e?.code === '23503') throw new BadRequestException('La persona elegida no existe');
      throw e;
    }
    return this.repo.aprobadores(cajaId, false);
  }

  async fijarAprobadorActivo(u: Usuario, id: number, activo: boolean, ip?: string) {
    const ap = await this.repo.aprobadorPorId(id);
    if (!ap) throw new NotFoundException('Aprobador no encontrado');
    await this.repo.fijarAprobadorActivo(id, activo);
    await this.auditoria.registrar(null, { usuario_id: u.id, accion: 'EDITAR', tabla_afectada: 'caja_aprobador', registro_id: id, datos_nuevos: { activo }, ip_usuario: ip });
    return this.repo.aprobadores(ap.caja_id, false);
  }

  tiposGasto() {
    return this.repo.tiposGasto(false);
  }

  async crearTipoGasto(u: Usuario, dto: TipoGastoDto, ip?: string) {
    try {
      const t = await this.repo.crearTipoGasto({ nombre: dto.nombre, pide_origen_destino: dto.pide_origen_destino, orden: dto.orden ?? 0 });
      await this.auditoria.registrar(null, { usuario_id: u.id, accion: 'CREAR', tabla_afectada: 'tipo_gasto', registro_id: t.id, datos_nuevos: dto, ip_usuario: ip });
      return t;
    } catch (e: any) {
      if (e?.code === '23505') throw new BadRequestException('Ya existe un tipo de gasto con ese nombre');
      throw e;
    }
  }

  async actualizarTipoGasto(u: Usuario, id: number, dto: ActualizarTipoGastoDto, ip?: string) {
    const antes = await this.repo.tipoGastoPorId(id);
    if (!antes) throw new NotFoundException('Tipo de gasto no encontrado');
    try {
      const t = await this.repo.actualizarTipoGasto(id, { nombre: dto.nombre, pide_origen_destino: dto.pide_origen_destino, activo: dto.activo, orden: dto.orden ?? 0 });
      await this.auditoria.registrar(null, { usuario_id: u.id, accion: 'EDITAR', tabla_afectada: 'tipo_gasto', registro_id: id, datos_anteriores: antes, datos_nuevos: dto, ip_usuario: ip });
      return t;
    } catch (e: any) {
      if (e?.code === '23505') throw new BadRequestException('Ya existe un tipo de gasto con ese nombre');
      throw e;
    }
  }

  async montoAprobacion() {
    return { valor: await this.repo.parametro(PARAM_MONTO_APROBACION) };
  }

  async fijarMontoAprobacion(u: Usuario, valor: number, ip?: string) {
    const antes = await this.repo.parametro(PARAM_MONTO_APROBACION);
    await this.repo.fijarParametro(PARAM_MONTO_APROBACION, r2(valor));
    await this.auditoria.registrar(null, {
      usuario_id: u.id, accion: 'EDITAR', tabla_afectada: 'caja_parametro', registro_id: 1,
      datos_anteriores: { monto_aprobacion: antes }, datos_nuevos: { monto_aprobacion: r2(valor) }, ip_usuario: ip,
    });
    return { valor: r2(valor) };
  }

  // ───────────────────────── Alertas (auxiliar contable) ─────────────────────────
  /** Alertas programadas del mes `mes` (AAAA-MM) de cada caja, ordenadas de la más grave a la menos grave. */
  async alertas(mes?: string) {
    const m = mes && /^[0-9]{4}-(0[1-9]|1[0-2])$/.test(mes) ? mes : hoyBolivia().slice(0, 7);

    // Semáforo del mes con las reglas programadas: ROJO si hay una alerta roja, ÁMBAR si hay alguna ámbar, VERDE si sobra saldo
    const limite = await this.repo.parametro(PARAM_MONTO_APROBACION);
    const [resumen, alertasCaja] = await Promise.all([this.repo.resumenCajasMes(m, limite), this.alertasPorCaja(null, m)]);
    const rank = { ROJO: 0, AMBAR: 1, VERDE: 2, NEUTRO: 3 } as const;
    const semaforo = resumen
      .map((c: any) => {
        const alertas = alertasCaja.get(c.caja_id) ?? [];
        const saldo_mes = r2(c.fondo - c.gastado);
        const estado: 'ROJO' | 'AMBAR' | 'VERDE' | 'NEUTRO' = alertas.some((x) => x.nivel === 'ROJO') ? 'ROJO' : alertas.length ? 'AMBAR' : saldo_mes > 0 ? 'VERDE' : 'NEUTRO';
        return { ...c, gastado: r2(c.gastado), monto_mayores: r2(c.monto_mayores), saldo_mes, alertas, estado };
      })
      .sort((a: any, b: any) => rank[a.estado as keyof typeof rank] - rank[b.estado as keyof typeof rank]);
    return {
      mes: m, limite, saldo_minimo: SALDO_MINIMO, rojas: semaforo.filter((c: any) => c.estado === 'ROJO').length,
      ambar: semaforo.filter((c: any) => c.estado === 'AMBAR').length, semaforo,
    };
  }
}
