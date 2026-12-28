import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { ProveedorRepository, ProveedorEntity } from '../repositories/proveedor.repository';
import { CreateProveedorDto, UpdateProveedorDto } from '../dto/create-proveedor.dto';
import { comoErrorPg } from '@/common/tipos/errores';

@Injectable()
export class ProveedorService {
  constructor(private readonly proveedorRepository: ProveedorRepository) {}

  async obtenerProveedores(): Promise<ProveedorEntity[]> {
    return this.proveedorRepository.findAll();
  }

  async obtenerProveedorPorId(id: number): Promise<ProveedorEntity> {
    const proveedor = await this.proveedorRepository.findById(id);
    if (!proveedor) {
      throw new NotFoundException(`Proveedor con ID ${id} no encontrado`);
    }
    return proveedor;
  }

  async crearProveedor(dto: CreateProveedorDto): Promise<ProveedorEntity> {
    try {
      return await this.proveedorRepository.create(dto);
    } catch (causa) {
      const error = comoErrorPg(causa);
      if (error.code === '23505') {
        throw new BadRequestException('Ya existe un proveedor con ese NIT o nombre');
      }
      throw error;
    }
  }

  async actualizarProveedor(id: number, dto: UpdateProveedorDto): Promise<ProveedorEntity> {
    await this.obtenerProveedorPorId(id);
    try {
      return await this.proveedorRepository.update(id, dto);
    } catch (causa) {
      const error = comoErrorPg(causa);
      if (error.code === '23505') {
        throw new BadRequestException('Ya existe un proveedor con ese NIT o nombre');
      }
      throw error;
    }
  }

  async eliminarProveedor(id: number): Promise<{ message: string }> {
    await this.obtenerProveedorPorId(id);
    const count = await this.proveedorRepository.countActivosByProveedorId(id);
    if (count > 0) {
      throw new BadRequestException('No se puede eliminar el proveedor porque tiene activos asociados');
    }
    try {
      await this.proveedorRepository.delete(id);
    } catch (causa) {
      const error = comoErrorPg(causa);
      if (error.code === '23503') {
        throw new BadRequestException('No se puede eliminar el proveedor porque está en uso (activos o productos)');
      }
      throw error;
    }
    return { message: 'Proveedor eliminado exitosamente' };
  }
}
