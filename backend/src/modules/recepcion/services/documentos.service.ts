import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';
import { AuditoriaService } from '@/database/auditoria.service';
import { entero, fecha, hoyBolivia, mal, texto } from '../../propiedades/domain/validadores';
import { esFechaIso, restarDias } from '../domain/fechas';
import { entorno } from '@/config';
import { UploadService } from '../../upload/services/upload.service';
import { DocumentosRepository, NuevoDocumento } from '../repositories/documentos.repository';
import { CARPETA_DOCUMENTOS, leerReferencia, referenciaPrivada } from '../domain/archivos';
import type { CrearDocumentoDto } from '../dto/documentos.dto';

type Usuario = { id: number };

const MAX_ADJUNTOS = 5;
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_BASE64 = Math.ceil(6 * 1024 * 1024 * 1.37) + 100;
const VIGENCIA_ENLACE = 900;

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
    private readonly archivos: UploadService,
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
    const cuentas = await this.repo.contarAdjuntos(filas.map((r) => r.id));
    return {
      desde,
      hasta,
      pagina,
      porPagina,
      ...cuenta,
      filas: filas.map((r) => ({ ...r, archivos: cuentas.get(r.id) ?? 0 })),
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
      if (!leerReferencia(url, entorno.cloudinary.cloudName)) mal('Un archivo no es válido: súbelo de nuevo');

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

  async subirArchivo(archivo: unknown) {
    if (typeof archivo !== 'string' || !archivo) throw new BadRequestException('Elige el archivo');
    if (archivo.length > MAX_BASE64) throw new BadRequestException('El archivo es muy pesado (máximo 6 MB)');
    const { publicId, formato } = await this.archivos.subirArchivoPrivado(archivo, CARPETA_DOCUMENTOS);
    return { referencia: referenciaPrivada(publicId, formato) };
  }

  async archivosDe(u: Usuario, id: number, ip?: string | null) {
    const filas = await this.repo.adjuntosDe([id]);
    if (!filas.length && !(await this.repo.existe(id))) throw new NotFoundException('El documento no existe');
    const lista = filas.map((x) => {
      const ref = leerReferencia(x.url, entorno.cloudinary.cloudName);
      if (ref?.privado && ref.publicId && ref.formato)
        return {
          url: this.archivos.urlArchivoPrivado(ref.publicId, ref.formato, VIGENCIA_ENLACE),
          pdf: ref.formato === 'pdf',
        };
      return { url: x.url as string, pdf: ref?.formato === 'pdf' };
    });
    if (lista.length)
      await this.auditoria.registrar(this.db, {
        usuario_id: u.id,
        accion: 'CONSULTAR',
        tabla_afectada: 'rec_documento',
        registro_id: id,
        ip_usuario: ip ?? null,
        detalle: `Abrió los archivos del documento #${id}`,
      });
    return lista;
  }
}
