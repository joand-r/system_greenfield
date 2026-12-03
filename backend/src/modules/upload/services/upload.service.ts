import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';
import { entorno, CARPETAS_IMAGEN, CARPETAS_PERMITIDAS } from '@/config';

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
}
