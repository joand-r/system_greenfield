import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';
import { entorno, CARPETAS_IMAGEN, CARPETAS_PERMITIDAS } from '@/config';
import { publicIdDeUrl } from './cloudinary-url';

@Injectable()
export class UploadService {
  private readonly logger = new Logger(UploadService.name);

  constructor() {
    cloudinary.config({
      cloud_name: entorno.cloudinary.cloudName,
      api_key: entorno.cloudinary.apiKey,
      api_secret: entorno.cloudinary.apiSecret,
      secure: true,
    });
  }

  /** Tamaño máximo (px) por carpeta: la imagen de un center necesita más resolución que una foto de activo */
  private maxPx(folder: string): number {
    return folder === CARPETAS_IMAGEN.TRIALS_CENTERS ? 4096 : 1000;
  }

  async uploadImage(imagePath: string, folder: string = CARPETAS_IMAGEN.ACTIVOS) {
    if (!imagePath) {
      throw new BadRequestException('No se proporcionó ninguna imagen');
    }

    if (!CARPETAS_PERMITIDAS.includes(folder)) {
      throw new BadRequestException('Carpeta de imágenes no permitida');
    }

    try {
      const result = await cloudinary.uploader.upload(imagePath, {
        folder,
        resource_type: 'image',
        transformation: [
          { width: this.maxPx(folder), height: this.maxPx(folder), crop: 'limit' },
          { quality: 'auto', fetch_format: 'auto' },
        ],
      });

      return {
        url: result.secure_url,
        publicId: result.public_id,
        width: result.width,
        height: result.height,
        format: result.format,
      };
    } catch (error: any) {
      this.logger.error('Error al subir imagen a Cloudinary:', error.stack);
      throw new BadRequestException('Error al subir la imagen');
    }
  }

  /**
   * Sube un documento PDF (en base64) a una de las carpetas permitidas.
   * No se le aplica ninguna transformación: se guarda tal cual y se abre desde su dirección.
   */
  async uploadDocumento(archivo: string, folder: string = CARPETAS_IMAGEN.ACTIVIDAD_VEHICULAR) {
    if (!archivo) throw new BadRequestException('No se proporcionó ningún archivo');
    if (!CARPETAS_PERMITIDAS.includes(folder)) throw new BadRequestException('Carpeta de archivos no permitida');
    // Solo PDF: se revisa el tipo declarado y la firma del archivo (%PDF)
    const m = /^data:application\/pdf;base64,([\s\S]+)$/.exec(archivo);
    if (!m || !Buffer.from(m[1].slice(0, 16), 'base64').toString('latin1').startsWith('%PDF')) {
      throw new BadRequestException('El archivo no es un PDF válido');
    }
    try {
      const result = await cloudinary.uploader.upload(archivo, { folder, resource_type: 'image', format: 'pdf' });
      return { url: result.secure_url, publicId: result.public_id, format: result.format, pages: result.pages };
    } catch (error: any) {
      this.logger.error('Error al subir el PDF a Cloudinary:', error.stack);
      throw new BadRequestException('Error al subir el PDF');
    }
  }

  /**
   * Borra de Cloudinary una imagen que ya no se usa (p. ej. la foto anterior de un activo).
   * Solo borra si la URL es de nuestra cuenta Y está dentro de `carpeta`: nunca toca otras carpetas ni cuentas.
   * Es "de mejor esfuerzo": si falla, lo registra y sigue (no debe romper el guardado del activo).
   */
  async eliminarImagen(url: string | null | undefined, carpeta: string): Promise<boolean> {
    const publicId = publicIdDeUrl(url, entorno.cloudinary.cloudName);
    if (!publicId || !publicId.startsWith(`${carpeta}/`)) return false;
    try {
      const r = await cloudinary.uploader.destroy(publicId, { resource_type: 'image', invalidate: true });
      if (r?.result !== 'ok' && r?.result !== 'not found') {
        this.logger.warn(`Cloudinary no borró ${publicId}: ${r?.result}`);
        return false;
      }
      return true;
    } catch (error: any) {
      this.logger.error(`No se pudo borrar ${publicId} de Cloudinary: ${error?.message}`);
      return false;
    }
  }
}
