import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { AuditoriaService } from '@/database/auditoria.service';
import { CatalogoVehiculoRepository, CATALOGOS } from '../repositories/catalogo-vehiculo.repository';
import { comoErrorPg } from '@/common/tipos/errores';

const NOMBRES: Record<string, string> = {
  accesorio: 'Accesorio',
  tipo_mantenimiento: 'Tipo de mantenimiento',
  taller: 'Taller',
};

@Injectable()
export class CatalogoVehiculoService {
  constructor(
    private readonly repo: CatalogoVehiculoRepository,
    private readonly auditoria: AuditoriaService,
  ) {}

  listar(catalogo: string, soloActivos = false) {
    return this.repo.findAll(CATALOGOS[catalogo], soloActivos);
  }

  async obtener(catalogo: string, id: number) {
    const fila = await this.repo.findById(CATALOGOS[catalogo], id);
    if (!fila) throw new NotFoundException(`${NOMBRES[catalogo]} con ID ${id} no encontrado`);
    return fila;
  }

  async crear(catalogo: string, dto: object, usuarioId?: number, ip?: string) {
    try {
      const fila = await this.repo.create(CATALOGOS[catalogo], dto);
      await this.auditoria.registrar(null, {
        usuario_id: usuarioId,
        accion: 'INSERT',
        tabla_afectada: catalogo,
        registro_id: fila.id,
        datos_nuevos: fila,
        ip_usuario: ip,
      });
      return fila;
    } catch (causa) {
      const e = comoErrorPg(causa);
      if (e.code === '23505') throw new BadRequestException(`Ya existe un registro con ese nombre`);
      throw e;
    }
  }

  async actualizar(catalogo: string, id: number, dto: object, usuarioId?: number, ip?: string) {
    const antes = await this.obtener(catalogo, id);
    try {
      const fila = await this.repo.update(CATALOGOS[catalogo], id, dto);
      await this.auditoria.registrar(null, {
        usuario_id: usuarioId,
        accion: 'UPDATE',
        tabla_afectada: catalogo,
        registro_id: id,
        datos_anteriores: antes,
        datos_nuevos: fila,
        ip_usuario: ip,
      });
      return fila;
    } catch (causa) {
      const e = comoErrorPg(causa);
      if (e.code === '23505') throw new BadRequestException(`Ya existe un registro con ese nombre`);
      throw e;
    }
  }

  async eliminar(catalogo: string, id: number, usuarioId?: number, ip?: string) {
    const antes = await this.obtener(catalogo, id);
    const usos = await this.repo.contarUsos(CATALOGOS[catalogo], id);
    if (usos > 0) {
      throw new BadRequestException(
        `No se puede eliminar: está usado en ${usos} registro(s) de actividades. Márcalo como INACTIVO para dejar de usarlo.`,
      );
    }
    await this.repo.delete(CATALOGOS[catalogo], id);
    await this.auditoria.registrar(null, {
      usuario_id: usuarioId,
      accion: 'DELETE',
      tabla_afectada: catalogo,
      registro_id: id,
      datos_anteriores: antes,
      ip_usuario: ip,
    });
    return { message: `${NOMBRES[catalogo]} eliminado exitosamente` };
  }
}
