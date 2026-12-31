import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InformacionVehicularRepository } from "../repositories/informacion-vehicular.repository";
import { SubirDocumentoDto } from "../dto/documento.dto";
import { optimizarPdf, fotosAPdf } from "@/common/utils/pdf-optimizador";
import { comoErrorPg } from "@/common/tipos/errores";
import { UploadService } from "../../../upload/services/upload.service";
import { CARPETA_DOCUMENTOS_VEHICULO } from "../../../upload/services/formatos";

export interface ArchivoSubido {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export const MAX_BYTES_SUBIDA = 25 * 1024 * 1024;
export const MAX_BYTES_PDF = 10 * 1024 * 1024;
export const MAX_FOTOS = 10;
export const MAX_BYTES_FOTO = 12 * 1024 * 1024;
const MAX_BYTES_FOTOS_TOTAL = 40 * 1024 * 1024;

const mb = (b: number) => `${(b / 1048576).toFixed(1)} MB`;

@Injectable()
export class InformacionVehicularService {
  constructor(
    private readonly repo: InformacionVehicularRepository,
    private readonly archivos: UploadService,
  ) {}

  vehiculos(q?: string) {
    return this.repo.vehiculos(q);
  }

  actas() {
    return this.repo.actas();
  }

  async detalle(id: number) {
    const vehiculo = await this.repo.vehiculo(id);
    if (!vehiculo) throw new NotFoundException("Vehículo no encontrado");
    return { vehiculo, documentos: await this.repo.documentos(id) };
  }

  async subir(
    activoId: number,
    dto: SubirDocumentoDto,
    archivo: ArchivoSubido | undefined,
    usuarioId?: number,
    ip?: string,
  ) {
    if (!(await this.repo.vehiculo(activoId)))
      throw new NotFoundException("Vehículo no encontrado");
    if (!archivo?.buffer?.length)
      throw new BadRequestException("Adjunta el documento en PDF");
    if (archivo.size > MAX_BYTES_SUBIDA)
      throw new BadRequestException(
        `El PDF pesa más de ${mb(MAX_BYTES_SUBIDA)}`,
      );
    if (archivo.buffer.subarray(0, 5).toString("latin1") !== "%PDF-")
      throw new BadRequestException("El archivo no es un PDF válido");
    const nombre = dto.nombre.trim();
    if (!nombre)
      throw new BadRequestException("Escribe el nombre del documento");

    const pdf = await optimizarPdf(archivo.buffer, MAX_BYTES_PDF);
    if (pdf.tamanoFinal > MAX_BYTES_PDF) {
      throw new BadRequestException(
        `Aun optimizado y reduciendo las imágenes, el PDF pesa ${mb(pdf.tamanoFinal)} y el máximo es ${mb(MAX_BYTES_PDF)}. Divídelo en partes.`,
      );
    }

    if (
      dto.actividad_id &&
      !(await this.repo.esEntregaDe(dto.actividad_id, activoId))
    )
      throw new BadRequestException(
        "Esa actividad no es una entrega de este vehículo",
      );
    const id = await this.guardar(
      activoId,
      nombre,
      this.nombreSeguro(archivo.originalname),
      pdf.buffer,
      dto.actividad_id,
      usuarioId,
      ip,
    );
    return {
      id,
      tamano_original: pdf.tamanoOriginal,
      tamano_final: pdf.tamanoFinal,
      optimizado: pdf.optimizado,
      calidad_reducida: pdf.calidadReducida,
    };
  }

