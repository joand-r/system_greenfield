import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { ComentarioRepository } from '../repositories/comentario.repository';
import { CreateComentarioDto } from '../dto/create-comentario.dto';

const VENTANA_MS = 10 * 60 * 1000; // 10 minutos
const MAX_POR_VENTANA = 5;

@Injectable()
export class ComentarioService {
  // Límite simple por IP en memoria (suficiente para un servidor único)
  private readonly intentos = new Map<string, number[]>();

  constructor(private readonly comentarioRepository: ComentarioRepository) {}

  private limitar(ip: string) {
    const ahora = Date.now();
    const recientes = (this.intentos.get(ip) || []).filter((t) => ahora - t < VENTANA_MS);
    if (recientes.length >= MAX_POR_VENTANA) {
      throw new HttpException(
        'Enviaste muchos comentarios seguidos. Intenta de nuevo en unos minutos.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    recientes.push(ahora);
    this.intentos.set(ip, recientes);
  }

  async crear(dto: CreateComentarioDto, ip: string) {
    // Si el campo trampa viene lleno es un bot: respondemos "ok" sin guardar
    if (dto.sitio && dto.sitio.trim() !== '') {
      return { ok: true };
    }
    this.limitar(ip || 'desconocida');

    await this.comentarioRepository.create(
      dto.nombre?.trim() || null,
      dto.email?.trim().toLowerCase() || null,
      dto.mensaje.trim(),
      ip || null,
    );
    return { ok: true };
  }

  async listar() {
    return this.comentarioRepository.findAll();
  }
}
