import { hoyISO } from '../../utils/fecha';
import {
  type Ajuste,
  type BitacoraEquipo,
  type Campana,
  type DatosSolicitud,
  type CargaCombustible,
  type ClaveLista,
  type Conteo,
  type Deposito,
  type Entrada,
  type Equipo,
  type IncidenteItem,
  type EstadoEquipo,
  type Item,
  type Lote,
  type LoteCampana,
  type MantenimientoEquipo,
  type PlanTarea,
  type Resultado,
  type Salida,
  type SolicitudMant,
  type TipoPersona,
  type Traspaso,
} from '../../components/propiedades/types';
import { estado, poner, sigId, numero, upsert, siguienteNumero, mal } from './estadoLocal';
import { calcularStock, stockDe, lecturaActual, solicitudAbiertaDeTarea } from './lecturas';

export const accionesDemo = {
  elegirPropiedad: (id: number | 'todas') => poner({ propiedadActiva: id }),

  crearValor: (lista: ClaveLista, nombre: string): Resultado => {
    const n = nombre.trim();
    if (!n) return mal('Escribe el nombre');
    if (estado.listas.some((l) => l.lista === lista && l.nombre.toLowerCase() === n.toLowerCase()))
      return mal('Ese valor ya existe en la lista');
    poner({ listas: [...estado.listas, { id: sigId(estado.listas), lista, nombre: n, activo: true, sistema: false }] });
    return { ok: true };
  },
  renombrarValor: (id: number, nombre: string): Resultado => {
    const v = estado.listas.find((l) => l.id === id);
    const n = nombre.trim();
    if (!v || !n) return mal('Escribe el nombre');
    if (v.sistema) return mal('Es un valor del sistema: no se renombra');
    if (estado.listas.some((l) => l.id !== id && l.lista === v.lista && l.nombre.toLowerCase() === n.toLowerCase()))
      return mal('Ese valor ya existe en la lista');
    poner({ listas: estado.listas.map((l) => (l.id === id ? { ...l, nombre: n } : l)) });
    return { ok: true };
  },
  alternarValor: (id: number): Resultado => {
    const v = estado.listas.find((l) => l.id === id);
    if (!v) return mal('No existe');
    if (v.sistema) return mal('Es un valor del sistema: no se desactiva');
    poner({ listas: estado.listas.map((l) => (l.id === id ? { ...l, activo: !l.activo } : l)) });
    return { ok: true };
  },

  guardarPersonalPropiedad: (propiedadId: number, personalIds: number[]): Resultado => {
    poner({ propiedades: estado.propiedades.map((p) => (p.id === propiedadId ? { ...p, personalIds } : p)) });
    return { ok: true };
  },

  guardarPersona: (d: {
    id?: number;
    tipo: TipoPersona;
    propiedadId: number | null;
    nombre: string;
    ci: string;
  }): Resultado => {
    const n = d.nombre.trim();
    const ci = d.ci.trim().toUpperCase().replace(/\s+/g, ' ');
    if (!['jornalero', 'operador', 'externo'].includes(d.tipo)) return mal('Elige si es jornalero, operador o externo');
    if (!n) return mal('Escribe el nombre');
    if (!ci) return mal('Escribe el CI');
    if (!/^[0-9A-Z][0-9A-Z .-]*$/.test(ci)) return mal('El CI solo puede tener letras, números, espacios y guiones');
    if (d.tipo !== 'externo' && !d.propiedadId) return mal('Elige la propiedad');
    const otro = estado.personas.find((x) => x.id !== d.id && x.ci.toUpperCase() === ci);
    if (otro) return mal(`Ya existe una persona con el CI ${ci} (${otro.nombre})`);
    const propiedadId = d.tipo === 'externo' ? null : d.propiedadId;
    if (d.id) {
      if (!estado.personas.some((x) => x.id === d.id)) return mal('La persona no existe');
      poner({
        personas: estado.personas.map((x) => (x.id === d.id ? { ...x, tipo: d.tipo, nombre: n, ci, propiedadId } : x)),
      });
      return { ok: true, id: d.id };
    }
    const id = sigId(estado.personas);
    poner({ personas: [...estado.personas, { id, tipo: d.tipo, nombre: n, ci, propiedadId, activo: true }] });
    return { ok: true, id };
  },
  alternarPersona: (id: number): Resultado => {
    if (!estado.personas.some((x) => x.id === id)) return mal('No existe');
    poner({ personas: estado.personas.map((x) => (x.id === id ? { ...x, activo: !x.activo } : x)) });
    return { ok: true };
  },

  guardarDeposito: (d: Omit<Deposito, 'id' | 'codigo'> & { id?: number; codigo?: string }): Resultado => {
    if (!d.nombre.trim()) return mal('Escribe el nombre del depósito');
    const prop = estado.propiedades.find((p) => p.id === d.propiedadId);
    const previo = d.id != null ? estado.depositos.find((x) => x.id === d.id) : undefined;
    const codigo =
      previo?.codigo ??
      d.codigo ??
      `DEP-${prop?.inicial ?? 'X'}${siguienteNumero(estado.depositos.filter((x) => x.propiedadId === d.propiedadId).map((x) => x.codigo))}`;
    const r = upsert(estado.depositos, { ...d, codigo, nombre: d.nombre.trim() } as Deposito);
    poner({ depositos: r.lista });
    return { ok: true, id: r.id };
  },
  guardarItem: (d: Omit<Item, 'id' | 'codigo'> & { id?: number; codigo?: string }): Resultado => {
    if (!d.nombre.trim()) return mal('Escribe el nombre del ítem');
    if (estado.items.some((x) => x.id !== d.id && x.nombre.toLowerCase() === d.nombre.trim().toLowerCase()))
      return mal('Ya existe un ítem con ese nombre');
    const previoItem = d.id != null ? estado.items.find((x) => x.id === d.id) : undefined;
    const codigo =
      previoItem?.codigo ??
      d.codigo ??
      `IT-${String(siguienteNumero(estado.items.map((x) => x.codigo))).padStart(4, '0')}`;
    const r = upsert(estado.items, { ...d, codigo, nombre: d.nombre.trim() } as Item);
    poner({ items: r.lista });
    return { ok: true, id: r.id };
  },

  registrarEntrada: (d: Omit<Entrada, 'id' | 'numero'>): Resultado => {
    if (!d.items.length) return mal('Agrega al menos un ítem');
    const e: Entrada = { ...d, id: sigId(estado.entradas), numero: numero('EN', estado.entradas) };
    poner({ entradas: [...estado.entradas, e] });
    return { ok: true, id: e.id };
  },
  marcarEntradaPagada: (id: number): Resultado => {
    poner({ entradas: estado.entradas.map((x) => (x.id === id ? { ...x, pagada: true } : x)) });
    return { ok: true };
  },

  registrarSalida: (d: Omit<Salida, 'id' | 'numero' | 'estado' | 'motivoAnulacion'>): Resultado => {
    if (!d.items.length) return mal('Agrega al menos un ítem');
    const stock = calcularStock(estado);
    for (const l of d.items) {
      const disp = stockDe(stock, d.depositoId, l.itemId);
      if (l.cantidad > disp)
        return mal(
          `No hay stock suficiente de ${estado.items.find((i) => i.id === l.itemId)?.nombre ?? 'un ítem'} (disponible: ${disp})`,
        );
    }
    const s: Salida = {
      ...d,
      id: sigId(estado.salidas),
      numero: numero('SA', estado.salidas),
      estado: 'emitida',
      motivoAnulacion: null,
    };
    poner({ salidas: [...estado.salidas, s] });
    return { ok: true, id: s.id };
  },
  anularSalida: (id: number, motivo: string): Resultado => {
    if (!motivo.trim()) return mal('Escribe el motivo de la anulación');
    poner({
      salidas: estado.salidas.map((s) =>
        s.id === id ? { ...s, estado: 'anulada', motivoAnulacion: motivo.trim() } : s,
      ),
    });
    return { ok: true };
  },
  devolverItem: (salidaId: number, itemId: number, cantidad: number): Resultado => {
    const s = estado.salidas.find((x) => x.id === salidaId);
    const l = s?.items.find((x) => x.itemId === itemId);
    if (!s || !l) return mal('No existe');
    if (cantidad <= 0 || cantidad > l.cantidad - l.devuelto)
      return mal(`Solo se puede devolver hasta ${l.cantidad - l.devuelto}`);
    poner({
      salidas: estado.salidas.map((x) =>
        x.id === salidaId
          ? { ...x, items: x.items.map((y) => (y.itemId === itemId ? { ...y, devuelto: y.devuelto + cantidad } : y)) }
          : x,
      ),
    });
    return { ok: true };
  },

  registrarTraspaso: (d: Omit<Traspaso, 'id' | 'numero'>): Resultado => {
    if (d.origenId === d.destinoId) return mal('El origen y el destino deben ser distintos');
    if (!d.items.length) return mal('Agrega al menos un ítem');
    const stock = calcularStock(estado);
    for (const l of d.items) {
      const disp = stockDe(stock, d.origenId, l.itemId);
      if (l.cantidad > disp)
        return mal(
          `No hay stock suficiente de ${estado.items.find((i) => i.id === l.itemId)?.nombre ?? 'un ítem'} en el origen (disponible: ${disp})`,
        );
    }
    const t: Traspaso = { ...d, id: sigId(estado.traspasos), numero: numero('TR', estado.traspasos) };
    poner({ traspasos: [...estado.traspasos, t] });
    return { ok: true, id: t.id };
  },

  registrarAjuste: (d: Omit<Ajuste, 'id' | 'conteoId'>): Resultado => {
    if (!d.cantidad) return mal('La cantidad no puede ser cero');
    const disp = stockDe(calcularStock(estado), d.depositoId, d.itemId);
    if (disp + d.cantidad < 0) return mal(`El stock quedaría negativo (hay ${disp})`);
    poner({ ajustes: [...estado.ajustes, { ...d, id: sigId(estado.ajustes), conteoId: null }] });
    return { ok: true };
  },
  registrarIncidente: (d: Omit<IncidenteItem, 'id' | 'ajusteId'>): Resultado => {
    const it = estado.items.find((i) => i.id === d.itemId);
    if (!it || it.clase !== 'herramienta') return mal('El incidente es solo para herramientas');
    if (!d.descripcion.trim()) return mal('Cuenta qué pasó');
    if (!(d.cantidad > 0)) return mal('Indica cuántas unidades se afectaron');
    const disp = stockDe(calcularStock(estado), d.depositoId, d.itemId);
    if (d.cantidad > disp) return mal(`Solo hay ${disp} en ese depósito`);
    const nombreMotivo = d.tipo === 'dano' ? 'Rotura' : d.tipo === 'perdida' ? 'Pérdida' : 'Robo';
    const motivo =
      estado.listas.find((l) => l.lista === 'motivo_ajuste' && l.nombre === nombreMotivo) ??
      estado.listas.find((l) => l.lista === 'motivo_ajuste');
    if (!motivo) return mal('Falta un motivo de ajuste en Configuración');
    const ajusteId = sigId(estado.ajustes);
    const texto = `${nombreMotivo}: ${d.descripcion.trim()}`;
    poner({
      ajustes: [
        ...estado.ajustes,
        {
          id: ajusteId,
          depositoId: d.depositoId,
          itemId: d.itemId,
          fecha: d.fecha,
          cantidad: -d.cantidad,
          motivoId: motivo.id,
          nota: texto,
          conteoId: null,
        },
      ],
      incidentes: [
        ...estado.incidentes,
        { ...d, descripcion: d.descripcion.trim(), id: sigId(estado.incidentes), ajusteId },
      ],
    });
    return { ok: true };
  },
  abrirConteo: (depositoId: number): Resultado => {
    if (estado.conteos.some((c) => c.depositoId === depositoId && c.estado === 'abierta'))
      return mal('Ese depósito ya tiene un conteo abierto');
    const stock = calcularStock(estado);
    const lineas = estado.items
      .filter((i) => i.activo && (stockDe(stock, depositoId, i.id) !== 0 || i.depositoHabitualId === depositoId))
      .map((i) => ({ itemId: i.id, sistema: stockDe(stock, depositoId, i.id), contado: null as number | null }));
    const c: Conteo = { id: sigId(estado.conteos), depositoId, fecha: hoyISO(), estado: 'abierta', lineas };
    poner({ conteos: [...estado.conteos, c] });
    return { ok: true, id: c.id };
  },
  anotarConteo: (id: number, itemId: number, contado: number | null): Resultado => {
    poner({
      conteos: estado.conteos.map((c) =>
        c.id === id ? { ...c, lineas: c.lineas.map((l) => (l.itemId === itemId ? { ...l, contado } : l)) } : c,
      ),
    });
    return { ok: true };
  },
  cerrarConteo: (id: number): Resultado => {
    const c = estado.conteos.find((x) => x.id === id);
    if (!c) return mal('No existe');
    if (c.lineas.some((l) => l.contado == null)) return mal('Falta anotar lo contado de algunos ítems');
    const motivo =
      estado.listas.find((l) => l.lista === 'motivo_ajuste' && l.nombre === 'Error de conteo') ??
      estado.listas.find((l) => l.lista === 'motivo_ajuste');
    if (!motivo) return mal('Falta crear un motivo de ajuste en Configuración');
    let nuevos = estado.ajustes;
    c.lineas.forEach((l) => {
      const dif = (l.contado ?? 0) - l.sistema;
      if (dif !== 0)
        nuevos = [
          ...nuevos,
          {
            id: sigId(nuevos),
            depositoId: c.depositoId,
            itemId: l.itemId,
            fecha: hoyISO(),
            cantidad: dif,
            motivoId: motivo.id,
            nota: 'Diferencia del conteo',
            conteoId: c.id,
          },
        ];
    });
    poner({ ajustes: nuevos, conteos: estado.conteos.map((x) => (x.id === id ? { ...x, estado: 'cerrada' } : x)) });
    return { ok: true };
  },

  habilitarEquipo: (d: Omit<Equipo, 'id' | 'estado'>): Resultado => {
    if (estado.equipos.some((q) => q.activoId === d.activoId)) return mal('Ese activo ya es un equipo');
    const codigo = d.codigo.trim().toUpperCase().replace(/\s+/g, ' ');
    if (!codigo) return mal('Escribe el código del equipo');
    if (!/^[A-Z0-9][A-Z0-9 ._/-]*$/.test(codigo))
      return mal('El código solo puede tener letras, números y los signos - _ . /');
    if (estado.equipos.some((q) => q.codigo.toUpperCase() === codigo))
      return mal(`Ya existe un equipo con el código ${codigo}`);
    const q: Equipo = { ...d, codigo, id: sigId(estado.equipos), estado: 'operativo' };
    poner({ equipos: [...estado.equipos, q] });
    return { ok: true, id: q.id };
  },
  guardarEquipo: (q: Equipo): Resultado => {
    const codigo = q.codigo.trim().toUpperCase().replace(/\s+/g, ' ');
    if (!codigo) return mal('Escribe el código del equipo');
    if (!/^[A-Z0-9][A-Z0-9 ._/-]*$/.test(codigo))
      return mal('El código solo puede tener letras, números y los signos - _ . /');
    if (estado.equipos.some((x) => x.id !== q.id && x.codigo.toUpperCase() === codigo))
      return mal(`Ya existe un equipo con el código ${codigo}`);
    poner({ equipos: estado.equipos.map((x) => (x.id === q.id ? { ...q, codigo } : x)) });
    return { ok: true };
  },
  cambiarEstadoEquipo: (id: number, nuevo: EstadoEquipo): Resultado => {
    poner({ equipos: estado.equipos.map((x) => (x.id === id ? { ...x, estado: nuevo } : x)) });
    return { ok: true };
  },
  registrarBitacora: (d: Omit<BitacoraEquipo, 'id'>): Resultado => {
    if (d.lecturaFinal < d.lecturaInicial) return mal('La lectura final no puede ser menor que la inicial');
    poner({ bitacora: [...estado.bitacora, { ...d, id: sigId(estado.bitacora) }] });
    return { ok: true };
  },
  guardarTarea: (d: Omit<PlanTarea, 'id'> & { id?: number }): Resultado => {
    if (!d.nombre.trim()) return mal('Escribe el nombre de la tarea');
    if (d.cadaValor == null && d.cadaDias == null) return mal('Indica cada cuánto se repite (horas/km o días)');
    poner({ planTareas: upsert(estado.planTareas, d as PlanTarea).lista });
    return { ok: true };
  },
  alternarTarea: (id: number): Resultado => {
    poner({ planTareas: estado.planTareas.map((t) => (t.id === id ? { ...t, activo: !t.activo } : t)) });
    return { ok: true };
  },
  registrarMantenimiento: (
    d: Omit<MantenimientoEquipo, 'id' | 'salidaId'> & { depositoId: number | null },
  ): Resultado => {
    if (!d.descripcion.trim() && !d.tareaIds.length) return mal('Describe el trabajo o marca las tareas hechas');
    const { depositoId, ...datos } = d;
    let salidaId: number | null = null;
    if (datos.insumos.length) {
      if (!depositoId) return mal('Elige de qué depósito salen los insumos');
      const r = accionesDemo.registrarSalida({
        depositoId,
        fecha: datos.fecha,
        responsableId: null,
        entregadoA: '',
        personaId: null,
        destino: 'equipo',
        nota: '',
        equipoId: datos.equipoId,
        loteId: null,
        labor: 'Mantenimiento',
        items: datos.insumos.map((l) => ({ itemId: l.itemId, cantidad: l.cantidad, devuelto: 0 })),
      });
      if (!r.ok) return r;
      salidaId = r.id ?? null;
    }
    poner({ mantenimientos: [...estado.mantenimientos, { ...datos, id: sigId(estado.mantenimientos), salidaId }] });
    return { ok: true };
  },

  crearSolicitud: (d: DatosSolicitud & { solicitanteId?: number; solicitante?: string }): Resultado => {
    const q = estado.equipos.find((x) => x.id === d.equipoId);
    if (!q) return mal('Elige el equipo');
    if (q.estado === 'baja') return mal('El equipo está dado de baja');
    if (!d.descripcion.trim()) return mal('Describe qué necesita el equipo');
    if (d.montoEstimado < 0) return mal('El monto no puede ser negativo');
    for (const tid of d.tareaIds) {
      const abierta = solicitudAbiertaDeTarea(estado, tid);
      if (abierta)
        return mal(
          `La tarea "${estado.planTareas.find((t) => t.id === tid)?.nombre ?? ''}" ya tiene una solicitud abierta (${abierta.numero})`,
        );
    }
    const id = sigId(estado.solicitudes);
    const nueva: SolicitudMant = {
      id,
      numero: numero('SM', estado.solicitudes),
      equipoId: q.id,
      propiedadId: q.propiedadId,
      solicitanteId: d.solicitanteId ?? 0,
      solicitante: d.solicitante ?? 'Yo',
      fecha: hoyISO(),
      tipo: d.tipo,
      urgencia: d.urgencia,
      lectura: d.lectura,
      descripcion: d.descripcion.trim(),
      tallerId: d.tallerId,
      equipo: q.nombre,
      equipoCodigo: q.codigo,
      medidor: q.tipoMedidor,
      propiedad: estado.propiedades.find((x) => x.id === q.propiedadId)?.nombre ?? '',
      taller: estado.talleres.find((t) => t.id === d.tallerId)?.nombre ?? '',
      tareas: d.tareaIds.map((id) => estado.planTareas.find((t) => t.id === id)?.nombre).filter(Boolean) as string[],
      montoEstimado: d.montoEstimado,
      montoAprobado: null,
      estado: 'enviada',
      revisadoPor: '',
      motivo: '',
      sinAprobacionPrevia: false,
      mantenimientoId: null,
      tareaIds: d.tareaIds,
      eventos: [{ estado: 'enviada', usuario: d.solicitante ?? 'Yo', nota: '', cuando: `${hoyISO()} 08:00` }],
    };
    poner({ solicitudes: [...estado.solicitudes, nueva] });
    return { ok: true, id };
  },
  cancelarSolicitud: (id: number): Resultado => {
    const s = estado.solicitudes.find((x) => x.id === id);
    if (!s) return mal('La solicitud no existe');
    if (!['enviada', 'observada'].includes(s.estado))
      return mal('Solo se puede cancelar una solicitud enviada u observada');
    poner({
      solicitudes: estado.solicitudes.map((x) =>
        x.id === id
          ? {
              ...x,
              estado: 'cancelada',
              eventos: [
                ...x.eventos,
                { estado: 'cancelada', usuario: x.solicitante, nota: '', cuando: `${hoyISO()} 08:00` },
              ],
            }
          : x,
      ),
    });
    return { ok: true };
  },

  reenviarSolicitud: (id: number, nota: string, usuario = 'Yo'): Resultado => {
    const s = estado.solicitudes.find((x) => x.id === id);
    if (!s) return mal('La solicitud no existe');
    if (s.estado !== 'observada') return mal('Solo se puede reenviar una solicitud observada');
    poner({
      solicitudes: estado.solicitudes.map((x) =>
        x.id === id
          ? {
              ...x,
              estado: 'enviada',
              eventos: [...x.eventos, { estado: 'enviada', usuario, nota: nota.trim(), cuando: `${hoyISO()} 08:00` }],
            }
          : x,
      ),
    });
    return { ok: true };
  },
  resolverSolicitud: (
    id: number,
    d: {
      accion: 'aprobar' | 'observar' | 'rechazar';
      motivo?: string;
      montoAprobado?: number | null;
      usuario?: string;
    },
  ): Resultado => {
    const s = estado.solicitudes.find((x) => x.id === id);
    if (!s) return mal('La solicitud no existe');
    if (s.estado !== 'enviada') return mal('La solicitud ya no está pendiente de revisión');
    const motivo = (d.motivo ?? '').trim();
    if (d.accion !== 'aprobar' && !motivo)
      return mal(d.accion === 'observar' ? 'Escribe la observación' : 'Escribe el motivo');
    const nuevo = d.accion === 'aprobar' ? 'aprobada' : d.accion === 'observar' ? 'observada' : 'rechazada';
    const usuario = d.usuario ?? 'Contabilidad';
    poner({
      solicitudes: estado.solicitudes.map((x) =>
        x.id === id
          ? {
              ...x,
              estado: nuevo,
              motivo,
              revisadoPor: usuario,
              montoAprobado: d.accion === 'aprobar' ? (d.montoAprobado ?? x.montoEstimado) : null,
              eventos: [...x.eventos, { estado: nuevo, usuario, nota: motivo, cuando: `${hoyISO()} 08:00` }],
            }
          : x,
      ),
    });
    return { ok: true };
  },

  registrarCarga: (d: Omit<CargaCombustible, 'id'>): Resultado => {
    if (d.litros <= 0) return mal('Los litros deben ser mayores que cero');
    if (!d.operadorId) return mal('Elige el operador que carga el combustible');
    const disp = stockDe(calcularStock(estado), d.depositoId, d.itemId);
    if (d.litros > disp) return mal(`El tanque solo tiene ${disp} L`);
    const q = estado.equipos.find((x) => x.id === d.equipoId);
    if (q && d.lectura < lecturaActual(estado, q))
      return mal(`La lectura no puede ser menor que la actual (${lecturaActual(estado, q)})`);
    poner({ cargas: [...estado.cargas, { ...d, id: sigId(estado.cargas) }] });
    return { ok: true };
  },

  guardarLote: (d: Omit<Lote, 'id' | 'padreId'> & { id?: number }): Resultado => {
    const codigo = d.codigo.trim().toUpperCase().replace(/\s+/g, ' ');
    if (!codigo) return mal('Escribe el código del lote');
    if (!/^[A-Z0-9][A-Z0-9 ._/-]*$/.test(codigo))
      return mal('El código solo puede tener letras, números y los signos - _ . /');
    const previo = d.id != null ? estado.lotes.find((l) => l.id === d.id) : undefined;
    const propiedadId = previo?.propiedadId ?? d.propiedadId;
    if (estado.lotes.some((l) => l.propiedadId === propiedadId && l.codigo === codigo && l.id !== d.id))
      return mal(`Ya existe un lote con el código ${codigo} en esta propiedad`);
    const sup = Number(d.superficieHa) || 0;
    if (previo?.padreId != null) {
      const madre = estado.lotes.find((l) => l.id === previo.padreId);
      const otros = estado.lotes
        .filter((l) => l.padreId === previo.padreId && l.id !== previo.id)
        .reduce((s, l) => s + l.superficieHa, 0);
      if (madre && otros + sup > madre.superficieHa + 0.005)
        return mal(`Los sublotes suman ${otros + sup} ha y el lote ${madre.codigo} tiene ${madre.superficieHa} ha`);
    } else if (previo) {
      const hijos = estado.lotes.filter((l) => l.padreId === previo.id).reduce((s, l) => s + l.superficieHa, 0);
      if (hijos > sup + 0.005) return mal(`Los sublotes suman ${hijos} ha y el lote ${codigo} tendría ${sup} ha`);
    }
    const r = upsert(estado.lotes, {
      ...d,
      propiedadId,
      codigo,
      nombre: d.nombre?.trim() || codigo,
      padreId: previo?.padreId ?? null,
    } as Lote);
    poner({ lotes: r.lista });
    return { ok: true, id: r.id };
  },
  dividirLote: (d: { loteId: number; partes: { codigo: string; superficieHa: number }[] }): Resultado => {
    const madre = estado.lotes.find((l) => l.id === d.loteId);
    if (!madre) return mal('El lote no existe');
    if (madre.padreId != null) return mal('Un sublote no se puede dividir más');
    if (!d.partes.length || d.partes.length > 10) return mal('Indica de 1 a 10 sublotes');
    let suma = estado.lotes.filter((l) => l.padreId === madre.id).reduce((s, l) => s + l.superficieHa, 0);
    const vistos = new Set<string>();
    let lista = estado.lotes;
    let lc = estado.lotesCampana;
    const abiertas = new Set(estado.campanas.filter((c) => c.estado === 'abierta').map((c) => c.id));
    for (const q of d.partes) {
      const codigo = q.codigo.trim().toUpperCase().replace(/\s+/g, ' ');
      if (!codigo) return mal('Escribe el código de cada sublote');
      if (!/^[A-Z0-9][A-Z0-9 ._/-]*$/.test(codigo))
        return mal('El código solo puede tener letras, números y los signos - _ . /');
      if (vistos.has(codigo)) return mal(`El código ${codigo} está repetido`);
      vistos.add(codigo);
      if (estado.lotes.some((l) => l.propiedadId === madre.propiedadId && l.codigo === codigo))
        return mal(`Ya existe un lote con el código ${codigo} en esta propiedad`);
      const sup = Number(q.superficieHa);
      if (!(sup > 0)) return mal(`La superficie de ${codigo} debe ser mayor que cero`);
      suma += sup;
      const nuevoId = sigId(lista);
      lista = [
        ...lista,
        {
          id: nuevoId,
          propiedadId: madre.propiedadId,
          codigo,
          nombre: codigo,
          superficieHa: sup,
          usoId: madre.usoId,
          activo: true,
          padreId: madre.id,
        },
      ];
      estado.lotesCampana
        .filter((x) => x.loteId === madre.id && abiertas.has(x.campanaId))
        .forEach((x) => {
          lc = [...lc, { ...x, id: sigId(lc), loteId: nuevoId }];
        });
    }
    if (suma > madre.superficieHa + 0.005)
      return mal(
        `Los sublotes suman ${Math.round(suma * 100) / 100} ha y el lote ${madre.codigo} tiene ${madre.superficieHa} ha`,
      );
    poner({ lotes: lista, lotesCampana: lc });
    return { ok: true, id: madre.id };
  },
  guardarCampana: (d: Omit<Campana, 'id' | 'estado'>): Resultado => {
    if (!d.nombre.trim()) return mal('Escribe el nombre de la campaña');
    if (d.fin && d.fin < d.inicio) return mal('El fin no puede ser antes del inicio');
    if (estado.campanas.some((c) => c.nombre.trim().toLowerCase() === d.nombre.trim().toLowerCase()))
      return mal(`Ya existe la campaña ${d.nombre.trim()}`);
    poner({ campanas: [...estado.campanas, { ...d, id: sigId(estado.campanas), estado: 'abierta' }] });
    return { ok: true };
  },
  cerrarCampana: (id: number): Resultado => {
    poner({
      campanas: estado.campanas.map((c) => (c.id === id ? { ...c, estado: 'cerrada', fin: c.fin ?? hoyISO() } : c)),
    });
    return { ok: true };
  },
  guardarLoteCampana: (d: Omit<LoteCampana, 'id'>): Resultado => {
    if (!d.cultivoId) return mal('Elige el cultivo');
    if (estado.lotes.some((l) => l.padreId === d.loteId))
      return mal('Este lote está dividido: asigna el cultivo a cada sublote');
    const previo = estado.lotesCampana.find((x) => x.loteId === d.loteId && x.campanaId === d.campanaId);
    poner({
      lotesCampana: previo
        ? estado.lotesCampana.map((x) => (x === previo ? { ...previo, ...d } : x))
        : [...estado.lotesCampana, { ...d, id: sigId(estado.lotesCampana) }],
    });
    return { ok: true };
  },
};
