import { Injectable, NotFoundException } from '@nestjs/common';
import { PersonalRepository } from '../repositories/personal.repository';
import { CreatePersonalDto } from '../dto/create-personal.dto';

@Injectable()
export class PersonalService {
  constructor(private readonly personalRepository: PersonalRepository) {}

  async findAll() {
    return this.personalRepository.findAll();
  }

  async findById(id: number) {
    const data = await this.personalRepository.findById(id);
    if (!data) {
      throw new NotFoundException(`Personal con id ${id} no encontrado`);
    }
    return data;
  }

  async create(createPersonalDto: CreatePersonalDto, usuarioId?: number, ip?: string) {
    return this.personalRepository.create(createPersonalDto, usuarioId, ip);
  }

  async update(id: number, updatePersonalDto: Partial<CreatePersonalDto>, usuarioId?: number, ip?: string) {
    const personal = await this.personalRepository.update(id, updatePersonalDto, usuarioId, ip);
    if (!personal) {
      throw new NotFoundException(`Personal con id ${id} no encontrado`);
    }
    return personal;
  }

  async delete(id: number, usuarioId?: number, ip?: string) {
    const deleted = await this.personalRepository.delete(id, usuarioId, ip);
    if (!deleted) {
      throw new NotFoundException(`Personal con id ${id} no encontrado`);
    }
    return { success: true, message: 'Personal eliminado exitosamente' };
  }
}
