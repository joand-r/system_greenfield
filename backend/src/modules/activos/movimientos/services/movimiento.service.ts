import { Injectable, NotFoundException } from '@nestjs/common';
import { MovimientoRepository } from '../repositories/movimiento.repository';
import { CreateMovimientoDto } from '../dto/create-movimiento.dto';

@Injectable()
export class MovimientoService {
  constructor(private readonly movimientoRepository: MovimientoRepository) {}

  async findAll(activoId?: number) {
    return this.movimientoRepository.findAll(activoId);
  }

  async findById(id: number) {
    const movimiento = await this.movimientoRepository.findById(id);
    if (!movimiento) {
      throw new NotFoundException(`Movimiento con id ${id} no encontrado`);
    }
    return movimiento;
  }

  async create(createMovimientoDto: CreateMovimientoDto, usuarioId?: number, ip?: string) {
    return this.movimientoRepository.create(createMovimientoDto, usuarioId, ip);
  }

  async update(id: number, data: Partial<CreateMovimientoDto>, usuarioId?: number, ip?: string) {
    return this.movimientoRepository.update(id, data, usuarioId, ip);
  }

  async delete(id: number, usuarioId?: number, ip?: string) {
    await this.movimientoRepository.delete(id, usuarioId, ip);
    return { message: 'Movimiento eliminado exitosamente' };
  }
}
