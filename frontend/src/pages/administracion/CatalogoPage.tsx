import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { VscAdd, VscDatabase } from 'react-icons/vsc';
import { IconType } from 'react-icons';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { CampoBusqueda } from '../../components/ui/CampoBusqueda';
import { SkeletonTabla } from '../../components/ui/Skeleton';
import ConfirmModal from '../../components/ui/ConfirmModal';
import { useToast } from '../../contexts/ToastContext';
import { catalogosService, DefinicionCatalogo, FilaCatalogo } from '../../services/administracion/catalogos.service';
import { FormularioCatalogo } from '../../components/administracion/catalogos/FormularioCatalogo';
import { TablaCatalogo } from '../../components/administracion/catalogos/TablaCatalogo';
import { Boton } from '../../components/ui/Boton';

const msg = (e: any, d: string) => e?.response?.data?.message || e?.message || d;

interface Props {
  /** si no se pasa, sale de la ruta (:clave) */
  clave?: string;
  regresarA: string;
  icono?: IconType;
}

/** Pantalla ÚNICA de catálogos: tabla, buscador, crear, editar, activar/desactivar y borrar. Si el catálogo tiene hijos (cultivo → variedades) los muestra al lado. */
export const CatalogoPage: React.FC<Props> = ({ clave: claveProp, regresarA, icono: Icono = VscDatabase }) => {
  const params = useParams();
  const clave = claveProp ?? params.clave ?? '';
  const toast = useToast();

  const [def, setDef] = useState<DefinicionCatalogo | null>(null);
  const [defHijo, setDefHijo] = useState<DefinicionCatalogo | null>(null);
  const [filas, setFilas] = useState<FilaCatalogo[]>([]);
  const [hijas, setHijas] = useState<FilaCatalogo[]>([]);
  const [selId, setSelId] = useState<number | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [form, setForm] = useState<{ en: 'padre' | 'hijo'; fila: FilaCatalogo | null } | null>(null);
  const [borrar, setBorrar] = useState<{ en: 'padre' | 'hijo'; fila: FilaCatalogo } | null>(null);

  // Al cambiar de catálogo se empieza de cero
  useEffect(() => {
    let vivo = true;
    setCargando(true);
    setError('');
    setDef(null);
    setDefHijo(null);
    setFilas([]);
    setHijas([]);
    setSelId(null);
    setBusqueda('');
    (async () => {
      try {
        const d = await catalogosService.definicion(clave);
        const [f, dh] = await Promise.all([catalogosService.listar(clave), d.hijo ? catalogosService.definicion(d.hijo) : Promise.resolve(null)]);
        if (!vivo) return;
        setDef(d);
        setDefHijo(dh);
        setFilas(f);
        setSelId(d.hijo ? (f[0]?.id ?? null) : null);
        document.title = d.titulo;
      } catch (e) {
        if (vivo) setError(msg(e, 'No se pudo abrir este catálogo'));
      } finally {
        if (vivo) setCargando(false);
      }
    })();
    return () => {
      vivo = false;
    };
  }, [clave]);

  const recargar = useCallback(async () => {
    setFilas(await catalogosService.listar(clave));
  }, [clave]);

  // Hijos del elegido
  const recargarHijas = useCallback(async () => {
    if (!def?.hijo || !selId) return setHijas([]);
    setHijas(await catalogosService.listar(def.hijo, selId));
  }, [def, selId]);
  useEffect(() => {
    recargarHijas().catch(() => setHijas([]));
  }, [recargarHijas]);

  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return filas;
    return filas.filter((f) => Object.entries(f).some(([k, v]) => typeof v === 'string' && !k.endsWith('estado') && v.toLowerCase().includes(q)));
  }, [filas, busqueda]);

  const guardar = async (en: 'padre' | 'hijo', fila: FilaCatalogo | null, cuerpo: Record<string, any>) => {
    const k = en === 'padre' ? clave : def!.hijo!;
    const d = en === 'padre' ? def! : defHijo!;
    try {
      const r = fila ? await catalogosService.editar(k, fila.id, cuerpo) : await catalogosService.crear(k, cuerpo);
      const f = !!d.femenino;
      toast.success(`${cap(d.singular)} ${fila ? (f ? 'actualizada' : 'actualizado') : f ? 'creada' : 'creado'}`);
      setForm(null);
      await Promise.all([recargar(), recargarHijas()]);
      if (en === 'padre' && !fila && def?.hijo) setSelId(r.id);
    } catch (e) {
      toast.error('No se pudo guardar', msg(e, 'Revisa los datos'));
    }
  };

  const cambiarEstado = async (en: 'padre' | 'hijo', f: FilaCatalogo) => {
    const k = en === 'padre' ? clave : def!.hijo!;
    try {
      await catalogosService.editar(k, f.id, { estado: f.estado === 'INACTIVO' ? 'ACTIVO' : 'INACTIVO' });
      await Promise.all([recargar(), recargarHijas()]);
    } catch (e) {
      toast.error('No se pudo cambiar el estado', msg(e, ''));
    }
  };

  const confirmarBorrar = async () => {
    if (!borrar) return;
    const { en, fila } = borrar;
    setBorrar(null);
    const k = en === 'padre' ? clave : def!.hijo!;
    try {
      await catalogosService.borrar(k, fila.id);
      toast.success('Borrado');
      if (en === 'padre' && fila.id === selId) setSelId(null);
      await Promise.all([recargar(), recargarHijas()]);
    } catch (e) {
      toast.error('No se pudo borrar', msg(e, ''));
    }
  };

  if (error)
    return (
      <div className="space-y-6 font-fruitela">
        <EncabezadoPagina titulo="Catálogo" icono={Icono} regresarA={regresarA} />
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs font-semibold text-red-600 dark:text-red-400">{error}</div>
      </div>
    );

  const padreSel = filas.find((f) => f.id === selId) ?? null;
  const vacio = (txt: string) => (
    <div className="flex h-48 flex-col items-center justify-center gap-2 text-body-color dark:text-body-color-dark">
      <Icono className="h-9 w-9 stroke-1" />
      <p className="text-sm font-semibold">{txt}</p>
    </div>
  );

  return (
    <div className="space-y-5 font-fruitela">
      <EncabezadoPagina
        icono={Icono}
        titulo={def?.titulo ?? 'Catálogo'}
        descripcion={def?.descripcion}
        regresarA={regresarA}
        meta={def ? `${filas.length} ${filas.length === 1 ? 'registro' : 'registros'}` : undefined}
        acciones={
          def && (
            <Boton type="button" onClick={() => setForm({ en: 'padre', fila: null })}>
              <VscAdd /> {def.femenino ? 'Nueva' : 'Nuevo'} {def.singular}
            </Boton>
          )
        }
      />

      <CampoBusqueda tamano="grande" value={busqueda} onChange={setBusqueda} placeholder={`Buscar ${def?.singular ?? ''}…`} />

      <div className={defHijo ? 'grid items-start gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]' : ''}>
        <div className="overflow-hidden tarjeta">
          {cargando ? (
            <SkeletonTabla sinMarco filas={6} columnas={4} />
          ) : !def || visibles.length === 0 ? (
            vacio(filas.length ? 'Nada coincide con la búsqueda' : `Aún no hay ${def?.titulo.toLowerCase() ?? 'registros'}`)
          ) : (
            <TablaCatalogo
              def={def}
              filas={visibles}
              tituloHijos={defHijo && !def.campos.some((c) => c.soloLectura) ? defHijo.titulo : undefined}
              seleccionadoId={selId}
              onSeleccionar={defHijo ? (f) => setSelId(f.id) : undefined}
              onEditar={(f) => setForm({ en: 'padre', fila: f })}
              onBorrar={(f) => setBorrar({ en: 'padre', fila: f })}
              onEstado={(f) => cambiarEstado('padre', f)}
            />
          )}
        </div>

        {defHijo && (
          <div className="overflow-hidden tarjeta">
            <div className="flex items-center justify-between gap-3 border-b border-stroke px-5 py-3.5 dark:border-stroke-dark">
              <p className="font-titulo text-sm font-bold text-black dark:text-white">{padreSel ? `${defHijo.titulo} de ${padreSel.nombre}` : defHijo.titulo}</p>
              {padreSel && (
                <Boton type="button" variante="soft" tamano="sm" onClick={() => setForm({ en: 'hijo', fila: null })}>
                  <VscAdd /> {defHijo.femenino ? 'Nueva' : 'Nuevo'} {defHijo.singular}
                </Boton>
              )}
            </div>
            {!padreSel ? vacio(`Elige un ${def?.singular} para ver sus ${defHijo.titulo.toLowerCase()}`) : hijas.length === 0 ? (
              vacio(`${cap(padreSel.nombre)} aún no tiene ${defHijo.titulo.toLowerCase()}`)
            ) : (
              <TablaCatalogo def={defHijo} filas={hijas} onEditar={(f) => setForm({ en: 'hijo', fila: f })} onBorrar={(f) => setBorrar({ en: 'hijo', fila: f })} onEstado={(f) => cambiarEstado('hijo', f)} />
            )}
          </div>
        )}
      </div>

      {form && def && (
        <FormularioCatalogo
          key={`${form.en}-${form.fila?.id ?? 'nuevo'}`}
          def={form.en === 'padre' ? def : defHijo!}
          fila={form.fila}
          padreId={form.en === 'hijo' ? selId : null}
          onCerrar={() => setForm(null)}
          onGuardar={(c) => guardar(form.en, form.fila, c)}
        />
      )}

      <ConfirmModal
        isOpen={!!borrar}
        title={`Borrar ${borrar ? (borrar.en === 'padre' ? def?.singular : defHijo?.singular) : ''}`}
        message={`Se borra "${borrar?.fila.nombre ?? ''}". Si ya se usa en otros registros, el sistema no lo permite: desactívalo.`}
        confirmText="Borrar"
        onCancel={() => setBorrar(null)}
        onConfirm={confirmarBorrar}
      />
    </div>
  );
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default CatalogoPage;
