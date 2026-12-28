import React, { useEffect, useMemo, useState } from 'react';
import { VscCalendar, VscCallOutgoing, VscChecklist, VscOrganization, VscWarning } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { Pestanas } from '../../components/ui/Pestanas';
import { TablaDatos, EstadoPill, type Columna } from '../../components/ui/TablaDatos';
import { TarjetasFiltro } from '../../components/ui/TarjetasFiltro';
import { ModalFichaPersonal } from '../../components/recepcion/ModalFichaPersonal';
import { DIAS_AVISO, diasHastaCumple, edad, estadoVencimiento, fechaCorta } from '../../components/recepcion/fechas';
import { personalRecepcionService, type Persona } from '../../services/recepcion/personal.service';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { comoErrorApp } from '../../utils/errores';
import { ETIQUETA_TIPO_PLURAL, PERMISO_FAMILIA, tiposVisibles, type TipoPersonal } from '../../utils/tipoPersonal';

type Filtro = 'todos' | 'cumple' | 'vencimiento' | 'incompleta';

const vacio = <span className="text-body-color dark:text-body-color-dark">—</span>;
const activa = (p: Persona) => p.estado === 'ACTIVO';
const cumpleCerca = (p: Persona) =>
  activa(p) && !!p.fechaNacimiento && diasHastaCumple(p.fechaNacimiento) <= DIAS_AVISO;
const documentos = (p: Persona) =>
  [
    { titulo: 'Carnet', vence: p.carnetVence, estado: estadoVencimiento(p.carnetVence, false) },
    { titulo: 'Licencia', vence: p.licenciaVence, estado: estadoVencimiento(p.licenciaVence, true) },
  ].filter((d) => d.vence);
const vencimientoAtender = (p: Persona) => activa(p) && documentos(p).some((d) => d.estado.tono !== 'ok');
const hayVencido = (p: Persona) => documentos(p).some((d) => d.estado.tono === 'peligro');
const incompleta = (p: Persona) => activa(p) && (!p.fechaNacimiento || !p.celularPersonal || !p.emergenciaNombre);

