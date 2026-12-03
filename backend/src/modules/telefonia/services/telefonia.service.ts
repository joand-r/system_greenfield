import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { TelefoniaRepository } from '../repositories/telefonia.repository';
import { CreateTelefoniaDto } from '../dto/create-telefonia.dto';
import { TelefoniaEntity } from '../entities/telefonia.entity';

@Injectable()
export class TelefoniaService {
  constructor(private readonly telefoniaRepo: TelefoniaRepository) {}

  async findAll(): Promise<TelefoniaEntity[]> {
    return this.telefoniaRepo.findAll();
  }

  async findById(id: number): Promise<TelefoniaEntity> {
    const telefonia = await this.telefoniaRepo.findById(id);
    if (!telefonia) {
      throw new NotFoundException('Telefonía no encontrada');
    }
    return telefonia;
  }

  async create(dto: CreateTelefoniaDto, usuarioId?: number, ip?: string): Promise<TelefoniaEntity> {
    return this.telefoniaRepo.create(dto, usuarioId, ip);
  }

  async update(id: number, dto: CreateTelefoniaDto, usuarioId?: number, ip?: string): Promise<TelefoniaEntity> {
    const updated = await this.telefoniaRepo.update(id, dto, usuarioId, ip);
    if (!updated) {
      throw new NotFoundException('Telefonía no encontrada');
    }
    return updated;
  }

  async delete(id: number, usuarioId?: number, ip?: string): Promise<{ success: boolean; message: string }> {
    const planesCount = await this.telefoniaRepo.countPlanesByTelefoniaId(id);
    if (planesCount > 0) {
      throw new BadRequestException('No se puede eliminar la telefonía porque tiene planes asociados');
    }

    const deleted = await this.telefoniaRepo.delete(id, usuarioId, ip);
    if (!deleted) {
      throw new NotFoundException('Telefonía no encontrada');
    }
    return { success: true, message: 'Telefonía eliminada exitosamente' };
  }
}
