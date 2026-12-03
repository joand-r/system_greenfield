import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { MapaRepository } from '../repositories/mapa.repository';
import { UploadService } from '@/modules/upload/services/upload.service';
import { CARPETAS_IMAGEN } from '@/config';
import { CampaniaDto, FaseDto, LoteDto } from '../dto/trials.dto';

@Injectable()
export class MapaService {
  constructor(
    private readonly repo: MapaRepository,
    private readonly upload: UploadService,
  ) {}

  // ───────────── Campañas ─────────────
  campanias() {
    return this.repo.campanias();
  }

  async crearCampania(dto: CampaniaDto) {
    try {
      return await this.repo.crearCampania(dto);
    } catch (e: any) {
      throw this.traducir(e, 'Ya existe una campaña de ese ciclo y año');
    }
  }

  async actualizarCampania(id: number, dto: CampaniaDto) {
    try {
      const r = await this.repo.actualizarCampania(id, dto);
      if (!r) throw new NotFoundException('Campaña no encontrada');
      return r;
    } catch (e: any) {
      throw this.traducir(e, 'Ya existe una campaña de ese ciclo y año');
    }
  }

  async activarCampania(id: number) {
    const r = await this.repo.activarCampania(id);
    if (!r) throw new NotFoundException('Campaña no encontrada');
    return r;
  }

  async cerrarCampania(id: number) {
    const r = await this.repo.cerrarCampania(id);
    if (!r) throw new NotFoundException('Campaña no encontrada');
    return r;
  }

  // ───────────── Centers ─────────────
  centers() {
    return this.repo.centers();
  }

  /** Todo lo que necesita la pantalla del mapa: center + lotes con sus fases. Sin campaña indicada usa la activa. */
  async mapa(centerId: number, campaniaId?: number) {
    const center = await this.repo.center(centerId);
    if (!center) throw new NotFoundException('Center no encontrado');
    const campania = campaniaId ?? (await this.repo.campaniaActivaId());
    const lotes = await this.repo.lotes(centerId, campania);
    return { center, campania_id: campania, lotes };
  }

  async subirImagen(centerId: number, image: string) {
    if (!(await this.repo.center(centerId))) throw new NotFoundException('Center no encontrado');
    if (!/^data:image\/(png|jpe?g|webp);base64,/i.test(image)) {
      throw new BadRequestException('La imagen debe ser PNG, JPG o WEBP');
    }
    const subida = await this.upload.uploadImage(image, CARPETAS_IMAGEN.TRIALS_CENTERS);
    await this.repo.guardarImagen(centerId, subida.url, subida.width, subida.height);
    return { imagen_url: subida.url, imagen_ancho: subida.width, imagen_alto: subida.height };
  }

  // ───────────── Lotes ─────────────
  async crearLote(centerId: number, dto: LoteDto) {
    this.validarContorno(dto.contorno);
    if (!(await this.repo.center(centerId))) throw new NotFoundException('Center no encontrado');
    try {
      return await this.repo.crearLote(centerId, dto);
    } catch (e: any) {
      throw this.traducir(e, `Ya existe el lote ${dto.numero} en este center`);
    }
  }

  async actualizarLote(id: number, dto: LoteDto) {
    this.validarContorno(dto.contorno);
    try {
      const r = await this.repo.actualizarLote(id, dto);
      if (!r) throw new NotFoundException('Lote no encontrado');
      return r;
    } catch (e: any) {
      throw this.traducir(e, `Ya existe el lote ${dto.numero} en este center`);
    }
  }

  async eliminarLote(id: number) {
    try {
      if (!(await this.repo.eliminarLote(id))) throw new NotFoundException('Lote no encontrado');
    } catch (e: any) {
      throw this.traducir(e, '', 'No se puede eliminar el lote');
    }
    return { message: 'Lote eliminado' };
  }

  // ───────────── Fases ─────────────
  async crearFase(loteId: number, dto: FaseDto) {
    try {
      return await this.repo.crearFase(loteId, dto);
    } catch (e: any) {
      throw this.traducir(e, '', 'El lote o la campaña indicados no existen');
    }
  }

  async actualizarFase(id: number, dto: FaseDto) {
    try {
      const r = await this.repo.actualizarFase(id, dto);
      if (!r) throw new NotFoundException('Fase no encontrada');
      return r;
    } catch (e: any) {
      throw this.traducir(e, '', 'La campaña indicada no existe');
    }
  }

  async eliminarFase(id: number) {
    if (!(await this.repo.eliminarFase(id))) throw new NotFoundException('Fase no encontrada');
    return { message: 'Fase eliminada' };
  }

  async copiarFases(loteId: number, desde: number, hacia: number) {
    if (desde === hacia) throw new BadRequestException('Elige dos campañas distintas');
    try {
      const copiadas = await this.repo.copiarFases(loteId, desde, hacia);
      return { copiadas };
    } catch (e: any) {
      throw this.traducir(e, '', 'La campaña indicada no existe');
    }
  }

  // ───────────── Auxiliares ─────────────
  /** Puntos [x, y] entre 0 y 1 (proporción de la imagen) */
  private validarContorno(c: number[][]) {
    const ok = Array.isArray(c) && c.length >= 3 &&
      c.every((p) => Array.isArray(p) && p.length === 2 && p.every((n) => typeof n === 'number' && n >= 0 && n <= 1));
    if (!ok) throw new BadRequestException('El contorno debe tener al menos 3 puntos con valores entre 0 y 1');
  }

  /** Errores de la base (reglas de trigger, duplicados, claves foráneas) a mensajes claros */
  private traducir(e: any, duplicado: string, fk?: string) {
    if (e instanceof NotFoundException || e instanceof BadRequestException) return e;
    if (e?.code === '23505') return new BadRequestException(duplicado || 'Ya existe un registro igual');
    if (e?.code === '23503') return new BadRequestException(fk || 'Referencia inválida');
    if (e?.code === 'P0001' || e?.code === '23514') return new BadRequestException(e.message);
    return e;
  }
}
