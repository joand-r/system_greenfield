import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';
import { AuditoriaService } from '@/database/auditoria.service';
import { UploadService } from '../../upload/services/upload.service';
import { fecha, hoyBolivia, mal, texto } from '../../propiedades/domain/validadores';
import { ColumnaDocumento, DatosFicha, PersonalRepository } from '../repositories/personal.repository';
import type { GuardarFichaDto } from '../dto/personal.dto';

type Usuario = { id: number };

const DOCUMENTOS: Record<string, { columna: ColumnaDocumento; nombre: string }> = {
  carnet: { columna: 'carnet_pdf_id', nombre: 'del carnet' },
  licencia: { columna: 'licencia_pdf_id', nombre: 'de la licencia' },
};
const CARPETA_PERSONAL = 'greenfield/recepcion/personal';
const MAX_PDF = 5 * 1024 * 1024;

@Injectable()
export class PersonalService {
  constructor(
    private readonly db: DatabaseService,
    private readonly auditoria: AuditoriaService,
    private readonly archivos: UploadService,
    private readonly repo: PersonalRepository,
  ) {}

  personal() {
    return this.repo.listar();
  }

  async guardarFicha(u: Usuario, id: number, d: GuardarFichaDto, ip?: string | null) {
    const antes = await this.persona(id);
    const nacimiento = fecha(d?.fechaNacimiento, 'La fecha de nacimiento', true);
    if (nacimiento && (nacimiento > hoyBolivia() || nacimiento < '1930-01-01'))
      mal('La fecha de nacimiento no es válida');
    const v: DatosFicha = {
      fechaNacimiento: nacimiento,
      celularPersonal: texto(d?.celularPersonal, 'El celular personal', { max: 30 }),
      celularCorporativo: texto(d?.celularCorporativo, 'El celular corporativo', { max: 30 }),
      emergenciaNombre: texto(d?.emergenciaNombre, 'El contacto de emergencia', { max: 120 }),
      emergenciaTelefono: texto(d?.emergenciaTelefono, 'El teléfono de emergencia', { max: 30 }),
      licenciaVence: fecha(d?.licenciaVence, 'El vencimiento de la licencia', true),
    };
    if (!!v.emergenciaNombre !== !!v.emergenciaTelefono)
      mal('Anota el nombre y el teléfono del contacto de emergencia (los dos, o ninguno)');
    await this.repo.actualizarFicha(id, v);
    const viejo: Record<string, unknown> = {};
    const nuevo: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(v)) {
      if ((antes[k] ?? null) !== val) {
        viejo[k] = antes[k] ?? null;
        nuevo[k] = val;
      }
    }
    if (Object.keys(nuevo).length) {
      await this.auditoria.registrar(this.db, {
        usuario_id: u.id,
        accion: 'EDITAR',
        tabla_afectada: 'personal',
        registro_id: id,
        datos_anteriores: viejo,
        datos_nuevos: nuevo,
        ip_usuario: ip ?? null,
        detalle: `Editó la ficha de ${antes.nombre}`,
      });
    }
    return { id };
  }

  async subirDocumento(u: Usuario, id: number, tipo: string, archivo: unknown, ip?: string | null) {
    const doc = this.documento(tipo);
    const p = await this.persona(id);
    if (typeof archivo !== 'string' || !archivo) throw new BadRequestException('Elige el PDF');
    if (archivo.length > MAX_PDF * 1.37 + 100) throw new BadRequestException('El PDF es muy pesado (máximo 5 MB)');
    const anterior = await this.repo.idDocumento(doc.columna, id);
    const publicId = await this.archivos.subirPdfPrivado(archivo, CARPETA_PERSONAL);
    await this.repo.guardarDocumento(doc.columna, id, publicId);
    if (anterior) await this.archivos.eliminarPdfPrivado(anterior);
    await this.auditoria.registrar(this.db, {
      usuario_id: u.id,
      accion: 'EDITAR',
      tabla_afectada: 'personal',
      registro_id: id,
      datos_anteriores: { [tipo]: anterior ? 'con PDF' : 'sin PDF' },
      datos_nuevos: { [tipo]: 'con PDF' },
      ip_usuario: ip ?? null,
      detalle: `${anterior ? 'Reemplazó' : 'Subió'} el PDF ${doc.nombre} de ${p.nombre}`,
    });
    return { id };
  }

  async quitarDocumento(u: Usuario, id: number, tipo: string, ip?: string | null) {
    const doc = this.documento(tipo);
    const p = await this.persona(id);
    const actual = await this.repo.idDocumento(doc.columna, id);
    if (!actual) throw new NotFoundException('No hay PDF para quitar');
    await this.repo.quitarDocumento(doc.columna, id);
    await this.archivos.eliminarPdfPrivado(actual);
    await this.auditoria.registrar(this.db, {
      usuario_id: u.id,
      accion: 'EDITAR',
      tabla_afectada: 'personal',
      registro_id: id,
      datos_anteriores: { [tipo]: 'con PDF' },
      datos_nuevos: { [tipo]: 'sin PDF' },
      ip_usuario: ip ?? null,
      detalle: `Quitó el PDF ${doc.nombre} de ${p.nombre}`,
    });
    return { id };
  }

  async urlDocumento(u: Usuario, id: number, tipo: string, ip?: string | null) {
    const doc = this.documento(tipo);
    const p = await this.persona(id);
    const actual = await this.repo.idDocumento(doc.columna, id);
    if (!actual) throw new NotFoundException('No hay PDF cargado');
    await this.auditoria.registrar(this.db, {
      usuario_id: u.id,
      accion: 'CONSULTAR',
      tabla_afectada: 'personal',
      registro_id: id,
      ip_usuario: ip ?? null,
      detalle: `Abrió el PDF ${doc.nombre} de ${p.nombre}`,
    });
    return { url: this.archivos.urlPdfPrivado(actual, 300) };
  }

  private documento(tipo: string) {
    return DOCUMENTOS[tipo] ?? mal('El documento debe ser carnet o licencia');
  }

  private async persona(id: number) {
    const p = await this.repo.buscar(id);
    if (!p) throw new NotFoundException('La persona no existe');
    return p;
  }
}
