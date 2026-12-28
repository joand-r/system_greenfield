import { BadRequestException, Injectable } from '@nestjs/common';
import { ReportesRepository } from '../repositories/reportes.repository';
import { GuardarSeguimientoDto } from '../dto/seguimiento.dto';
import { comoErrorPg } from '@/common/tipos/errores';

const limpio = (t?: string | null) => (t && t.trim() ? t.trim() : null);

@Injectable()
export class ReportesService {
  constructor(private readonly repo: ReportesRepository) {}

  detalleCamionetas() {
    return this.repo.detalleCamionetas();
  }

  async guardarSeguimiento(dto: GuardarSeguimientoDto, usuarioId?: number) {
    if (!dto.solicitud_id && !dto.actividad_id) throw new BadRequestException('Indica la solicitud o el mantenimiento');
    try {
      await this.repo.guardarSeguimiento(
        { solicitud_id: dto.solicitud_id, actividad_id: dto.actividad_id },
        {
          fecha_entrega_estimada: dto.fecha_entrega_estimada || null,
          observaciones: limpio(dto.observaciones),
          se_quedo_en: limpio(dto.se_quedo_en),
        },
        usuarioId,
      );
    } catch (causa) {
      const e = comoErrorPg(causa);
      if (e?.code === '23503') throw new BadRequestException('La solicitud o el mantenimiento ya no existe');
      throw e;
    }
    return (
      (await this.repo.detalleCamionetas()).find((f) =>
        dto.actividad_id
          ? String(f.actividad_id) === String(dto.actividad_id)
          : String(f.solicitud_id) === String(dto.solicitud_id) && f.origen === 'SOLICITUD',
      ) ?? null
    );
  }
}
