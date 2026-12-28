import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { MarcaRepository, MarcaEntity } from '../repositories/marca.repository';
import { CreateMarcaDto, UpdateMarcaDto } from '../dto/create-marca.dto';
import { comoErrorPg } from '@/common/tipos/errores';

@Injectable()
export class MarcaService {
  constructor(private readonly marcaRepository: MarcaRepository) {}

  async obtenerMarcas(): Promise<MarcaEntity[]> {
    return this.marcaRepository.findAll();
  }

  async obtenerMarcaPorId(id: number): Promise<MarcaEntity> {
    const marca = await this.marcaRepository.findById(id);
    if (!marca) {
      throw new NotFoundException(`Marca con ID ${id} no encontrada`);
    }
    return marca;
  }

  async crearMarca(dto: CreateMarcaDto): Promise<MarcaEntity> {
    try {
      return await this.marcaRepository.create(dto.nombre, dto.descripcion);
    } catch (causa) {
      const error = comoErrorPg(causa);
      if (error.code === '23505') {
        throw new BadRequestException('Ya existe una marca con ese nombre');
      }
      throw error;
    }
  }

  async actualizarMarca(id: number, dto: UpdateMarcaDto): Promise<MarcaEntity> {
    await this.obtenerMarcaPorId(id);
    try {
      return await this.marcaRepository.update(id, dto.nombre, dto.descripcion);
    } catch (causa) {
      const error = comoErrorPg(causa);
      if (error.code === '23505') {
        throw new BadRequestException('Ya existe una marca con ese nombre');
      }
      throw error;
    }
  }

  async eliminarMarca(id: number): Promise<{ message: string }> {
    await this.obtenerMarcaPorId(id);
    const count = await this.marcaRepository.countActivosByMarcaId(id);
    if (count > 0) {
      throw new BadRequestException('No se puede eliminar la marca porque tiene activos asociados');
    }
    await this.marcaRepository.delete(id);
    return { message: 'Marca eliminada exitosamente' };
  }
}
