import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { VscFilePdf } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../../components/ui/EncabezadoPagina';
import { CampoBusqueda } from '../../../components/ui/CampoBusqueda';
import { SkeletonTarjetas } from '../../../components/ui/Skeleton';
import { TabsBar, norm } from '../../../components/panel';
import type { TabItem } from '../../../components/panel';
import {
  CarpetaVehiculo,
  ModalVistaPrevia,
  PanelActas,
  PanelGreenfield,
  categoriaInfo,
} from '../../../components/vehiculos/informacion';
import { nombreCarpeta } from '../../../components/vehiculos/informacion/CarpetaVehiculo';
import { DOCUMENTOS_GREENFIELD } from '../../../components/vehiculos/informacion';
import type {
  ActaInfo,
  DocumentoGreenfield,
  DocumentoResumen,
  DocumentoVehiculo,
  VehiculoInfo,
} from '../../../components/vehiculos/informacion';
import { informacionVehicularService } from '../../../services/vehiculos/informacionVehicular.service';
import { useTheme } from '../../../contexts/ThemeContext';
import { useToast } from '../../../contexts/ToastContext';
import { comoErrorApp } from '../../../utils/errores';

const textoDe = (v: VehiculoInfo) =>
  `${v.placa} ${v.nombre} ${v.codigo} ${v.modelo ?? ''} ${v.tipo_vehiculo ?? ''} ${v.comercial_actual ?? ''}`;

const VISTA_ACTAS = 'ACTAS';
const VISTA_GREENFIELD = 'GREENFIELD';
const esGreenfield = (id: unknown) => String(id).startsWith('greenfield:');

