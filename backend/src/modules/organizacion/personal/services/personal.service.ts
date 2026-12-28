import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PermisosService } from '@/modules/administracion/permisos/services/permisos.service';
import { PERMISO_FAMILIA } from '@/common/tipos/personal';
import { PersonalRepository } from '../repositories/personal.repository';
import { CreatePersonalDto } from '../dto/create-personal.dto';

@Injectable()
export class PersonalService {
  constructor(
    private readonly personalRepository: PersonalRepository,
    private readonly permisos: PermisosService,
  ) {}

  private async exigirFamilia(usuarioId?: number) {
    if (!usuarioId || !(await this.permisos.tieneAcceso(usuarioId, PERMISO_FAMILIA)))
      throw new ForbiddenException('No tienes permiso para registrar o editar personal de la familia');
  }

  async findAll(soloAsignables = false) {
    return this.personalRepository.findAll(soloAsignables);
  }

  async findById(id: number) {
    const data = await this.personalRepository.findById(id);
    if (!data) {
      throw new NotFoundException(`Personal con id ${id} no encontrado`);
    }
    return data;
  }

  async create(createPersonalDto: CreatePersonalDto, usuarioId?: number, ip?: string) {
    if (createPersonalDto.tipo === 'FAMILIA') await this.exigirFamilia(usuarioId);
    return this.personalRepository.create(createPersonalDto, usuarioId, ip);
  }

  async update(id: number, updatePersonalDto: Partial<CreatePersonalDto>, usuarioId?: number, ip?: string) {
    const actual = await this.personalRepository.findById(id);
    if (actual && (actual.tipo === 'FAMILIA' || updatePersonalDto.tipo === 'FAMILIA'))
      await this.exigirFamilia(usuarioId);
    const personal = await this.personalRepository.update(id, updatePersonalDto, usuarioId, ip);
    if (!personal) {
      throw new NotFoundException(`Personal con id ${id} no encontrado`);
    }
    return personal;
  }

  async delete(id: number, usuarioId?: number, ip?: string) {
    const actual = await this.personalRepository.findById(id);
    if (actual?.tipo === 'FAMILIA') await this.exigirFamilia(usuarioId);
    const deleted = await this.personalRepository.delete(id, usuarioId, ip);
    if (!deleted) {
      throw new NotFoundException(`Personal con id ${id} no encontrado`);
    }
    return { success: true, message: 'Personal eliminado exitosamente' };
  }
}
