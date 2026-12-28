import { Injectable } from '@nestjs/common';
import { BitacoraRepository, FiltrosBitacora } from '../repositories/bitacora.repository';
import { EstadoService } from './estado.service';

@Injectable()
export class BitacoraService {
  constructor(
    private readonly repo: BitacoraRepository,
    private readonly estado: EstadoService,
  ) {}

  async registros(u: { id: number }, f: FiltrosBitacora) {
    const a = await this.estado.alcance(u);
    const registros = await this.repo.registros(a.lugarIds, a.veTodas, f);
    const usuarios = new Map<number, { id: number; nombre: string; rol: string }>();
    registros.forEach((r) => usuarios.set(r.usuarioId, { id: r.usuarioId, nombre: r.usuario, rol: r.rol }));
    return { registros, usuarios: [...usuarios.values()].sort((x, y) => x.nombre.localeCompare(y.nombre)) };
  }
}
