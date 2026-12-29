import {
  BadGatewayException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { entorno } from '@/config';
import { KilometrajeRepository } from '../repositories/kilometraje.repository';
import { GoogleSheetsLector } from '../hoja/google-sheets.lector';
import type { DiagnosticoHoja } from '../domain/hoja';
import { DIAS_AL_DIA, diasDesde, evaluarLecturas, situacionKm } from '../domain/lecturas';
import type { AccionRevision } from '../dto/kilometraje.dto';
import type { Fila } from '@/database/fila';

type Origen = 'MANUAL' | 'AUTO';

export const hoyEnBolivia = (ahora = new Date()): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/La_Paz' }).format(ahora);

const LECTURAS_MINIMAS_PARA_PROTEGER = 20;
const PROPORCION_MAXIMA_AUTOMATICA = 0.5;

@Injectable()
export class KilometrajeService {
  private readonly logger = new Logger(KilometrajeService.name);
  private enCurso = false;
  private diagnosticoHoja: DiagnosticoHoja | null = null;

  constructor(
    private readonly repo: KilometrajeRepository,
    private readonly hoja: GoogleSheetsLector,
  ) {}

  private aVehiculoKm(f: Fila, hoy: string) {
    return {
      id: f.id,
      placa: f.placa,
      nombre: f.nombre,
      modelo: f.modelo,
      situacion: f.situacion,
      asignadoA: f.asignadoA,
      kmActual: f.km ?? null,
      fechaUltima: f.fechaUltima ?? null,
      diasSinLectura: f.fechaUltima ? diasDesde(f.fechaUltima, hoy) : null,
      estadoKm: situacionKm(f.fechaUltima, hoy),
      responsableUltimo: f.responsableUltimo ?? null,
      pendientes: f.pendientes,
      fuenteKm: f.fuenteKm ?? null,
    };
  }

  async resumen() {
    const [filas, ultima, porRevisar] = await Promise.all([
      this.repo.resumenVehiculos(),
      this.repo.ultimaSincronizacion(),
      this.repo.contarPorRevisar(),
    ]);
    const hoy = hoyEnBolivia();
    const vehiculos = filas.map((f) => this.aVehiculoKm(f, hoy));
    const alDia = vehiculos.filter((v) => v.estadoKm === 'AL_DIA').length;
    return {
      configurada: entorno.hojaKilometraje.configurada,
      diasAlDia: DIAS_AL_DIA,
      ultimaSincronizacion: ultima,
      diagnosticoHoja: this.diagnosticoHoja,
      totales: { asignadas: vehiculos.length, alDia, desactualizadas: vehiculos.length - alDia, porRevisar },
      vehiculos,
    };
  }

  porRevisar() {
    return this.repo.porRevisar(2000);
  }

  async historial(activoId: number) {
    const [fila, lecturas] = await Promise.all([
      this.repo.resumenVehiculos(activoId),
      this.repo.historial(activoId, 300),
    ]);
    if (!fila[0]) throw new NotFoundException('Vehículo no encontrado');
    return { vehiculo: this.aVehiculoKm(fila[0], hoyEnBolivia()), lecturas };
  }

  cargas(desde: string, hasta: string) {
    return this.repo.cargas(desde.slice(0, 10), hasta.slice(0, 10), 5000);
  }

  async revisar(id: number, accion: AccionRevision, usuarioId: number | null) {
    const revision = accion === 'APROBAR' ? 'APROBADA' : accion === 'DESCARTAR' ? 'DESCARTADA' : null;
    if (!(await this.repo.marcarRevision(id, revision, revision ? usuarioId : null))) {
      throw new NotFoundException('Lectura no encontrada');
    }
    await this.reevaluar();
    return { ok: true };
  }

  async sincronizar(origen: Origen, usuarioId: number | null = null) {
    if (!this.hoja.configurada) {
      throw new ServiceUnavailableException('La hoja de kilometraje aún no está configurada en el servidor');
    }
    if (this.enCurso) throw new ConflictException('Ya hay una sincronización en curso');
    this.enCurso = true;
    const id = await this.repo.abrirSincronizacion(origen, usuarioId);
    try {
      const { filas, diagnostico } = await this.hoja.leerConDiagnostico();
      const vehiculos = new Map((await this.repo.vehiculosPorPlaca()).map((v) => [v.placa, v.activoId]));
      const nuevas = await this.repo.guardarFilas(
        filas.map((f) => ({ ...f, activoId: f.placa ? (vehiculos.get(f.placa) ?? null) : null })),
      );
      await this.retirarFilasQuitadas(
        filas.map((f) => f.fuenteId),
        origen,
        diagnostico,
      );
      this.diagnosticoHoja = diagnostico;
      await this.reevaluar();
      await this.repo.cerrarSincronizacion(id, filas.length, nuevas, null);
      return { leidas: filas.length, nuevas, eliminadas: diagnostico.eliminadas, diagnostico };
    } catch (causa) {
      const mensaje = causa instanceof Error ? causa.message : 'Error desconocido';
      await this.repo.cerrarSincronizacion(id, null, null, mensaje.slice(0, 500));
      this.logger.error(`Sincronización de kilometraje fallida: ${mensaje}`);
      throw new BadGatewayException(`No se pudo leer la hoja: ${mensaje}`);
    } finally {
      this.enCurso = false;
    }
  }

  async sincronizarSiHaceFalta(): Promise<void> {
    const minutos = entorno.hojaKilometraje.minutosEntreLecturas;
    if (!minutos || !this.hoja.configurada) return;
    const ultima = await this.repo.ultimaSincronizacionCorrecta();
    if (ultima && Date.now() - ultima.getTime() < minutos * 60_000 * 0.9) return;
    await this.sincronizar('AUTO');
  }

  private async retirarFilasQuitadas(ids: string[], origen: Origen, diagnostico: DiagnosticoHoja): Promise<void> {
    if (!ids.length) return;
    const [guardadas, ausentes] = await Promise.all([this.repo.contarLecturas(), this.repo.contarAusentes(ids)]);
    if (!ausentes) return;
    const demasiadas =
      guardadas >= LECTURAS_MINIMAS_PARA_PROTEGER && ausentes > guardadas * PROPORCION_MAXIMA_AUTOMATICA;
    if (origen === 'AUTO' && demasiadas) {
      diagnostico.eliminacionOmitida = ausentes;
      this.logger.warn(
        `La hoja ya no trae ${ausentes} de ${guardadas} lecturas guardadas; no se borran solas, hace falta una lectura manual`,
      );
      return;
    }
    diagnostico.eliminadas = await this.repo.eliminarAusentes(ids);
  }

  private async reevaluar(): Promise<void> {
    const [lecturas, actuales] = await Promise.all([this.repo.lecturasParaEvaluar(), this.repo.estadosActuales()]);
    const antes = new Map(actuales.map((a) => [a.id, a]));
    const cambios = evaluarLecturas(lecturas).filter((e) => {
      const a = antes.get(e.id);
      return !a || a.estado !== e.estado || a.motivo !== e.motivo;
    });
    await this.repo.actualizarEstados(cambios);
  }
}