export const PersonalPage: React.FC = () => {
  const { tienePermiso } = useAuth();
  const toast = useToast();
  const tipos = tiposVisibles(tienePermiso(PERMISO_FAMILIA));
  const [tipo, setTipo] = useState<TipoPersonal>('GREENFIELD');
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [cargando, setCargando] = useState(true);
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [abierta, setAbierta] = useState<number | null>(null);

  const cargar = async () => {
    try {
      setPersonas(await personalRecepcionService.listar());
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error('No se pudo cargar el personal', e?.message);
    } finally {
      setCargando(false);
    }
  };
  useEffect(() => {
    document.title = 'Personal | Recepción';
    cargar();
  }, []);

  const delTipo = useMemo(() => personas.filter((p) => p.tipo === tipo), [personas, tipo]);
  const cuenta = (f: Filtro) =>
    delTipo.filter(
      (p) =>
        f === 'todos' ||
        (f === 'cumple' ? cumpleCerca(p) : f === 'vencimiento' ? vencimientoAtender(p) : incompleta(p)),
    ).length;
  const filas = useMemo(() => {
    const lista = delTipo.filter(
      (p) =>
        filtro === 'todos' ||
        (filtro === 'cumple' ? cumpleCerca(p) : filtro === 'vencimiento' ? vencimientoAtender(p) : incompleta(p)),
    );
    return filtro === 'cumple'
      ? [...lista].sort((a, b) => diasHastaCumple(a.fechaNacimiento!) - diasHastaCumple(b.fechaNacimiento!))
      : lista;
  }, [delTipo, filtro]);
  const seleccionada = abierta != null ? personas.find((p) => p.id === abierta) : undefined;

  const columnas: Columna<Persona>[] = [
    {
      titulo: 'Persona',
      render: (p) => (
        <div>
          <p className="font-bold text-primary dark:text-white">{p.nombre}</p>
          <p className="text-[11px] text-body-color dark:text-body-color-dark">
            {p.tipo === 'FAMILIA' ? 'Familia' : [p.cargo, p.departamento].filter(Boolean).join(' · ')}
          </p>
        </div>
      ),
    },
    {
      titulo: 'Celulares',
      render: (p) =>
        p.celularPersonal || p.celularCorporativo ? (
          <div className="space-y-0.5">
            {p.celularPersonal && (
              <a
                href={`tel:${p.celularPersonal}`}
                onClick={(e) => e.stopPropagation()}
                className="flex items-center gap-1.5 font-semibold text-black hover:text-primary dark:text-white"
              >
                <VscCallOutgoing className="h-3.5 w-3.5 text-body-color" /> {p.celularPersonal}
              </a>
            )}
            {p.celularCorporativo && (
              <a
                href={`tel:${p.celularCorporativo}`}
                onClick={(e) => e.stopPropagation()}
                className="flex items-center gap-1.5 text-[11px] text-body-color hover:text-primary dark:text-body-color-dark"
              >
                <VscCallOutgoing className="h-3 w-3" /> {p.celularCorporativo} · corporativo
              </a>
            )}
          </div>
        ) : (
          vacio
        ),
    },
    {
      titulo: 'Emergencia',
      render: (p) =>
        p.emergenciaNombre ? (
          <div>
            <p className="font-semibold text-black dark:text-white">{p.emergenciaNombre}</p>
            <a
              href={`tel:${p.emergenciaTelefono}`}
              onClick={(e) => e.stopPropagation()}
              className="text-[11px] text-body-color hover:text-primary dark:text-body-color-dark"
            >
              {p.emergenciaTelefono}
            </a>
          </div>
        ) : (
          vacio
        ),
    },
    {
      titulo: 'Cumpleaños',
      render: (p) => {
        if (!p.fechaNacimiento) return vacio;
        const d = diasHastaCumple(p.fechaNacimiento);
        return (
          <div className="space-y-0.5">
            <p className="font-semibold text-black dark:text-white">
              {fechaCorta(p.fechaNacimiento)}{' '}
              <span className="font-normal text-body-color dark:text-body-color-dark">
                · {edad(p.fechaNacimiento)} años
              </span>
            </p>
            {d <= DIAS_AVISO && activa(p) && (
              <EstadoPill tono="violeta">{d === 0 ? 'Hoy' : d === 1 ? 'Mañana' : `En ${d} días`}</EstadoPill>
            )}
          </div>
        );
      },
    },
    {
      titulo: 'Vencimientos',
      render: (p) => {
        const docs = documentos(p);
        if (docs.length === 0) return vacio;
        return (
          <div className="space-y-1">
            {docs.map((d) => (
              <div key={d.titulo} className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-body-color dark:text-body-color-dark">
                  {d.titulo} · {fechaCorta(d.vence)}
                </span>
                {d.estado.tono !== 'ok' && <EstadoPill tono={d.estado.tono}>{d.estado.texto}</EstadoPill>}
              </div>
            ))}
          </div>
        );
      },
    },
    {
      titulo: 'PDF',
      render: (p) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <EstadoPill tono={p.tieneCarnet ? 'ok' : 'neutro'}>Carnet</EstadoPill>
          <EstadoPill tono={p.tieneLicencia ? 'ok' : 'neutro'}>Licencia</EstadoPill>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina icono={VscOrganization} titulo="Personal" regresarA={false} />

      <Pestanas<TipoPersonal>
        ariaLabel="Tipo de personal"
        valor={tipo}
        onCambio={(t) => {
          setTipo(t);
          setFiltro('todos');
        }}
        opciones={tipos.map((t) => ({
          id: t,
          label: ETIQUETA_TIPO_PLURAL[t],
          cantidad: personas.filter((p) => p.tipo === t).length,
        }))}
      />

      <TarjetasFiltro<Filtro>
        etiqueta="Filtrar"
        valor={filtro}
        onChange={(v) => setFiltro(v === filtro ? 'todos' : v)}
        opciones={[
          {
            valor: 'cumple',
            titulo: 'Cumpleaños',
            detalle: 'próximos 30 días',
            icono: VscCalendar,
            tono: 'violeta',
            cuenta: cuenta('cumple'),
          },
          {
            valor: 'vencimiento',
            titulo: 'Vencimientos',
            detalle: 'carnet y licencia',
            icono: VscWarning,
            tono: 'aviso',
            cuenta: cuenta('vencimiento'),
          },
          {
            valor: 'incompleta',
            titulo: 'Incompletas',
            detalle: 'faltan datos',
            icono: VscChecklist,
            tono: 'info',
            cuenta: cuenta('incompleta'),
          },
        ]}
      />

      <TablaDatos
        filas={filas}
        columnas={columnas}
        cargando={cargando}
        clave={(p) => p.id}
        onFila={(p) => setAbierta(p.id)}
        colorFila={(p) =>
          !activa(p)
            ? 'neutro'
            : vencimientoAtender(p)
              ? hayVencido(p)
                ? 'peligro'
                : 'aviso'
              : cumpleCerca(p)
                ? 'violeta'
                : 'primario'
        }
        claseFila={(p) => (activa(p) ? '' : 'opacity-60')}
        busqueda={(p) =>
          `${p.nombre} ${p.cargo ?? ''} ${p.departamento ?? ''} ${p.ci ?? ''} ${p.celularPersonal ?? ''} ${p.celularCorporativo ?? ''} ${p.emergenciaNombre ?? ''}`
        }
        placeholder="Buscar por nombre, cargo, CI o celular..."
        iconoVacio={VscOrganization}
        nombre="personas"
        vacio={delTipo.length === 0 ? 'Todavía no hay personas de este tipo.' : 'No hay personas en este filtro.'}
      />

      {seleccionada && <ModalFichaPersonal persona={seleccionada} onClose={() => setAbierta(null)} onCambio={cargar} />}
    </div>
  );
};

export default PersonalPage;
