import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { CARPETAS_IMAGEN } from '@/config';
import { UploadService } from '../../../upload/services/upload.service';
import { ActivoRepository } from '../repositories/activo.repository';
import { CreateActivoDto } from '../dto/create-activo.dto';
import { QueryActivoDto } from '../dto/query-activo.dto';

@Injectable()
export class ActivoService {
  private readonly logger = new Logger(ActivoService.name);

  constructor(
    private readonly activoRepository: ActivoRepository,
    private readonly uploadService: UploadService,
  ) {}

  /**
   * Si la imagen del activo cambió (o se quitó, o el activo se eliminó), borra la anterior de Cloudinary para no llenar el espacio.
   * Se hace DESPUÉS de guardar en la base y nunca rompe la operación; no borra si otro activo usa la misma imagen.
   */
  private async liberarImagen(anterior: string | null, actual: string | null | undefined, activoId: number) {
    if (!anterior || anterior === actual) return;
    try {
      if (await this.activoRepository.imagenEnUso(anterior, activoId)) return;
      await this.uploadService.eliminarImagen(anterior, CARPETAS_IMAGEN.ACTIVOS);
    } catch (error: any) {
      this.logger.error(`No se pudo liberar la imagen anterior del activo ${activoId}: ${error?.message}`);
    }
  }

  async findAll(filters: QueryActivoDto) {
    return this.activoRepository.findAll(filters);
  }

  async findById(id: number) {
    const activo = await this.activoRepository.findById(id);
    if (!activo) {
      throw new NotFoundException(`Activo con id ${id} no encontrado`);
    }
    return activo;
  }

  async create(createActivoDto: CreateActivoDto, usuarioId?: number, ip?: string) {
    return this.activoRepository.create(createActivoDto, usuarioId, ip);
  }

  async update(id: number, updateActivoDto: any, usuarioId?: number, ip?: string) {
    const imagenAnterior = await this.activoRepository.imagenDe(id);
    const activo = await this.activoRepository.update(id, updateActivoDto, usuarioId, ip);
    if (!activo) {
      throw new NotFoundException(`Activo con id ${id} no encontrado`);
    }
    await this.liberarImagen(imagenAnterior, activo.imagen, id);
    return activo;
  }

  async delete(id: number, usuarioId?: number, ip?: string) {
    const imagenAnterior = await this.activoRepository.imagenDe(id);
    const deleted = await this.activoRepository.delete(id, usuarioId, ip);
    if (!deleted) {
      throw new NotFoundException(`Activo con id ${id} no encontrado`);
    }
    await this.liberarImagen(imagenAnterior, null, id);
    return { message: 'Activo eliminado exitosamente' };
  }

  async getNextCodigo(lugarId: number): Promise<{ codigo: string }> {
    const codigo = await this.activoRepository.getNextCodigo(lugarId);
    return { codigo };
  }
}
