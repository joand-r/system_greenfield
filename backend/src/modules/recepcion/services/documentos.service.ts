import { BadRequestException, Injectable } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';
import { AuditoriaService } from '@/database/auditoria.service';
import { entero, fecha, hoyBolivia, mal, texto } from '../../propiedades/domain/validadores';
import { esFechaIso, restarDias } from '../domain/fechas';
import { DocumentosRepository, NuevoDocumento } from '../repositories/documentos.repository';
import type { CrearDocumentoDto } from '../dto/documentos.dto';

type Usuario = { id: number };

const MAX_ADJUNTOS = 5;
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const URL_ARCHIVO = /^https:\/\/res\.cloudinary\.com\/[^\s]+$/;

const horaBolivia = (): string =>
  new Date().toLocaleTimeString('en-GB', { timeZone: 'America/La_Paz', hour: '2-digit', minute: '2-digit' });

export interface FiltroDocumentos {
  desde?: string;
  hasta?: string;
  direccion?: string;
  q?: string;
  pagina?: number;
  porPagina?: number;
}

@Injectable()
export class DocumentosService {
  constructor(
    private readonly db: DatabaseService,
    private readonly auditoria: AuditoriaService,
    private readonly repo: DocumentosRepository,
  ) {}

  async listar(f: FiltroDocumentos) {
    const hasta = esFechaIso(f.hasta) ? f.hasta : hoyBolivia();
    const desde = esFechaIso(f.desde) ? f.desde : restarDias(hasta, 29);
    const porPagina = Math.min(Math.max(Math.floor(f.porPagina ?? 25), 1), 100);
    const pagina = Math.max(Math.floor(f.pagina ?? 1), 1);
    const { cuenta, filas } = await this.repo.buscar({
      desde,
      hasta,
      direccion: f.direccion,
      q: f.q,
      porPagina,
      pagina,
    });
    const adjuntos = await this.adjuntosDe(filas.map((r) => r.id));
    return {
      desde,
      hasta,
      pagina,
      porPagina,
      ...cuenta,
      filas: filas.map((r) => ({ ...r, adjuntos: adjuntos.get(r.id) ?? [] })),
    };
  }

  async opciones() {
    return { personal: await this.repo.personalActivo() };
  }

  async crear(u: Usuario, d: CrearDocumentoDto, ip?: string | null) {
    const direccion =
      d?.direccion === 'recibido' || d?.direccion === 'enviado'
        ? d.direccion
        : mal('Elige si el documento se envió o se recibió');
    const dia = fecha(d?.fecha ?? hoyBolivia(), 'La fecha') as string;
    if (dia > hoyBolivia()) mal('La fecha no puede ser futura');
    const hora = d?.hora ? (HORA.test(String(d.hora)) ? String(d.hora) : mal('La hora no es válida')) : horaBolivia();
    const enviado = direccion === 'enviado';
    const v: NuevoDocumento = {
      direccion,
      fecha: dia,
      hora,
      ubicacion: enviado
        ? (texto(d?.ubicacion, 'La ubicación de envío', { max: 200, requerido: true }) as string)
        : null,
      destinatario: enviado
        ? (texto(d?.destinatario, 'El nombre de a quién va dirigido', { max: 120, requerido: true }) as string)
        : null,
      remitente: enviado
        ? null
        : (texto(d?.remitente, 'El nombre o la empresa que lo envió', { max: 120, requerido: true }) as string),
      recibidoPorId: enviado ? null : (entero(d?.recibidoPorId, 'Quién lo recibió') as number),
      dirigidoAId: enviado ? null : (entero(d?.dirigidoAId, 'Para quién va dirigido') as number),
    };
    const urls: string[] = Array.isArray(d?.adjuntos) ? d.adjuntos : [];
    if (urls.length > MAX_ADJUNTOS) mal(`Máximo ${MAX_ADJUNTOS} archivos por documento`);
    for (const url of urls)
      if (typeof url !== 'string' || url.length > 500 || !URL_ARCHIVO.test(url))
        mal('Un archivo no es válido: súbelo de nuevo');

    return this.db.transaccion(async (c) => {
      if (v.recibidoPorId && !(await this.repo.existePersonal(c, v.recibidoPorId)))
        throw new BadRequestException('La persona que lo recibió no existe');
      if (v.dirigidoAId && !(await this.repo.existePersonal(c, v.dirigidoAId)))
        throw new BadRequestException('La persona a quien va dirigido no existe');
      const id = await this.repo.insertar(c, v, u.id);
      for (const url of urls) await this.repo.insertarAdjunto(c, id, url);
      await this.auditoria.registrar(c, {
        usuario_id: u.id,
        accion: 'CREAR',
        tabla_afectada: 'rec_documento',
        registro_id: id,
        datos_nuevos: { ...v, archivos: urls.length },
        ip_usuario: ip ?? null,
        detalle: enviado
          ? `Registró un documento enviado a ${v.destinatario}`
          : `Registró un documento recibido de ${v.remitente}`,
      });
      return { id };
    });
  }

  private async adjuntosDe(ids: number[]): Promise<Map<number, string[]>> {
    const mapa = new Map<number, string[]>();
    if (!ids.length) return mapa;
    for (const x of await this.repo.adjuntosDe(ids)) mapa.set(x.doc, [...(mapa.get(x.doc) ?? []), x.url]);
    return mapa;
  }
}
