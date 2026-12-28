import type { ErrorPg } from '@/common/tipos/errores';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { OrganizacionRepository } from '../repositories/organizacion.repository';
import { CreateCargoDto, CreateDepartamentoDto, UpdateCargoDto, UpdateDepartamentoDto } from '../dto/organizacion.dto';
import { comoErrorPg } from '@/common/tipos/errores';

@Injectable()
export class OrganizacionService {
  constructor(private readonly repo: OrganizacionRepository) {}

  obtenerTodo() {
    return this.repo.findAll();
  }

  async crearDepartamento(dto: CreateDepartamentoDto) {
    try {
      return await this.repo.crearDepartamento(dto.nombre);
    } catch (causa) {
      const e = comoErrorPg(causa);
      throw this.traducir(e, 'Ya existe un departamento con ese nombre');
    }
  }

  async actualizarDepartamento(id: number, dto: UpdateDepartamentoDto) {
    try {
      const r = await this.repo.actualizarDepartamento(id, dto.nombre, dto.estado);
      if (!r) throw new NotFoundException('Departamento no encontrado');
      return r;
    } catch (causa) {
      const e = comoErrorPg(causa);
      throw this.traducir(e, 'Ya existe un departamento con ese nombre');
    }
  }

  async eliminarDepartamento(id: number) {
    if ((await this.repo.contarCargosDeDepartamento(id)) > 0) {
      throw new BadRequestException(
        'El departamento tiene cargos. Elimina o mueve sus cargos primero, o márcalo como Inactivo.',
      );
    }
    if (!(await this.repo.eliminarDepartamento(id))) throw new NotFoundException('Departamento no encontrado');
    return { message: 'Departamento eliminado' };
  }

  async crearCargo(dto: CreateCargoDto) {
    try {
      return await this.repo.crearCargo(dto.departamento_id, dto.nombre);
    } catch (causa) {
      const e = comoErrorPg(causa);
      throw this.traducir(e, 'Ese departamento ya tiene un cargo con ese nombre');
    }
  }

  async actualizarCargo(id: number, dto: UpdateCargoDto) {
    try {
      const r = await this.repo.actualizarCargo(id, dto.nombre, dto.departamento_id, dto.estado);
      if (!r) throw new NotFoundException('Cargo no encontrado');
      return r;
    } catch (causa) {
      const e = comoErrorPg(causa);
      throw this.traducir(e, 'Ese departamento ya tiene un cargo con ese nombre');
    }
  }

  async eliminarCargo(id: number) {
    if ((await this.repo.contarPersonalDeCargo(id)) > 0) {
      throw new BadRequestException('Hay personal con este cargo. Cámbialos de cargo o marca el cargo como Inactivo.');
    }
    if (!(await this.repo.eliminarCargo(id))) throw new NotFoundException('Cargo no encontrado');
    return { message: 'Cargo eliminado' };
  }

  private traducir(e: ErrorPg, duplicado: string) {
    if (e?.code === '23505') return new BadRequestException(duplicado);
    if (e?.code === '23503') return new BadRequestException('El departamento indicado no existe');
    return e;
  }
}
