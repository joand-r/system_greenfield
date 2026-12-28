import type { ErrorPg } from '@/common/tipos/errores';
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { LugarRepository } from '../repositories/lugar.repository';
import { CreateLugarDto, UpdateLugarDto } from '../dto/create-lugar.dto';
import { LugarEntity } from '../entities/lugar.entity';
import { comoErrorPg } from '@/common/tipos/errores';

@Injectable()
export class LugarService {
  constructor(private readonly lugarRepository: LugarRepository) {}

  async obtenerLugares(tipo?: string): Promise<LugarEntity[]> {
    return this.lugarRepository.findAll(tipo);
  }

  async obtenerLugarPorId(id: number): Promise<LugarEntity> {
    const lugar = await this.lugarRepository.findById(id);
    if (!lugar) {
      throw new NotFoundException(`Lugar con ID ${id} no encontrado`);
    }
    return lugar;
  }

  async crearLugar(dto: CreateLugarDto): Promise<LugarEntity> {
    try {
      return await this.lugarRepository.create(dto);
    } catch (causa) {
      const error = comoErrorPg(causa);
      this.traducirError(error);
    }
  }

  async actualizarLugar(id: number, dto: UpdateLugarDto): Promise<LugarEntity> {
    await this.obtenerLugarPorId(id);
    try {
      return await this.lugarRepository.update(id, dto);
    } catch (causa) {
      const error = comoErrorPg(causa);
      this.traducirError(error);
    }
  }

  private traducirError(error: ErrorPg): never {
    if (error.code === '23505') throw new BadRequestException('Ya existe un lugar con ese nombre o inicial');
    if (error.code === '23503') throw new BadRequestException('El responsable indicado no existe en Personal');
    if (error.code === 'P0001') throw new BadRequestException(error.message);
    throw error;
  }

  async eliminarLugar(id: number): Promise<{ message: string }> {
    await this.obtenerLugarPorId(id);
    const count = await this.lugarRepository.countActivosByLugarId(id);
    if (count > 0) {
      throw new BadRequestException('No se puede eliminar el lugar porque tiene activos asociados');
    }
    try {
      await this.lugarRepository.delete(id);
    } catch (causa) {
      const error = comoErrorPg(causa);
      if (error.code === '23503') {
        throw new BadRequestException('No se puede eliminar el lugar porque está en uso (activos u otros registros)');
      }
      throw error;
    }
    return { message: 'Lugar eliminado exitosamente' };
  }
}
