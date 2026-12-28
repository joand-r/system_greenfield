import type { Fila } from '@/database/fila';
import { Injectable } from '@nestjs/common';
import { decimal, entero, fecha, hoyBolivia, lineas, mal, texto } from '../domain/validadores';
import { NOMBRE_TANQUE, MOTIVO_INCIDENTE } from '../domain/constantes';
import { PropiedadesContexto, Ctx, Usuario } from './contexto.service';
import { ListasRepository } from '../repositories/listas.repository';
import { PersonasRepository } from '../repositories/personas.repository';
import { InventarioRepository } from '../repositories/inventario.repository';
import type {
  GuardarDepositoDto,
  GuardarItemDto,
  RegistrarEntradaDto,
  CrearSalidaDto,
  RegistrarSalidaDto,
  AnularSalidaDto,
  DevolverItemDto,
  RegistrarTraspasoDto,
  RegistrarAjusteDto,
  RegistrarIncidenteDto,
  AbrirConteoDto,
  AnotarConteoDto,
} from '../dto/inventario.dto';

@Injectable()
export class InventarioService {
  constructor(
    private readonly ctx: PropiedadesContexto,
    private readonly listas: ListasRepository,
    private readonly personas: PersonasRepository,
    private readonly inventario: InventarioRepository,
  ) {}

