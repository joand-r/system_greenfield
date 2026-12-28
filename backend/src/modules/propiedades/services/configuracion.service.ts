import { Injectable } from '@nestjs/common';
import { arreglo, entero, mal, texto } from '../domain/validadores';
import { LISTAS } from '../domain/constantes';
import { PropiedadesContexto, Usuario } from './contexto.service';
import { ListasRepository } from '../repositories/listas.repository';
import { PersonasRepository } from '../repositories/personas.repository';
import type {
  CrearValorDto,
  RenombrarValorDto,
  GuardarPersonalPropiedadDto,
  GuardarPersonaDto,
} from '../dto/configuracion.dto';

@Injectable()
export class ConfiguracionService {
  constructor(
    private readonly ctx: PropiedadesContexto,
    private readonly listas: ListasRepository,
    private readonly personas: PersonasRepository,
  ) {}

  crearValor(u: Usuario, d: CrearValorDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const lista = String(d?.lista ?? '');
      if (!LISTAS.includes(lista)) mal('La lista no es válida');
      const nombre = texto(d?.nombre, 'El nombre', { max: 80, requerido: true }) as string;
      const ya = await this.listas.buscarPorNombre(x.c, lista, nombre);
      if (ya.rows[0]) mal('Ese valor ya existe en la lista');
      const r = await this.listas.insertar(x.c, lista, nombre);
      await this.ctx.audCrear(x, 'listas_valores_unicos', r.rows[0].id);
      return { ok: true, id: r.rows[0].id };
    });
  }

  renombrarValor(u: Usuario, id: number, d: RenombrarValorDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const v = await this.ctx.fila(this.listas.porId(x.c, id), 'El valor no existe');
      if (v.sistema) mal('Es un valor del sistema: no se renombra');
      const nombre = texto(d?.nombre, 'El nombre', { max: 80, requerido: true }) as string;
      const ya = await this.listas.buscarOtroPorNombre(x.c, v.lista, nombre, id);
      if (ya.rows[0]) mal('Ese valor ya existe en la lista');
      const antes = await this.ctx.foto(x, 'listas_valores_unicos', id);
      await this.listas.renombrar(x.c, nombre, id);
      await this.ctx.audCambio(x, 'listas_valores_unicos', id, antes);
      return { ok: true };
    });
  }

  alternarValor(u: Usuario, id: number, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const v = await this.ctx.fila(this.listas.estadoDeSistema(x.c, id), 'El valor no existe');
      if (v.sistema) mal('Es un valor del sistema: no se desactiva');
      const antes = await this.ctx.foto(x, 'listas_valores_unicos', id);
      await this.listas.alternarActivo(x.c, id);
      await this.ctx.audCambio(x, 'listas_valores_unicos', id, antes);
      return { ok: true };
    });
  }

  guardarPersonalPropiedad(u: Usuario, propiedadId: number, d: GuardarPersonalPropiedadDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      await this.ctx.fila(this.personas.propiedadExiste(x.c, propiedadId), 'La propiedad no existe');
      const ids: number[] = [
        ...new Set<number>(
          arreglo(d?.personalIds, 'el personal', true).map((n: unknown) => entero(n, 'La persona') as number),
        ),
      ];
      const antes = await this.ctx.foto(x, 'lugar_personal', propiedadId);
      await this.personas.quitarPersonalDePropiedad(x.c, propiedadId);
      for (const p of ids) await this.personas.asignarPersonalAPropiedad(x.c, propiedadId, p);
      await this.ctx.audCambio(x, 'lugar_personal', propiedadId, antes);
      return { ok: true };
    });
  }

  guardarPersona(u: Usuario, d: GuardarPersonaDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const id = entero(d?.id, 'La persona', true);
      const tipo = String(d?.tipo ?? '');
      if (!['jornalero', 'operador', 'externo'].includes(tipo)) mal('Elige si es jornalero, operador o externo');
      const nombre = texto(d?.nombre, 'El nombre', { max: 80, requerido: true }) as string;
      const ci = (texto(d?.ci, 'El CI', { max: 20, requerido: true }) as string).toUpperCase().replace(/\s+/g, ' ');
      if (!/^[0-9A-Z][0-9A-Z .-]*$/.test(ci)) mal('El CI solo puede tener letras, números, espacios y guiones');
      let lugarId: number | null = null;
      if (tipo !== 'externo') {
        lugarId = entero(d?.propiedadId, 'La propiedad') as number;
        await this.ctx.fila(this.personas.propiedadExiste(x.c, lugarId), 'La propiedad no existe');
        this.ctx.enAlcance(x, lugarId);
      }
      if (id) {
        const f = await this.ctx.fila(this.personas.lugarDePersona(x.c, id), 'La persona no existe');
        if (f.l != null) this.ctx.enAlcance(x, f.l);
      }
      const repetido = await this.personas.buscarPorCi(x.c, ci, id);
      if (repetido.rows[0]) mal(`Ya existe una persona con el CI ${ci} (${repetido.rows[0].nombre})`);
      if (id) {
        const antes = await this.ctx.foto(x, 'prop_persona', id);
        await this.personas.actualizarPersona(x.c, tipo, nombre, ci, lugarId, id);
        await this.ctx.audCambio(x, 'prop_persona', id, antes);
        return { ok: true, id };
      }
      const r = await this.personas.insertarPersona(x.c, tipo, nombre, ci, lugarId);
      await this.ctx.audCrear(x, 'prop_persona', r.rows[0].id);
      return { ok: true, id: r.rows[0].id as number };
    });
  }

  alternarPersona(u: Usuario, id: number, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const f = await this.ctx.fila(this.personas.lugarYEstadoDePersona(x.c, id), 'La persona no existe');
      if (f.l != null) this.ctx.enAlcance(x, f.l);
      const antes = await this.ctx.foto(x, 'prop_persona', id);
      await this.personas.alternarActivoPersona(x.c, id);
      await this.ctx.audCambio(x, 'prop_persona', id, antes);
      return { ok: true };
    });
  }
}
