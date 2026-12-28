import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';
import { AuditoriaService } from '@/database/auditoria.service';
import { PermisosService } from '../../administracion/permisos/services/permisos.service';
import { PERMISO_FAMILIA } from '@/common/tipos/personal';
import { UploadService } from '../../upload/services/upload.service';
import { mal } from '../../propiedades/domain/validadores';
import { validarFicha } from '../domain/ficha';
import { ColumnaDocumento, PersonalRepository } from '../repositories/personal.repository';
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
    private readonly permisos: PermisosService,
  ) {}

  async personal(u: Usuario) {
    return this.repo.listar(await this.permisos.tieneAcceso(u.id, PERMISO_FAMILIA));
  }

  async guardarFicha(u: Usuario, id: number, d: GuardarFichaDto, ip?: string | null) {
    const antes = await this.persona(u, id);
    const v = validarFicha(d as Record<string, unknown>);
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
    const p = await this.persona(u, id);
    if (typeof archivo !== 'string' || !archivo) throw new BadRequestException('Elige el PDF');
    if (archivo.length > MAX_PDF * 1.37 + 100) throw new BadRequestException('El PDF es muy pesado (máximo 5 MB)');
    const anterior = await this.repo.idDocumento(doc.columna, id);
    const { publicId } = await this.archivos.subirArchivoPrivado(archivo, CARPETA_PERSONAL, ['pdf']);
    await this.repo.guardarDocumento(doc.columna, id, publicId);
    if (anterior) await this.archivos.eliminarArchivoPrivado(anterior);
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
    const p = await this.persona(u, id);
    const actual = await this.repo.idDocumento(doc.columna, id);
    if (!actual) throw new NotFoundException('No hay PDF para quitar');
    await this.repo.quitarDocumento(doc.columna, id);
    await this.archivos.eliminarArchivoPrivado(actual);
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
    const p = await this.persona(u, id);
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
    return { url: this.archivos.urlArchivoPrivado(actual, 'pdf', 300) };
  }

  private documento(tipo: string) {
    return DOCUMENTOS[tipo] ?? mal('El documento debe ser carnet o licencia');
  }

  private async persona(u: Usuario, id: number) {
    const p = await this.repo.buscar(id);
    if (!p) throw new NotFoundException('La persona no existe');
    if (p.tipo === 'FAMILIA' && !(await this.permisos.tieneAcceso(u.id, PERMISO_FAMILIA)))
      throw new NotFoundException('La persona no existe');
    return p;
  }
}
