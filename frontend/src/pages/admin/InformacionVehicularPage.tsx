import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { VscFilePdf } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { CampoBusqueda } from '../../components/ui/CampoBusqueda';
import { SkeletonTarjetas } from '../../components/ui/Skeleton';
import { SIN_GRUPO, TabsBar, norm } from '../../components/panel';
import type { TabItem } from '../../components/panel';
import { CarpetaVehiculo, ModalVistaPrevia, PanelActas, PanelGreenfield, categoriaInfo } from '../../components/informacion';
import { DOCUMENTOS_GREENFIELD } from '../../components/informacion';
import type { ActaInfo, DocumentoGreenfield, DocumentoResumen, DocumentoVehiculo, VehiculoInfo } from '../../components/informacion';
import { informacionVehicularService } from '../../services/informacionVehicular.service';
import { useTheme } from '../../contexts/ThemeContext';
import { useToast } from '../../contexts/ToastContext';

const textoDe = (v: VehiculoInfo) => `${v.placa} ${v.nombre} ${v.codigo} ${v.modelo ?? ''} ${v.tipo_vehiculo ?? ''} ${v.comercial_actual ?? ''}`;

/** Vistas que no son carpetas de camionetas */
const VISTA_ACTAS = 'ACTAS';
const VISTA_GREENFIELD = 'GREENFIELD';
const esGreenfield = (id: unknown) => String(id).startsWith('greenfield:');

/** Información Vehicular: una carpeta por camioneta, con sus documentos adentro. Al abrir una carpeta se ven sus PDF. */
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
    informacionVehicularService.actas().then(setActas).catch(() => undefined);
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

  // Secciones por tipo de vehículo
  const secciones = useMemo(() => {
    if (!enCarpetas) return [];
    const tipos = Array.from(new Set(filtrados.map((v) => v.tipo_vehiculo || SIN_GRUPO))).sort((a, b) => (a === SIN_GRUPO ? 1 : b === SIN_GRUPO ? -1 : a.localeCompare(b)));
    return tipos
      .map((g) => ({ key: g, titulo: g === SIN_GRUPO ? 'Sin tipo' : g, items: filtrados.filter((v) => (v.tipo_vehiculo || SIN_GRUPO) === g && (tab === 'todos' || categoriaInfo(v) === tab)) }))
      .filter((s) => s.items.length > 0);
  }, [filtrados, tab]);

  const verDocumento = (d: DocumentoResumen, v: VehiculoInfo) =>
    setViendo({ ...d, activo_id: v.id, created_at: '' });

  const verActa = (a: ActaInfo) => setViendo(a);
  const verGreenfield = (d: DocumentoGreenfield) => setViendo({ id: `greenfield:${d.codigo}`, activo_id: '', nombre: `${d.codigo} · ${d.nombre}`, archivo_nombre: `${d.codigo} ${d.nombre}.pdf`, tamano_bytes: 0, created_at: '' });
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
    } catch (e: any) {
      toast.error('Error', e.message || 'No se pudo descargar');
    }
  };

  const abrirFicha = (id: string, subir?: boolean) => navigate(`/admin/panel/vehiculos/info/${id}${subir ? '?subir=1' : ''}`);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 font-fruitela">
      <EncabezadoPagina titulo="Información Vehicular" descripcion="Abre la carpeta de una camioneta para ver sus documentos" icono={VscFilePdf} regresarA="/admin/panel/vehiculos" />
      <CampoBusqueda tamano="grande" value={busqueda} onChange={setBusqueda} placeholder="Buscar vehículo por placa, nombre, tipo o responsable..." />

      <section className="rounded-3xl border border-stroke bg-white shadow-two dark:border-white/5 dark:bg-[#2C2C2C]">
        <div className="pt-4">
          <TabsBar tabs={tabs} activa={tab} onChange={setTab} etiqueta="Documentos" />
        </div>
        <div className="space-y-12 p-4 pt-10 sm:p-6 sm:pt-12">
          {tab === VISTA_ACTAS ? (
            <PanelActas actas={actasFiltradas} onVer={verActa} onDescargar={descargar} vacio={busqueda.trim() ? 'No hay actas para tu búsqueda' : undefined} />
          ) : tab === VISTA_GREENFIELD ? (
            <PanelGreenfield onVer={verGreenfield} onDescargar={(g) => descargar({ id: `greenfield:${g.codigo}`, archivo_nombre: `${g.codigo} ${g.nombre}.pdf` })} />
          ) : cargando ? (
            <SkeletonTarjetas cantidad={6} conImagen />
          ) : secciones.length === 0 ? (
            <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 text-center text-black/50 dark:text-white/40">
              <VscFilePdf className="h-8 w-8" />
              <p className="text-sm font-semibold">{busqueda.trim() ? 'No hay resultados para tu búsqueda' : 'No hay vehículos en esta vista'}</p>
            </div>
          ) : (
            secciones.map((s) => (
              <div key={s.key}>
                <div className="mb-4 flex items-baseline gap-3">
                  <h3 className="font-titulo text-base font-bold text-black dark:text-white">{s.titulo}</h3>
                  <span className="ml-auto text-xs font-semibold text-black/45 dark:text-white/40">
                    {s.items.length} {s.items.length === 1 ? 'vehículo' : 'vehículos'}
                  </span>
                </div>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] justify-items-center gap-x-8 gap-y-14">
                  {s.items.map((v, i) => (
                    <CarpetaVehiculo key={String(v.id)} vehiculo={v} oscuro={theme === 'dark'} retraso={(i % 4) * 110} onVerDocumento={verDocumento} onAbrirFicha={abrirFicha} />
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <ModalVistaPrevia
        doc={viendo}
        obtener={archivoDe}
        onDescargar={descargar}
        onClose={() => setViendo(null)}
      />
    </div>
  );
};

export default InformacionVehicularPage;
