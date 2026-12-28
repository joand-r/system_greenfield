import { Injectable } from '@nestjs/common';
import { PermisosService } from '@/modules/administracion/permisos/services/permisos.service';
import { Alcance } from '../domain/alcance';
import { EstadoRepository } from '../repositories/estado.repository';

@Injectable()
export class EstadoService {
  constructor(
    private readonly repo: EstadoRepository,
    private readonly permisos: PermisosService,
  ) {}

  async alcance(u: { id: number }): Promise<Alcance> {
    const [veTodas, verCostos, aprueba, personalId] = await Promise.all([
      this.permisos.tieneAcceso(u.id, 'prop_todas'),
      this.permisos.tieneAcceso(u.id, 'prop_costos'),
      this.permisos.tieneAcceso(u.id, 'prop_solicitudes_aprobar'),
      this.repo.personalDeUsuario(u.id),
    ]);
    const lugarIds = veTodas
      ? await this.repo.todasLasPropiedades()
      : await this.repo.propiedadesDePersonal(personalId);
    return { userId: u.id, personalId, veTodas: !!veTodas, verCostos: !!verCostos, aprueba: !!aprueba, lugarIds };
  }

  async estado(u: { id: number }) {
    const a = await this.alcance(u);
    const L = a.lugarIds;
    const C = a.verCostos;

    const [
      propiedades,
      personal,
      proveedores,
      talleres,
      activosDisponibles,
      listas,
      depositos,
      items,
      entradas,
      salidas,
      traspasos,
      ajustes,
      incidentes,
      conteos,
      equipos,
      bitacora,
      planTareas,
      mantenimientos,
      cargas,
      lotes,
      campanas,
      lotesCampana,
      personas,
      solicitudes,
    ] = await Promise.all([
      this.repo.propiedades(L),
      this.repo.personal(),
      this.repo.proveedores(),
      this.repo.talleres(),
      this.repo.activosDisponibles(),
      this.repo.listas(),
      this.repo.depositos(L),
      this.repo.items(),
      this.repo.entradas(L, C),
      this.repo.salidas(L),
      this.repo.traspasos(L),
      this.repo.ajustes(L),
      this.repo.incidentes(L, C),
      this.repo.conteos(L),
      this.repo.equipos(L),
      this.repo.bitacora(L),
      this.repo.planTareas(L),
      this.repo.mantenimientos(L),
      this.repo.cargas(L),
      this.repo.lotes(L),
      this.repo.campanas(),
      this.repo.lotesCampana(L),
      this.repo.personas(L),
      this.repo.solicitudes(L, C || a.aprueba, a.userId, a.aprueba),
    ]);

    return {
      miPersonalId: a.personalId,
      propiedades,
      personal,
      proveedores,
      talleres,
      activosDisponibles,
      listas,
      depositos,
      items: items.map(({ compatClases, compatEquipos, ...i }) => ({
        ...i,
        compat:
          compatClases.length || compatEquipos.length ? { claseIds: compatClases, equipoIds: compatEquipos } : null,
      })),
      entradas,
      salidas,
      traspasos,
      ajustes,
      incidentes,
      conteos,
      equipos,
      bitacora,
      planTareas,
      mantenimientos,
      cargas,
      lotes,
      campanas,
      lotesCampana,
      personas,
      solicitudes,
    };
  }
}
