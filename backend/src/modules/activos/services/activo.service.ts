import { Injectable, NotFoundException } from '@nestjs/common';
import { ActivoRepository } from '../repositories/activo.repository';
import { CreateActivoDto } from '../dto/create-activo.dto';
import { QueryActivoDto } from '../dto/query-activo.dto';

@Injectable()
export class ActivoService {
  constructor(private readonly activoRepository: ActivoRepository) {}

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
    const activo = await this.activoRepository.update(id, updateActivoDto, usuarioId, ip);
    if (!activo) {
      throw new NotFoundException(`Activo con id ${id} no encontrado`);
    }
    return activo;
  }

  async delete(id: number, usuarioId?: number, ip?: string) {
    const deleted = await this.activoRepository.delete(id, usuarioId, ip);
    if (!deleted) {
      throw new NotFoundException(`Activo con id ${id} no encontrado`);
    }
    return { message: 'Activo eliminado exitosamente' };
  }

  async getNextCodigo(lugarId: number): Promise<{ codigo: string }> {
    const codigo = await this.activoRepository.getNextCodigo(lugarId);
    return { codigo };
  }
}