  async subirFotos(
    activoId: number,
    dto: SubirDocumentoDto,
    fotos: ArchivoSubido[] | undefined,
    usuarioId?: number,
    ip?: string,
  ) {
    if (!(await this.repo.vehiculo(activoId)))
      throw new NotFoundException("Vehículo no encontrado");
    if (!fotos?.length)
      throw new BadRequestException("Adjunta al menos una foto");
    if (fotos.length > MAX_FOTOS)
      throw new BadRequestException(`Máximo ${MAX_FOTOS} fotos por documento`);
    if (fotos.reduce((t, f) => t + f.size, 0) > MAX_BYTES_FOTOS_TOTAL)
      throw new BadRequestException(
        `Las fotos pesan más de ${mb(MAX_BYTES_FOTOS_TOTAL)} en total`,
      );
    for (const f of fotos) {
      if (f.size > MAX_BYTES_FOTO)
        throw new BadRequestException(
          `"${f.originalname}" pesa más de ${mb(MAX_BYTES_FOTO)}`,
        );
      if (!this.esImagenAdmitida(f.buffer))
        throw new BadRequestException(
          `"${f.originalname}" no es JPG, PNG ni WebP. Si es del iPhone (HEIC), guárdala como JPG.`,
        );
    }
    const nombre = dto.nombre.trim();
    if (!nombre)
      throw new BadRequestException("Escribe el nombre del documento");

    let pdf;
    try {
      pdf = await fotosAPdf(
        fotos.map((f) => f.buffer),
        MAX_BYTES_PDF,
      );
    } catch (causa) {
      const e = comoErrorPg(causa);
      throw new BadRequestException(
        e?.message || "No se pudieron convertir las fotos",
      );
    }
    if (pdf.tamanoFinal > MAX_BYTES_PDF) {
      throw new BadRequestException(
        `Aun reduciendo las imágenes, el PDF pesa ${mb(pdf.tamanoFinal)} y el máximo es ${mb(MAX_BYTES_PDF)}. Sube menos fotos por documento.`,
      );
    }

    if (
      dto.actividad_id &&
      !(await this.repo.esEntregaDe(dto.actividad_id, activoId))
    )
      throw new BadRequestException(
        "Esa actividad no es una entrega de este vehículo",
      );
    const id = await this.guardar(
      activoId,
      nombre,
      this.nombreSeguro(nombre),
      pdf.buffer,
      dto.actividad_id,
      usuarioId,
      ip,
    );
    return {
      id,
      paginas: fotos.length,
      tamano_original: pdf.tamanoOriginal,
      tamano_final: pdf.tamanoFinal,
      optimizado: true,
      calidad_reducida: pdf.calidadReducida,
    };
  }

  async archivo(id: number) {
    const doc = await this.repo.documento(id);
    if (!doc) throw new NotFoundException("Documento no encontrado");
    const contenido = doc.archivo_public_id
      ? await this.archivos.descargarArchivoPrivado(
          doc.archivo_public_id as string,
          "pdf",
        )
      : (doc.contenido as Buffer);
    return { contenido, nombre: doc.archivo_nombre as string };
  }

  async eliminar(id: number, usuarioId?: number, ip?: string) {
    const eliminado = await this.repo.eliminar(id, usuarioId, ip);
    if (!eliminado) throw new NotFoundException("Documento no encontrado");
    await this.archivos.eliminarArchivoPrivado(eliminado.archivo_public_id);
    return { ok: true };
  }

  private async guardar(
    activoId: number,
    nombre: string,
    archivoNombre: string,
    pdf: Buffer,
    actividadId: number | undefined,
    usuarioId?: number,
    ip?: string,
  ) {
    const comun = {
      activo_id: activoId,
      nombre,
      archivo_nombre: archivoNombre,
      tamano_bytes: pdf.length,
      actividad_id: actividadId,
    };
    if (process.env.PDF_VEHICULOS_EN_NUBE !== "true") {
      return this.repo.crear(
        { ...comun, archivo_public_id: null, contenido: pdf },
        usuarioId,
        ip,
      );
    }
    const { publicId } = await this.archivos.subirArchivoPrivado(
      `data:application/pdf;base64,${pdf.toString("base64")}`,
      CARPETA_DOCUMENTOS_VEHICULO,
      ["pdf"],
    );
    try {
      return await this.repo.crear(
        { ...comun, archivo_public_id: publicId, contenido: null },
        usuarioId,
        ip,
      );
    } catch (causa) {
      await this.archivos.eliminarArchivoPrivado(publicId);
      throw causa;
    }
  }

  private esImagenAdmitida(b: Buffer): boolean {
    if (!b || b.length < 12) return false;
    const jpg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    const png =
      b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
    const webp =
      b.subarray(0, 4).toString("latin1") === "RIFF" &&
      b.subarray(8, 12).toString("latin1") === "WEBP";
    return jpg || png || webp;
  }

  private nombreSeguro(n: string) {
    const limpio = (n || "documento.pdf")
      .replace(/[\\/:*?"<>|\r\n]/g, "_")
      .slice(0, 150);
    return /\.pdf$/i.test(limpio) ? limpio : `${limpio}.pdf`;
  }
}
