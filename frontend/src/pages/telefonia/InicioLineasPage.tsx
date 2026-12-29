import React, { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { VscAccount, VscDeviceMobile, VscGraph, VscHome, VscMail, VscTag } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { Boton } from '../../components/ui/Boton';
import { SkeletonTabla } from '../../components/ui/Skeleton';
import { Kpi } from '../../components/propiedades/comunes';
import { BarraApilada, Panel, Ranking, type Segmento } from '../../components/propiedades/graficos/GraficosProp';
import { VerTodo } from '../../components/inicio/listas';
import { useDatosLineas } from '../../components/telefonia/reportes/datos';

const num = (n: number) => n.toLocaleString('es-BO', { maximumFractionDigits: 0 });
const bs = (n: number) => `Bs ${n.toLocaleString('es-BO', { maximumFractionDigits: 0 })}`;

const COLOR_LINEA: Record<string, { texto: string; color: string }> = {
  ACTIVA: { texto: 'Activas', color: '#12805a' },
  DISPONIBLE: { texto: 'Disponibles', color: '#3b82f6' },
  BAJA: { texto: 'De baja', color: '#94a3b8' },
};
const COLOR_CELULAR: Record<string, { texto: string; color: string }> = {
  ACTIVO: { texto: 'En servicio', color: '#12805a' },
  DISPONIBLE: { texto: 'Disponibles', color: '#3b82f6' },
  DESHABILITADO: { texto: 'Deshabilitados', color: '#f59e0b' },
  BAJA: { texto: 'De baja', color: '#94a3b8' },
};

const segmentos = (valores: string[], tabla: Record<string, { texto: string; color: string }>): Segmento[] =>
  Object.entries(tabla).map(([k, t]) => ({
    etiqueta: t.texto,
    color: t.color,
    valor: valores.filter((v) => v === k).length,
  }));

export const InicioLineasPage: React.FC = () => {
  const navigate = useNavigate();
  const { datos, cargando, verLineas, verCelulares } = useDatosLineas();

  useEffect(() => {
    document.title = 'Inicio | Líneas';
  }, []);

  const r = useMemo(() => {
    if (!datos) return null;
    const activas = datos.lineas.filter((l) => l.estado === 'ACTIVA');
    const costo = (l: { plan_costo?: number }) => Number(l.plan_costo ?? 0);
    const sumar = (clave: (l: (typeof activas)[number]) => string) => {
      const m = new Map<string, { n: number; costo: number }>();
      activas.forEach((l) => {
        const k = clave(l);
        const x = m.get(k) ?? { n: 0, costo: 0 };
        x.n += 1;
        x.costo += costo(l);
        m.set(k, x);
      });
      return [...m.entries()]
        .sort((a, b) => b[1].costo - a[1].costo || b[1].n - a[1].n)
        .slice(0, 6)
        .map(([k, x]) => ({
          clave: k,
          etiqueta: k,
          valor: x.costo || x.n,
          texto: `${num(x.n)} línea${x.n === 1 ? '' : 's'} · ${bs(x.costo)}`,
        }));
    };
    const celulares = datos.celulares;
    return {
      activas: activas.length,
      total: datos.lineas.length,
      costo: activas.reduce((t, l) => t + costo(l), 0),
      disponibles: datos.lineas.filter((l) => l.estado === 'DISPONIBLE').length,
      responsables: new Set(activas.map((l) => l.personal_id).filter(Boolean)).size,
      celularesLibres: celulares.filter((c) => c.estado_operativo === 'DISPONIBLE').length,
      celulares: celulares.length,
      porTelefonia: sumar((l) => l.telefonia_nombre ?? 'Sin telefonía'),
      porPlan: sumar((l) => l.plan_nombre ?? 'Sin plan'),
      estadosLinea: segmentos(
        datos.lineas.map((l) => l.estado),
        COLOR_LINEA,
      ),
      estadosCelular: segmentos(
        celulares.map((c) => c.estado_operativo),
        COLOR_CELULAR,
      ),
    };
  }, [datos]);

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscHome}
        titulo="Líneas Telefónicas"
        regresarA={false}
        acciones={
          <Boton variante="secondary" icono={VscGraph} onClick={() => navigate('/admin/lineas/reportes')}>
            Reportes
          </Boton>
        }
      />

      {cargando || !r ? (
        <div className="tarjeta">
          <SkeletonTabla sinMarco filas={4} columnas={3} />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4">
            {verLineas && (
              <Kpi
                icono={VscDeviceMobile}
                etiqueta="Líneas activas"
                valor={num(r.activas)}
                pie={`de ${num(r.total)} registradas`}
              />
            )}
            {verLineas && (
              <Kpi icono={VscTag} etiqueta="Costo mensual" valor={bs(r.costo)} pie="Planes de las líneas activas" />
            )}
            {verLineas && (
              <Kpi
                icono={VscAccount}
                etiqueta="Responsables"
                valor={num(r.responsables)}
                pie={`${num(r.disponibles)} línea${r.disponibles === 1 ? '' : 's'} sin asignar`}
              />
            )}
            {verCelulares && (
              <Kpi
                icono={VscMail}
                etiqueta="Celulares disponibles"
                valor={num(r.celularesLibres)}
                pie={`de ${num(r.celulares)} celulares`}
              />
            )}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {verLineas && (
              <Panel
                titulo="Costo mensual por telefonía"
                subtitulo="Líneas activas y lo que cuestan sus planes"
                derecha={<VerTodo a="/admin/lineas/telefonias" />}
              >
                <Ranking filas={r.porTelefonia} vacio="Todavía no hay líneas activas." />
              </Panel>
            )}
            {verLineas && (
              <Panel
                titulo="Planes más usados"
                subtitulo="Por costo mensual"
                derecha={<VerTodo a="/admin/lineas/planes" />}
              >
                <Ranking filas={r.porPlan} vacio="Todavía no hay líneas activas." />
              </Panel>
            )}
            {verLineas && (
              <Panel titulo="Líneas por estado" derecha={<VerTodo a="/admin/lineas" />}>
                <BarraApilada segmentos={r.estadosLinea} vacio="Todavía no hay líneas registradas." />
              </Panel>
            )}
            {verCelulares && (
              <Panel titulo="Celulares por estado" derecha={<VerTodo a="/admin/lineas/celulares" />}>
                <BarraApilada segmentos={r.estadosCelular} vacio="Todavía no hay celulares registrados." />
              </Panel>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default InicioLineasPage;
