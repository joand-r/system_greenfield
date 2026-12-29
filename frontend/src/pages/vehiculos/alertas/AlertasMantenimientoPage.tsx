import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LiaTruckPickupSolid } from 'react-icons/lia';
import { VscBell, VscCheck, VscChecklist, VscWarning } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../../components/ui/EncabezadoPagina';
import { TarjetasFiltro } from '../../../components/ui/TarjetasFiltro';
import { EstadoPill, TablaDatos } from '../../../components/ui/TablaDatos';
import { km } from '../../../components/vehiculos/kilometraje/textos';
import { fechaCorta } from '../../../components/recepcion/fechas';
import { useToast } from '../../../contexts/ToastContext';
import { comoErrorApp } from '../../../utils/errores';
import {
  alertasMantenimientoService,
  type AlertaMantenimiento,
  type AlertasMantenimiento,
} from '../../../services/vehiculos/alertasMantenimiento.service';

type Vista = 'VENCIDO' | 'PROXIMO' | 'TODOS';

export const AlertasMantenimientoPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [datos, setDatos] = useState<AlertasMantenimiento | null>(null);
  const [cargando, setCargando] = useState(true);
  const [vista, setVista] = useState<Vista>('VENCIDO');

  useEffect(() => {
    document.title = 'Alertas | Vehículos';
    alertasMantenimientoService
      .obtener()
      .then((d) => {
        setDatos(d);
        if (!d.items.some((a) => a.estado === 'VENCIDO') && d.items.length) setVista('TODOS');
      })
      .catch((causa) => toast.error('No se pudieron cargar las alertas', comoErrorApp(causa)?.message))
      .finally(() => setCargando(false));
  }, [toast]);

  const items = useMemo(() => datos?.items ?? [], [datos]);
  const vencidos = items.filter((a) => a.estado === 'VENCIDO').length;
  const proximos = items.length - vencidos;
  const filas = useMemo(() => (vista === 'TODOS' ? items : items.filter((a) => a.estado === vista)), [items, vista]);
  const porcentaje = datos ? Math.round((1 - datos.fraccionProximo) * 100) : 15;

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscBell}
        titulo="Alertas de mantenimiento"
        regresarA="/admin/panel/vehiculos"
        meta={`Próximo: falta menos del ${porcentaje} % del intervalo`}
      />

      <TarjetasFiltro<Vista>
        etiqueta="Qué alertas mostrar"
        valor={vista}
        onChange={setVista}
        columnasMovil={1}
        opciones={[
          {
            valor: 'VENCIDO',
            titulo: 'Ya les toca',
            icono: VscWarning,
            tono: 'peligro',
            cuenta: datos ? vencidos : null,
            detalle: 'pasaron el intervalo',
          },
          {
            valor: 'PROXIMO',
            titulo: 'Cerca de tocarles',
            icono: LiaTruckPickupSolid,
            tono: 'aviso',
            cuenta: datos ? proximos : null,
            detalle: 'faltan pocos km',
          },
          {
            valor: 'TODOS',
            titulo: 'Todas',
            icono: VscChecklist,
            tono: 'primario',
            cuenta: datos ? items.length : null,
          },
        ]}
      />

      <TablaDatos<AlertaMantenimiento>
        filas={filas}
        cargando={cargando}
        clave={(a) => `${a.activo_id}-${a.servicio}`}
        busqueda={(a) => `${a.placa ?? ''} ${a.nombre} ${a.comercial_actual ?? ''} ${a.servicio}`}
        placeholder="Buscar por placa, camioneta, responsable o servicio..."
        iconoVacio={VscCheck}
        vacio={
          vista === 'PROXIMO' ? 'Ninguna camioneta está cerca de su mantenimiento.' : 'No hay alertas en esta lista.'
        }
        nombre="alertas"
        colorFila={(a) => (a.estado === 'VENCIDO' ? 'peligro' : 'aviso')}
        onFila={(a) => navigate(`/admin/panel/vehiculos/control/${a.activo_id}`)}
        columnas={[
          {
            titulo: 'Camioneta',
            render: (a) => (
              <div>
                <p className="text-sm font-bold">{a.placa ?? a.nombre}</p>
                <p className="text-xs text-body-color dark:text-body-color-dark">{a.placa ? a.nombre : ''}</p>
              </div>
            ),
          },
          { titulo: 'Asignada a', render: (a) => a.comercial_actual ?? '—', ocultarMovil: true },
          { titulo: 'Servicio', render: (a) => <span className="font-semibold">{a.servicio}</span> },
          {
            titulo: 'Km desde el último',
            derecha: true,
            className: 'whitespace-nowrap',
            render: (a) => (
              <div>
                <p className="text-sm font-bold">{km(a.km_recorridos)}</p>
                <p className="text-[11px] text-body-color dark:text-body-color-dark">de {km(a.cada_km)}</p>
              </div>
            ),
          },
          {
            titulo: 'Último servicio',
            ocultarMovil: true,
            render: (a) => (
              <div>
                <p>{a.fecha_base ? fechaCorta(a.fecha_base) : '—'}</p>
                <p className="text-[11px] text-body-color dark:text-body-color-dark">a {km(a.km_base)}</p>
              </div>
            ),
          },
          {
            titulo: 'Estado',
            render: (a) =>
              a.estado === 'VENCIDO' ? (
                <EstadoPill tono="peligro">
                  {a.km_faltan === 0 ? 'Les toca hoy' : `Pasado por ${km(Math.abs(a.km_faltan))}`}
                </EstadoPill>
              ) : (
                <EstadoPill tono="aviso">Faltan {km(a.km_faltan)}</EstadoPill>
              ),
          },
        ]}
      />
    </div>
  );
};

export default AlertasMantenimientoPage;