  guardarDeposito(u: Usuario, d: GuardarDepositoDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const nombre = texto(d?.nombre, 'El nombre del depósito', { max: 80, requerido: true }) as string;
      const tipoId = (await this.ctx.valorLista(x, entero(d?.tipoId, 'El tipo'), 'tipo_deposito', 'El tipo')) as number;
      const tipo = await this.ctx.fila(this.listas.nombreDeValor(x.c, tipoId), 'El tipo no existe');
      const capacidad =
        tipo.nombre === NOMBRE_TANQUE
          ? (decimal(d?.capacidadL, 'La capacidad del tanque', { mayorQueCero: true }) as number)
          : null;
      const responsable = entero(d?.responsableId, 'El responsable', true);
      const activo = d?.activo !== false;

      if (d?.id) {
        const id = entero(d.id, 'El depósito') as number;
        await this.ctx.lugarDeDeposito(x, id);
        const antes = await this.ctx.foto(x, 'prop_deposito', id);
        await this.inventario.actualizarDeposito(x.c, nombre, tipoId, responsable, capacidad, activo, id);
        await this.ctx.audCambio(x, 'prop_deposito', id, antes);
        return { ok: true, id };
      }
      const lugarId = entero(d?.propiedadId, 'La propiedad') as number;
      this.ctx.enAlcance(x, lugarId);
      const lugar = await this.ctx.fila(this.personas.inicialDeLugar(x.c, lugarId), 'La propiedad no existe');
      const sig = await this.inventario.siguienteNumeroDeDeposito(x.c, lugarId);
      const codigo = `DEP-${lugar.inicial}${sig.rows[0].n}`;
      const r = await this.inventario.insertarDeposito(
        x.c,
        lugarId,
        codigo,
        nombre,
        tipoId,
        responsable,
        capacidad,
        activo,
      );
      await this.ctx.audCrear(x, 'prop_deposito', r.rows[0].id);
      return { ok: true, id: r.rows[0].id };
    });
  }

  guardarItem(u: Usuario, d: GuardarItemDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const nombre = texto(d?.nombre, 'El nombre del ítem', { max: 120, requerido: true }) as string;
      const clase =
        d?.clase === 'herramienta'
          ? 'herramienta'
          : d?.clase === 'consumible'
            ? 'consumible'
            : (mal('Elige si es consumible o herramienta') as never);
      const categoriaId = (await this.ctx.valorLista(
        x,
        entero(d?.categoriaId, 'La categoría'),
        clase === 'consumible' ? 'cat_consumible' : 'cat_herramienta',
        'La categoría',
      )) as number;
      const unidadId = (await this.ctx.valorLista(
        x,
        entero(d?.unidadId, 'La unidad'),
        'unidad_medida',
        'La unidad',
      )) as number;
      const minimo = decimal(d?.stockMinimo ?? 0, 'El stock mínimo', { min: 0 }) as number;
      const habitual = entero(d?.depositoHabitualId, 'El depósito habitual', true);
      if (habitual) await this.ctx.lugarDeDeposito(x, habitual);
      const ubicacion = texto(d?.ubicacion, 'La ubicación', { max: 80 });
      const descripcion = texto(d?.descripcion, 'La descripción', { max: 1000 });
      const foto = texto(d?.fotoUrl, 'La foto', { max: 500 });
      const activo = d?.activo !== false;
      const id0 = d?.id ? (entero(d.id, 'El ítem') as number) : null;

      const dup = await this.inventario.buscarItemPorNombre(x.c, nombre, id0);
      if (dup.rows[0]) mal('Ya existe un ítem con ese nombre');

      let id: number;
      let antes: Fila | null = null;
      if (id0) {
        await this.ctx.fila(this.inventario.itemExiste(x.c, id0), 'El ítem no existe');
        id = id0;
        antes = await this.ctx.foto(x, 'prop_item', id0);
        await this.inventario.actualizarItem(
          x.c,
          nombre,
          clase,
          categoriaId,
          unidadId,
          minimo,
          habitual,
          ubicacion,
          descripcion,
          foto,
          activo,
          id,
        );
      } else {
        const sig = await this.inventario.siguienteNumeroDeItem(x.c);
        const r = await this.inventario.insertarItem(
          x.c,
          `IT-${String(sig.rows[0].n).padStart(4, '0')}`,
          nombre,
          clase,
          categoriaId,
          unidadId,
          minimo,
          habitual,
          ubicacion,
          descripcion,
          foto,
          activo,
        );
        id = r.rows[0].id;
      }

      await this.inventario.quitarEnvaseDeItem(x.c, id);
      if (clase === 'consumible' && d?.envase) {
        const unidadCompra = (await this.ctx.valorLista(
          x,
          entero(d.envase.unidadCompraId, 'La unidad de compra'),
          'unidad_compra',
          'La unidad de compra',
        )) as number;
        const contenido = decimal(d.envase.contenido, 'El contenido del envase', { mayorQueCero: true }) as number;
        await this.inventario.insertarEnvaseDeItem(x.c, id, unidadCompra, contenido, !!d.envase.seguirEnvases);
      }
      await this.inventario.quitarCompatibilidadPorClase(x.c, id);
      await this.inventario.quitarCompatibilidadPorEquipo(x.c, id);
      if (d?.compat) {
        for (const c of new Set<number>(
          (d.compat.claseIds ?? []).map((n: unknown) => entero(n, 'La clase') as number),
        )) {
          await this.ctx.valorLista(x, c, 'clase_equipo', 'La clase');
          await this.inventario.insertarCompatibilidadPorClase(x.c, id, c);
        }
        for (const e of new Set<number>(
          (d.compat.equipoIds ?? []).map((n: unknown) => entero(n, 'El equipo') as number),
        )) {
          await this.inventario.insertarCompatibilidadPorEquipo(x.c, id, e);
        }
      }
      if (id0) await this.ctx.audCambio(x, 'prop_item', id, antes);
      else await this.ctx.audCrear(x, 'prop_item', id);
      return { ok: true, id };
    });
  }

  registrarEntrada(u: Usuario, d: RegistrarEntradaDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const depositoId = entero(d?.depositoId, 'El depósito') as number;
      await this.ctx.lugarDeDeposito(x, depositoId);
      const items = lineas(d?.items, 'la entrada');
      const credito = d?.condicion === 'credito';
      const vence = credito ? fecha(d?.vence, 'La fecha de vencimiento', true) : null;
      const proveedor = entero(d?.proveedorId, 'El proveedor', true);
      const r = await this.inventario.insertarEntrada(
        x.c,
        depositoId,
        proveedor,
        fecha(d?.fecha, 'La fecha'),
        texto(d?.nroDocumento, 'El nro. de documento', { max: 40 }),
        credito ? 'credito' : 'contado',
        credito ? !!d?.pagada : true,
        vence,
        x.userId,
      );
      const id = r.rows[0].id;
      for (const l of items) {
        const costo = decimal(l.costoUnit ?? 0, 'El costo', { min: 0 }) as number;
        await this.inventario.insertarLineaDeEntrada(x.c, id, l.itemId, l.cantidad, costo);
      }
      await this.ctx.audCrear(x, 'prop_entrada', id);
      return { ok: true, id };
    });
  }

  marcarEntradaPagada(u: Usuario, id: number, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const e = await this.ctx.fila(this.inventario.depositoDeEntrada(x.c, id), 'La entrada no existe');
      await this.ctx.lugarDeDeposito(x, e.d);
      const antes = await this.ctx.foto(x, 'prop_entrada', id);
      await this.inventario.marcarEntradaPagada(x.c, id);
      await this.ctx.audCambio(x, 'prop_entrada', id, antes);
      return { ok: true };
    });
  }

  async crearSalida(x: Ctx, d: CrearSalidaDto): Promise<number> {
    const depositoId = entero(d?.depositoId, 'El depósito') as number;
    const lugarId = await this.ctx.lugarDeDeposito(x, depositoId);
    const items = lineas(d?.items, 'la salida');
    for (const l of items) {
      const disp = await this.ctx.stock(x, depositoId, l.itemId);
      if (l.cantidad > disp)
        mal(`No hay stock suficiente de ${await this.ctx.nombreItem(x, l.itemId)} (disponible: ${disp})`);
    }
    let equipoId = entero(d?.equipoId, 'El equipo', true);
    let destino: 'equipo' | 'campamento' | null = null;
    let nota: string | null = null;
    if (d?.destino === 'equipo') {
      if (!equipoId) mal('Elige el equipo al que va la salida');
      destino = 'equipo';
    } else if (d?.destino === 'campamento') {
      destino = 'campamento';
      equipoId = null;
      nota = texto(d?.nota, 'La nota', { max: 200 });
    } else if (d?.destino !== undefined && d?.destino !== null && d?.destino !== '') {
      mal('El destino no es válido');
    } else if (equipoId) {
      destino = 'equipo';
    }
    if (equipoId) await this.ctx.lugarDeEquipo(x, equipoId);
    const responsableId = entero(d?.responsableId, 'El responsable', true);
    let entregadoA = texto(d?.entregadoA, 'Entregado a', { max: 80 });
    if (!entregadoA && responsableId)
      entregadoA = (await this.personas.nombreDePersonal(x.c, responsableId)).rows[0]?.nombre ?? null;
    let personaId = entero(d?.personaId, 'La persona', true);
    if (personaId) {
      const r = await this.ctx.fila(this.personas.nombreYLugarDePersona(x.c, personaId), 'La persona no existe');
      if (r.l != null && r.l !== lugarId) mal('Esa persona no es del personal de la propiedad del depósito');
      entregadoA = r.nombre;
    } else if (entregadoA) {
      personaId = (await this.personas.buscarPersonaPorNombre(x.c, lugarId, entregadoA)).rows[0]?.id ?? null;
    }
    const r = await this.inventario.insertarSalida(
      x.c,
      depositoId,
      fecha(d?.fecha, 'La fecha'),
      responsableId,
      entregadoA,
      personaId,
      destino,
      nota,
      equipoId,
      entero(d?.loteId, 'El lote', true),
      texto(d?.labor, 'La labor', { max: 80 }),
      x.userId,
    );
    for (const l of items) await this.inventario.insertarLineaDeSalida(x.c, r.rows[0].id, l.itemId, l.cantidad);
    await this.ctx.audCrear(x, 'prop_salida', r.rows[0].id);
    return r.rows[0].id;
  }

  registrarSalida(u: Usuario, d: RegistrarSalidaDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => ({ ok: true, id: await this.crearSalida(x, d) }));
  }

  anularSalida(u: Usuario, id: number, d: AnularSalidaDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const s = await this.ctx.fila(this.inventario.depositoYEstadoDeSalida(x.c, id), 'La salida no existe');
      await this.ctx.lugarDeDeposito(x, s.d);
      if (s.estado === 'anulada') mal('Esa salida ya está anulada');
      const motivo = texto(d?.motivo, 'El motivo de la anulación', { max: 500, requerido: true });
      const antes = await this.ctx.foto(x, 'prop_salida', id);
      await this.inventario.anularSalida(x.c, motivo, id);
      await this.ctx.audCambio(x, 'prop_salida', id, antes, 'ANULAR');
      return { ok: true };
    });
  }

  devolverItem(u: Usuario, id: number, d: DevolverItemDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const s = await this.ctx.fila(this.inventario.depositoYEstadoDeSalida(x.c, id), 'La salida no existe');
      await this.ctx.lugarDeDeposito(x, s.d);
      if (s.estado !== 'emitida') mal('Solo se puede devolver de una salida vigente');
      const itemId = entero(d?.itemId, 'El ítem') as number;
      const cantidad = decimal(d?.cantidad, 'La cantidad', { mayorQueCero: true }) as number;
      const l = await this.ctx.fila(
        this.inventario.cantidadYDevueltoDeLinea(x.c, id, itemId),
        'Ese ítem no está en la salida',
      );
      const resta = Math.round((l.c - l.dv) * 1000) / 1000;
      if (cantidad > resta) mal(`Solo se puede devolver hasta ${resta}`);
      await this.inventario.sumarDevuelto(x.c, cantidad, id, itemId);
      await this.ctx.aud(x, 'DEVOLVER', 'prop_salida', id, {
        Ítem: await this.ctx.nombreItem(x, itemId),
        'Cantidad devuelta': cantidad,
      });
      return { ok: true };
    });
  }

  registrarTraspaso(u: Usuario, d: RegistrarTraspasoDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const origen = entero(d?.origenId, 'El origen') as number;
      const destino = entero(d?.destinoId, 'El destino') as number;
      if (origen === destino) mal('El origen y el destino deben ser distintos');
      await this.ctx.lugarDeDeposito(x, origen);
      await this.ctx.lugarDeDeposito(x, destino);
      const items = lineas(d?.items, 'el traspaso');
      for (const l of items) {
        const disp = await this.ctx.stock(x, origen, l.itemId);
        if (l.cantidad > disp)
          mal(
            `No hay stock suficiente de ${await this.ctx.nombreItem(x, l.itemId)} en el origen (disponible: ${disp})`,
          );
      }
      const r = await this.inventario.insertarTraspaso(
        x.c,
        origen,
        destino,
        fecha(d?.fecha, 'La fecha'),
        texto(d?.nota, 'La nota', { max: 300 }),
        x.userId,
      );
      for (const l of items) await this.inventario.insertarLineaDeTraspaso(x.c, r.rows[0].id, l.itemId, l.cantidad);
      await this.ctx.audCrear(x, 'prop_traspaso', r.rows[0].id);
      return { ok: true, id: r.rows[0].id };
    });
  }

  private async crearAjuste(
    x: Ctx,
    depositoId: number,
    itemId: number,
    f: string,
    cantidad: number,
    motivoId: number,
    nota: string | null,
    conteoId: number | null,
  ) {
    const r = await this.inventario.insertarAjuste(
      x.c,
      depositoId,
      itemId,
      f,
      cantidad,
      motivoId,
      nota,
      conteoId,
      x.userId,
    );
    return r.rows[0].id as number;
  }

  registrarAjuste(u: Usuario, d: RegistrarAjusteDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const depositoId = entero(d?.depositoId, 'El depósito') as number;
      await this.ctx.lugarDeDeposito(x, depositoId);
      const itemId = entero(d?.itemId, 'El ítem') as number;
      const cantidad = decimal(d?.cantidad, 'La cantidad') as number;
      if (!cantidad) mal('La cantidad no puede ser cero');
      const motivoId = (await this.ctx.valorLista(
        x,
        entero(d?.motivoId, 'El motivo'),
        'motivo_ajuste',
        'El motivo',
      )) as number;
      const disp = await this.ctx.stock(x, depositoId, itemId);
      if (disp + cantidad < 0) mal(`El stock quedaría negativo (hay ${disp})`);
      const id = await this.crearAjuste(
        x,
        depositoId,
        itemId,
        fecha(d?.fecha ?? hoyBolivia(), 'La fecha') as string,
        cantidad,
        motivoId,
        texto(d?.nota, 'La nota', { max: 300 }),
        null,
      );
      await this.ctx.audCrear(x, 'prop_ajuste', id);
      return { ok: true, id };
    });
  }

  registrarIncidente(u: Usuario, d: RegistrarIncidenteDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const itemId = entero(d?.itemId, 'La herramienta') as number;
      const it = await this.ctx.fila(this.inventario.claseDeItem(x.c, itemId), 'El ítem no existe');
      if (it.clase !== 'herramienta') mal('El incidente es solo para herramientas');
      const depositoId = entero(d?.depositoId, 'El depósito') as number;
      await this.ctx.lugarDeDeposito(x, depositoId);
      const tipo = String(d?.tipo);
      if (!MOTIVO_INCIDENTE[tipo]) mal('Elige el tipo de incidente');
      const descripcion = texto(d?.descripcion, 'La descripción', { max: 300, requerido: true }) as string;
      const cantidad = decimal(d?.cantidad, 'La cantidad afectada', { mayorQueCero: true }) as number;
      const disp = await this.ctx.stock(x, depositoId, itemId);
      if (cantidad > disp) mal(`Solo hay ${disp} en ese depósito`);
      const f = fecha(d?.fecha, 'La fecha') as string;
      const ajusteId = await this.crearAjuste(
        x,
        depositoId,
        itemId,
        f,
        -cantidad,
        await this.ctx.motivo(x, MOTIVO_INCIDENTE[tipo]),
        `${MOTIVO_INCIDENTE[tipo]}: ${descripcion}`,
        null,
      );
      const costo = x.verCostos ? (decimal(d?.costo ?? 0, 'El costo', { min: 0 }) as number) : 0;
      const r = await this.inventario.insertarIncidente(
        x.c,
        itemId,
        depositoId,
        f,
        tipo,
        cantidad,
        costo,
        descripcion,
        ajusteId,
      );
      await this.ctx.audCrear(x, 'prop_incidente', r.rows[0].id);
      return { ok: true, id: r.rows[0].id };
    });
  }

  abrirConteo(u: Usuario, d: AbrirConteoDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const depositoId = entero(d?.depositoId, 'El depósito') as number;
      await this.ctx.lugarDeDeposito(x, depositoId);
      const ya = await this.inventario.conteoAbiertoDeDeposito(x.c, depositoId);
      if (ya.rows[0]) mal('Ese depósito ya tiene un conteo abierto');
      const r = await this.inventario.insertarConteo(x.c, depositoId, hoyBolivia(), x.userId);
      await this.inventario.cargarItemsDeConteo(x.c, r.rows[0].id, depositoId);
      await this.ctx.audCrear(x, 'prop_conteo', r.rows[0].id);
      return { ok: true, id: r.rows[0].id };
    });
  }

  anotarConteo(u: Usuario, id: number, d: AnotarConteoDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const c = await this.ctx.fila(this.inventario.depositoYEstadoDeConteo(x.c, id), 'El conteo no existe');
      await this.ctx.lugarDeDeposito(x, c.d);
      if (c.estado !== 'abierta') mal('Ese conteo ya está cerrado');
      const contado =
        d?.contado === null || d?.contado === undefined || d?.contado === ''
          ? null
          : (decimal(d.contado, 'Lo contado', { min: 0 }) as number);
      const itemConteo = entero(d?.itemId, 'El ítem') as number;
      const previo = (await this.inventario.contadoDeLinea(x.c, id, itemConteo)).rows[0]?.c ?? null;
      await this.inventario.anotarContado(x.c, contado, id, itemConteo);
      if (previo !== contado)
        await this.ctx.aud(
          x,
          'EDITAR',
          'prop_conteo',
          id,
          { Ítem: await this.ctx.nombreItem(x, itemConteo), Contado: contado },
          { Contado: previo },
        );
      return { ok: true };
    });
  }

  cerrarConteo(u: Usuario, id: number, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const c = await this.ctx.fila(this.inventario.depositoYEstadoDeConteo(x.c, id), 'El conteo no existe');
      await this.ctx.lugarDeDeposito(x, c.d);
      if (c.estado !== 'abierta') mal('Ese conteo ya está cerrado');
      const ls = (await this.inventario.lineasDeConteo(x.c, id)).rows;
      if (ls.some((l) => l.contado == null)) mal('Falta anotar lo contado de algunos ítems');
      const motivoId = await this.ctx.motivo(x, 'Error de conteo');
      const hoy = hoyBolivia();
      const ajustes: string[] = [];
      for (const l of ls) {
        const dif = Math.round((l.contado - l.sistema) * 1000) / 1000;
        if (dif !== 0) {
          await this.crearAjuste(x, c.d, l.item, hoy, dif, motivoId, 'Diferencia del conteo', id);
          ajustes.push(`${await this.ctx.nombreItem(x, l.item)}: ${dif > 0 ? '+' : ''}${dif}`);
        }
      }
      await this.inventario.cerrarConteo(x.c, id);
      await this.ctx.aud(
        x,
        'CERRAR',
        'prop_conteo',
        id,
        { Estado: 'cerrada', 'Ítems contados': ls.length, Ajustes: ajustes },
        { Estado: 'abierta' },
      );
      return { ok: true };
    });
  }
}
