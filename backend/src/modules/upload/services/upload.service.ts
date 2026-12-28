import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';
import { entorno, CARPETAS_IMAGEN, CARPETAS_PERMITIDAS } from '@/config';
import { publicIdDeUrl } from './cloudinary-url';
import { formatoImagen } from './formatos';
import { comoErrorPg } from '@/common/tipos/errores';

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

  private maxPx(folder: string): number {
    return folder === CARPETAS_IMAGEN.TRIALS_CENTERS ? 4096 : 1000;
  }

  async uploadImage(imagePath: string, folder: string = CARPETAS_IMAGEN.ACTIVOS) {
    if (!imagePath) {
      throw new BadRequestException('No se proporcionó ninguna imagen');
    }

    if (!formatoImagen(imagePath)) {
      throw new BadRequestException('La imagen debe ser JPG, PNG, WEBP o GIF válida');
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
    } catch (causa) {
      const error = comoErrorPg(causa);
      this.logger.error('Error al subir imagen a Cloudinary:', error.stack);
      throw new BadRequestException('Error al subir la imagen');
    }
  }

  async uploadDocumento(archivo: string, folder: string = CARPETAS_IMAGEN.ACTIVIDAD_VEHICULAR) {
    if (!archivo) throw new BadRequestException('No se proporcionó ningún archivo');
    if (!CARPETAS_PERMITIDAS.includes(folder)) throw new BadRequestException('Carpeta de archivos no permitida');
    const m = /^data:application\/pdf;base64,([\s\S]+)$/.exec(archivo);
    if (!m || !Buffer.from(m[1].slice(0, 16), 'base64').toString('latin1').startsWith('%PDF')) {
      throw new BadRequestException('El archivo no es un PDF válido');
    }
    try {
      const result = await cloudinary.uploader.upload(archivo, { folder, resource_type: 'image', format: 'pdf' });
      return { url: result.secure_url, publicId: result.public_id, format: result.format, pages: result.pages };
    } catch (causa) {
      const error = comoErrorPg(causa);
      this.logger.error('Error al subir el PDF a Cloudinary:', error.stack);
      throw new BadRequestException('Error al subir el PDF');
    }
  }

  async subirPdfPrivado(archivo: string, carpeta: string): Promise<string> {
    if (!archivo) throw new BadRequestException('No se proporcionó ningún archivo');
    if (!carpeta.startsWith('greenfield/recepcion/')) throw new BadRequestException('Carpeta de archivos no permitida');
    const m = /^data:application\/pdf;base64,([\s\S]+)$/.exec(archivo);
    if (!m || !Buffer.from(m[1].slice(0, 16), 'base64').toString('latin1').startsWith('%PDF')) {
      throw new BadRequestException('El archivo no es un PDF válido');
    }
    try {
      const r = await cloudinary.uploader.upload(archivo, {
        folder: carpeta,
        resource_type: 'image',
        type: 'authenticated',
        format: 'pdf',
      });
      return r.public_id;
    } catch (causa) {
      const error = comoErrorPg(causa);
      this.logger.error('Error al subir el PDF privado a Cloudinary:', error.stack);
      throw new BadRequestException('Error al subir el PDF');
    }
  }

  async subirArchivoPrivado(
    archivo: string,
    carpeta: string,
  ): Promise<{ publicId: string; formato: 'pdf' | 'jpg' | 'png' }> {
    if (!archivo) throw new BadRequestException('No se proporcionó ningún archivo');
    if (!carpeta.startsWith('greenfield/recepcion/')) throw new BadRequestException('Carpeta de archivos no permitida');
    const m = /^data:(application\/pdf|image\/jpeg|image\/png);base64,([\s\S]+)$/.exec(archivo);
    const cabecera = m ? Buffer.from(m[2].slice(0, 16), 'base64') : null;
    const formato: 'pdf' | 'jpg' | 'png' | null =
      !m || !cabecera
        ? null
        : m[1] === 'application/pdf' && cabecera.toString('latin1').startsWith('%PDF')
          ? 'pdf'
          : m[1] === 'image/jpeg' && cabecera[0] === 0xff && cabecera[1] === 0xd8
            ? 'jpg'
            : m[1] === 'image/png' && cabecera.toString('latin1', 1, 4) === 'PNG'
              ? 'png'
              : null;
    if (!formato) throw new BadRequestException('El archivo debe ser una foto JPG, PNG o un PDF válido');
    try {
      const r = await cloudinary.uploader.upload(archivo, {
        folder: carpeta,
        resource_type: 'image',
        type: 'authenticated',
        ...(formato === 'pdf' ? { format: 'pdf' } : {}),
      });
      return { publicId: r.public_id, formato };
    } catch (causa) {
      const error = comoErrorPg(causa);
      this.logger.error('Error al subir el archivo privado a Cloudinary:', error.stack);
      throw new BadRequestException('Error al subir el archivo');
    }
  }

  urlArchivoPrivado(publicId: string, formato: string, segundos = 300): string {
    return cloudinary.utils.private_download_url(publicId, formato, {
      resource_type: 'image',
      type: 'authenticated',
      attachment: false,
      expires_at: Math.floor(Date.now() / 1000) + segundos,
    });
  }

  urlPdfPrivado(publicId: string, segundos = 300): string {
    return cloudinary.utils.private_download_url(publicId, 'pdf', {
      resource_type: 'image',
      type: 'authenticated',
      attachment: false,
      expires_at: Math.floor(Date.now() / 1000) + segundos,
    });
  }

  async eliminarPdfPrivado(publicId: string | null | undefined): Promise<boolean> {
    if (!publicId || !publicId.startsWith('greenfield/recepcion/')) return false;
    try {
      const r = await cloudinary.uploader.destroy(publicId, {
        resource_type: 'image',
        type: 'authenticated',
        invalidate: true,
      });
      return r?.result === 'ok' || r?.result === 'not found';
    } catch (causa) {
      const error = comoErrorPg(causa);
      this.logger.error(`No se pudo borrar ${publicId} de Cloudinary: ${error?.message}`);
      return false;
    }
  }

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
    } catch (causa) {
      const error = comoErrorPg(causa);
      this.logger.error(`No se pudo borrar ${publicId} de Cloudinary: ${error?.message}`);
      return false;
    }
  }
}
