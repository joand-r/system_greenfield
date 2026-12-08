import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InformacionVehicularRepository } from '../repositories/informacion-vehicular.repository';
import { SubirDocumentoDto } from '../dto/documento.dto';
import { optimizarPdf } from '@/common/utils/pdf-optimizador';

/** Archivo recibido con multer (memoria) */
export interface ArchivoSubido {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

/** Lo máximo que se acepta recibir (antes de optimizar) */
export const MAX_BYTES_SUBIDA = 25 * 1024 * 1024;
/** Lo máximo que se guarda: el PDF ya optimizado */
export const MAX_BYTES_PDF = 10 * 1024 * 1024;

const mb = (b: number) => `${(b / 1048576).toFixed(1)} MB`;

@Injectable()
export class InformacionVehicularService {
  constructor(private readonly repo: InformacionVehicularRepository) {}

  vehiculos(q?: string) {
    return this.repo.vehiculos(q);
  }

  actas() {
    return this.repo.actas();
  }

  async detalle(id: number) {
    const vehiculo = await this.repo.vehiculo(id);
    if (!vehiculo) throw new NotFoundException('Vehículo no encontrado');
    return { vehiculo, documentos: await this.repo.documentos(id) };
  }

  async subir(activoId: number, dto: SubirDocumentoDto, archivo: ArchivoSubido | undefined, usuarioId?: number, ip?: string) {
    if (!(await this.repo.vehiculo(activoId))) throw new NotFoundException('Vehículo no encontrado');
    if (!archivo?.buffer?.length) throw new BadRequestException('Adjunta el documento en PDF');
    if (archivo.size > MAX_BYTES_SUBIDA) throw new BadRequestException(`El PDF pesa más de ${mb(MAX_BYTES_SUBIDA)}`);
    // Se verifica el contenido real (%PDF), no solo lo que dice el navegador
    if (archivo.buffer.subarray(0, 5).toString('latin1') !== '%PDF-') throw new BadRequestException('El archivo no es un PDF válido');
    const nombre = dto.nombre.trim();
    if (!nombre) throw new BadRequestException('Escribe el nombre del documento');

    // Se optimiza sin perder calidad; solo si aun así pasa del límite se reducen un poco las imágenes (el texto no se toca)
    const pdf = await optimizarPdf(archivo.buffer, MAX_BYTES_PDF);
    if (pdf.tamanoFinal > MAX_BYTES_PDF) {
      throw new BadRequestException(`Aun optimizado y reduciendo las imágenes, el PDF pesa ${mb(pdf.tamanoFinal)} y el máximo es ${mb(MAX_BYTES_PDF)}. Divídelo en partes.`);
    }

    if (dto.actividad_id && !(await this.repo.esEntregaDe(dto.actividad_id, activoId))) throw new BadRequestException('Esa actividad no es una entrega de este vehículo');
    const id = await this.repo.crear({ activo_id: activoId, nombre, archivo_nombre: this.nombreSeguro(archivo.originalname), contenido: pdf.buffer, actividad_id: dto.actividad_id }, usuarioId, ip);
    return { id, tamano_original: pdf.tamanoOriginal, tamano_final: pdf.tamanoFinal, optimizado: pdf.optimizado, calidad_reducida: pdf.calidadReducida };
  }

  async archivo(id: number) {
    const doc = await this.repo.documento(id);
    if (!doc) throw new NotFoundException('Documento no encontrado');
    return { contenido: doc.contenido as Buffer, nombre: doc.archivo_nombre as string };
  }

  async eliminar(id: number, usuarioId?: number, ip?: string) {
    if (!(await this.repo.eliminar(id, usuarioId, ip))) throw new NotFoundException('Documento no encontrado');
    return { ok: true };
  }

  private nombreSeguro(n: string) {
    const limpio = (n || 'documento.pdf').replace(/[\\/:*?"<>|\r\n]/g, '_').slice(0, 150);
    return /\.pdf$/i.test(limpio) ? limpio : `${limpio}.pdf`;
  }
}