export const InformacionVehicularPage: React.FC = () => {
  const toast = useToast();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const [vehiculos, setVehiculos] = useState<VehiculoInfo[]>([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [tab, setTab] = useState('todos');
  const [actas, setActas] = useState<ActaInfo[]>([]);
  const [viendo, setViendo] = useState<DocumentoVehiculo | null>(null);

  useEffect(() => {
    document.title = 'Información Vehicular | Panel General';
    informacionVehicularService
      .vehiculos('')
      .then(setVehiculos)
      .catch((e) => toast.error('Error', e.message || 'No se pudieron cargar los vehículos'))
      .finally(() => setCargando(false));
    informacionVehicularService
      .actas()
      .then(setActas)
      .catch(() => undefined);
  }, []);

  const filtrados = useMemo(() => {
    const q = norm(busqueda.trim());
    return q ? vehiculos.filter((v) => norm(textoDe(v)).includes(q)) : vehiculos;
  }, [vehiculos, busqueda]);

  const actasFiltradas = useMemo(() => {
    const q = norm(busqueda.trim());
    return q ? actas.filter((a) => norm(`${a.colaborador} ${a.cargo ?? ''} ${a.placa}`).includes(q)) : actas;
  }, [actas, busqueda]);

  const tabs: TabItem[] = useMemo(() => {
    const n = (c: string) => filtrados.filter((v) => categoriaInfo(v) === c).length;
    return [
      { key: 'todos', label: 'Todos', count: filtrados.length },
      { key: 'CON_DOCS', label: 'Con documentos', count: n('CON_DOCS') },
      { key: 'SIN_DOCS', label: 'Sin documentos', count: n('SIN_DOCS') },
      { key: VISTA_ACTAS, label: 'Actas de entrega', count: actasFiltradas.length },
      { key: VISTA_GREENFIELD, label: 'Greenfield', count: DOCUMENTOS_GREENFIELD.length },
    ];
  }, [filtrados, actasFiltradas]);
  const enCarpetas = tab !== VISTA_ACTAS && tab !== VISTA_GREENFIELD;

  const carpetas = useMemo(() => {
    if (!enCarpetas) return [];
    return filtrados
      .filter((v) => tab === 'todos' || categoriaInfo(v) === tab)
      .sort((a, b) => nombreCarpeta(a).localeCompare(nombreCarpeta(b), 'es', { numeric: true }));
  }, [filtrados, tab, enCarpetas]);

  const verDocumento = (d: DocumentoResumen, v: VehiculoInfo) => setViendo({ ...d, activo_id: v.id, created_at: '' });

  const verActa = (a: ActaInfo) => setViendo(a);
  const verGreenfield = (d: DocumentoGreenfield) =>
    setViendo({
      id: `greenfield:${d.codigo}`,
      activo_id: '',
      nombre: `${d.codigo} · ${d.nombre}`,
      archivo_nombre: `${d.codigo} ${d.nombre}.pdf`,
      tamano_bytes: 0,
      created_at: '',
    });
  const archivoDe = async (d: DocumentoVehiculo): Promise<Blob> => {
    if (!esGreenfield(d.id)) return informacionVehicularService.archivo(d.id);
    const g = DOCUMENTOS_GREENFIELD.find((x) => `greenfield:${x.codigo}` === String(d.id))!;
    const r = await fetch(g.archivo);
    if (!r.ok) throw new Error('No se pudo abrir el documento');
    return r.blob();
  };
  const descargar = async (d: Pick<DocumentoVehiculo, 'id' | 'archivo_nombre'>) => {
    try {
      if (!esGreenfield(d.id)) return await informacionVehicularService.descargar(d);
      const url = URL.createObjectURL(await archivoDe(d as DocumentoVehiculo));
      const a = document.createElement('a');
      a.href = url;
      a.download = d.archivo_nombre;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error('Error', e.message || 'No se pudo descargar');
    }
  };

  const abrirFicha = (id: string, subir?: boolean) =>
    navigate(`/admin/panel/vehiculos/info/${id}${subir ? '?subir=1' : ''}`);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 font-fruitela">
      <EncabezadoPagina
        titulo="Información Vehicular"
        descripcion="Abre la carpeta de una camioneta para ver sus documentos"
        icono={VscFilePdf}
        regresarA="/admin/panel/vehiculos"
      />
      <CampoBusqueda
        tamano="grande"
        value={busqueda}
        onChange={setBusqueda}
        placeholder="Buscar vehículo por placa, nombre, tipo o responsable..."
      />

      <section className="rounded-3xl border border-stroke bg-white shadow-two dark:border-white/5 dark:bg-[#2C2C2C]">
        <div className="pt-4">
          <TabsBar tabs={tabs} activa={tab} onChange={setTab} etiqueta="Documentos" />
        </div>
        <div className="p-4 pt-10 sm:p-6 sm:pt-12">
          {tab === VISTA_ACTAS ? (
            <PanelActas
              actas={actasFiltradas}
              onVer={verActa}
              onDescargar={descargar}
              vacio={busqueda.trim() ? 'No hay actas para tu búsqueda' : undefined}
            />
          ) : tab === VISTA_GREENFIELD ? (
            <PanelGreenfield
              onVer={verGreenfield}
              onDescargar={(g) =>
                descargar({ id: `greenfield:${g.codigo}`, archivo_nombre: `${g.codigo} ${g.nombre}.pdf` })
              }
            />
          ) : cargando ? (
            <SkeletonTarjetas cantidad={6} conImagen />
          ) : carpetas.length === 0 ? (
            <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 text-center text-black/50 dark:text-white/40">
              <VscFilePdf className="h-8 w-8" />
              <p className="text-sm font-semibold">
                {busqueda.trim() ? 'No hay resultados para tu búsqueda' : 'No hay vehículos en esta vista'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] justify-items-center gap-x-8 gap-y-14">
              {carpetas.map((v, i) => (
                <CarpetaVehiculo
                  key={String(v.id)}
                  vehiculo={v}
                  oscuro={theme === 'dark'}
                  retraso={(i % 4) * 110}
                  onVerDocumento={verDocumento}
                  onAbrirFicha={abrirFicha}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <ModalVistaPrevia doc={viendo} obtener={archivoDe} onDescargar={descargar} onClose={() => setViendo(null)} />
    </div>
  );
};

export default InformacionVehicularPage;
