import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';
import { entorno, CARPETAS_IMAGEN, CARPETAS_PERMITIDAS } from '@/config';
import { publicIdDeUrl } from './cloudinary-url';
import { formatoImagen, formatoPrivado, FORMATOS_PRIVADOS, esRutaPrivada, type FormatoPrivado } from './formatos';
import { comoErrorPg } from '@/common/tipos/errores';
import { huellaDeArchivo } from './huella';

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

  private sinDuplicar(archivo: string, folder: string): { public_id?: string; overwrite?: boolean } {
    const huella = huellaDeArchivo(archivo, folder, entorno.cloudinary.apiSecret);
    return huella ? { public_id: huella, overwrite: false } : {};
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
        ...this.sinDuplicar(imagePath, folder),
        transformation: [
          { width: this.maxPx(folder), height: this.maxPx(folder), crop: 'limit' },
          { quality: 'auto', fetch_format: 'auto' },
        ],
      });

      const reutilizada = (result as { existing?: boolean }).existing === true;
      if (reutilizada) this.logger.log(`Imagen repetida en ${folder}: se reutiliza ${result.public_id}`);
      return {
        url: result.secure_url,
        publicId: result.public_id,
        width: result.width,
        height: result.height,
        format: result.format,
        reutilizada,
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
      const result = await cloudinary.uploader.upload(archivo, {
        folder,
        resource_type: 'image',
        format: 'pdf',
        ...this.sinDuplicar(archivo, folder),
      });
      const reutilizada = (result as { existing?: boolean }).existing === true;
      if (reutilizada) this.logger.log(`PDF repetido en ${folder}: se reutiliza ${result.public_id}`);
      return {
        url: result.secure_url,
        publicId: result.public_id,
        format: result.format,
        pages: result.pages,
        reutilizada,
      };
    } catch (causa) {
      const error = comoErrorPg(causa);
      this.logger.error('Error al subir el PDF a Cloudinary:', error.stack);
      throw new BadRequestException('Error al subir el PDF');
    }
  }

  async subirArchivoPrivado(
    archivo: string,
    carpeta: string,
    permitidos: readonly FormatoPrivado[] = FORMATOS_PRIVADOS,
  ): Promise<{ publicId: string; formato: FormatoPrivado }> {
    if (!archivo) throw new BadRequestException('No se proporcionó ningún archivo');
    if (!esRutaPrivada(carpeta)) throw new BadRequestException('Carpeta de archivos no permitida');
    const formato = formatoPrivado(archivo);
    if (!formato || !permitidos.includes(formato))
      throw new BadRequestException(
        permitidos.length === 1
          ? 'El archivo no es un PDF válido'
          : 'El archivo debe ser una foto JPG, PNG o un PDF válido',
      );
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

  async descargarArchivoPrivado(publicId: string, formato: string): Promise<Buffer> {
    const respuesta = await fetch(this.urlArchivoPrivado(publicId, formato, 60));
    if (!respuesta.ok) {
      this.logger.error(`Cloudinary respondió ${respuesta.status} al leer ${publicId}`);
      throw new NotFoundException('No se pudo leer el archivo');
    }
    return Buffer.from(await respuesta.arrayBuffer());
  }

  async eliminarArchivoPrivado(publicId: string | null | undefined): Promise<boolean> {
    if (!publicId || !esRutaPrivada(publicId)) return false;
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
