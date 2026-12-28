import { Injectable, NotFoundException } from '@nestjs/common';
import { LineaRepository } from '../repositories/linea.repository';
import { CreateLineaDto, DatosLinea, EstadoCelularDto } from '../dto/create-linea.dto';

@Injectable()
export class LineaService {
  constructor(private readonly lineaRepository: LineaRepository) {}

  async findAll(params: Record<string, string>) {
    return this.lineaRepository.findAll(params);
  }

  async findById(id: number) {
    const linea = await this.lineaRepository.findById(id);
    if (!linea) {
      throw new NotFoundException(`Línea con id ${id} no encontrada`);
    }
    return linea;
  }

  async create(createLineaDto: CreateLineaDto, usuarioId?: number, ip?: string) {
    return this.lineaRepository.create(createLineaDto, usuarioId, ip);
  }

  async update(id: number, updateLineaDto: DatosLinea, usuarioId?: number, ip?: string) {
    return this.lineaRepository.update(id, updateLineaDto, usuarioId, ip);
  }

  async delete(id: number, usuarioId?: number, ip?: string) {
    const deleted = await this.lineaRepository.delete(id, usuarioId, ip);
    if (!deleted) {
      throw new NotFoundException(`Línea con id ${id} no encontrada`);
    }
    return { success: true, message: 'Línea eliminada exitosamente' };
  }

  async transferir(id: number, personalNuevoId: number, motivo?: string, usuarioId?: number, ip?: string) {
    return this.lineaRepository.transferir(id, personalNuevoId, motivo, usuarioId, ip);
  }

  async cambiarPlan(id: number, planNuevoId: number, motivo?: string, usuarioId?: number, ip?: string) {
    return this.lineaRepository.cambiarPlan(id, planNuevoId, motivo, usuarioId, ip);
  }

  async cambiarEquipo(id: number, activoNuevoId?: number | null, motivo?: string, usuarioId?: number, ip?: string) {
    return this.lineaRepository.cambiarEquipo(id, activoNuevoId, motivo, usuarioId, ip);
  }

  async darDeBaja(id: number, motivoBaja: string, fechaBaja?: string, usuarioId?: number, ip?: string) {
    return this.lineaRepository.darDeBaja(id, motivoBaja, fechaBaja, usuarioId, ip);
  }

  async getCelulares(filters: Record<string, string>) {
    return this.lineaRepository.getCelularesLineas(filters);
  }

  async getCelularById(id: number) {
    const cel = await this.lineaRepository.getCelularPorId(id);
    if (!cel) {
      throw new NotFoundException('Celular no encontrado');
    }
    return cel;
  }

  async actualizarEstadoCelular(id: number, dto: EstadoCelularDto, usuarioId?: number, ip?: string) {
    return this.lineaRepository.actualizarEstadoCelular(id, dto, usuarioId, ip);
  }

  async darDeBajaCelular(id: number, motivoBaja: string, fechaBaja?: string, usuarioId?: number, ip?: string) {
    return this.lineaRepository.darDeBajaCelular(id, motivoBaja, fechaBaja, usuarioId, ip);
  }

  async getHistorial(id: number) {
    return this.lineaRepository.getHistorialLinea(id);
  }

  async getEstadisticas() {
    return this.lineaRepository.getEstadisticas();
  }
}
