import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { VscAdd, VscClose, VscOrganization } from 'react-icons/vsc';
import { PaginaProp, PieModal, Selector, Vacio } from '../../components/propiedades/comunes';
import { ModalBase } from '../../components/ui/ModalBase';
import { CampoFormulario } from '../../components/ui/CampoFormulario';
import { Insignia } from '../../components/ui/Insignia';
import { TablaDatos, type Columna, BotonEditar } from '../../components/ui/TablaDatos';
import { useToast } from '../../contexts/ToastContext';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import { BotonIcono, BotonNuevo } from '../../components/ui/Boton';
import { SegmentedSwitch } from '../../components/ui/SegmentedSwitch';
import type { TipoPersona } from '../../components/propiedades/types';

interface FilaCampo {
  id: number;
  tipo: TipoPersona;
  propiedadId: number | null;
  propiedad: string;
  nombre: string;
  ci: string;
  activo: boolean;
}

type TipoForm = TipoPersona | 'encargado';

interface FormPersona {
  id?: number;
  tipo: TipoForm;
  propiedadId: string;
  nombre: string;
  ci: string;
  personalId: string;
}

const NOMBRE_TIPO: Record<TipoPersona, string> = { jornalero: 'Jornalero', operador: 'Operador', externo: 'Externo' };

interface Fila {
  clave: string;
  propiedadId: number;
  propiedad: string;
  inicial: string;
  personaId: number;
  persona: string;
}

export const PersonalPropiedadPage: React.FC = () => {
  const p = usePropiedades();
  const toast = useToast();
  const [propF, setPropF] = useState('');
  const [formCampo, setFormCampo] = useState<FormPersona | null>(null);
  useEffect(() => {
    document.title = 'Personal por propiedad | Propiedades';
  }, []);

  const filas = useMemo<Fila[]>(
    () =>
      p.e.propiedades
        .filter((q) => !propF || String(q.id) === propF)
        .flatMap((q) =>
          q.personalIds.map((id) => ({
            clave: `${q.id}-${id}`,
            propiedadId: q.id,
            propiedad: q.nombre,
            inicial: q.inicial,
            personaId: id,
            persona: p.persona(id),
          })),
        )
        .sort((a, b) => a.propiedad.localeCompare(b.propiedad) || a.persona.localeCompare(b.persona)),
    [p, propF],
  );

  const quitar = async (f: Fila) => {
    const q = p.e.propiedades.find((x) => x.id === f.propiedadId);
    if (!q) return;
    const r = await p.a.guardarPersonalPropiedad(
      q.id,
      q.personalIds.filter((x) => x !== f.personaId),
    );
    if (!r.ok) return toast.error('No se pudo quitar', r.error);
    toast.success('Persona quitada', `${f.persona} ya no está designada en ${f.propiedad}`);
  };

  const todas = useMemo<FilaCampo[]>(
    () =>
      p.e.personas
        .map((r) => ({
          id: r.id,
          tipo: r.tipo,
          propiedadId: r.propiedadId,
          propiedad: r.propiedadId != null ? p.propiedad(r.propiedadId) : '—',
          nombre: r.nombre,
          ci: r.ci,
          activo: r.activo,
        }))
        .sort((a, b) => a.propiedad.localeCompare(b.propiedad) || a.nombre.localeCompare(b.nombre)),
    [p],
  );
  const filasCampo = useMemo(
    () => todas.filter((r) => r.tipo !== 'externo' && (!propF || String(r.propiedadId) === propF)),
    [todas, propF],
  );
  const filasExternas = useMemo(() => todas.filter((r) => r.tipo === 'externo'), [todas]);

  const designar = async (f: FormPersona) => {
    const q = p.e.propiedades.find((x) => x.id === Number(f.propiedadId));
    if (!q) return toast.warning('Falta la propiedad', 'Elige en qué propiedad trabajará');
    if (!f.personalId) return toast.warning('Falta la persona', 'Elige a quién designar');
    const r = await p.a.guardarPersonalPropiedad(q.id, [...q.personalIds, Number(f.personalId)]);
    if (!r.ok) return toast.error('No se pudo designar', r.error);
    toast.success('Encargado designado', `${p.persona(Number(f.personalId))} ya puede trabajar en ${q.nombre}`);
    setFormCampo(null);
  };

  const guardarCampo = async () => {
    if (!formCampo) return;
    if (formCampo.tipo === 'encargado') return designar(formCampo);
    const externo = formCampo.tipo === 'externo';
    if (!externo && !formCampo.propiedadId)
      return toast.warning('Falta la propiedad', 'Elige en qué propiedad trabaja');
    if (!formCampo.nombre.trim()) return toast.warning('Falta el nombre', 'Escribe el nombre de la persona');
    if (!formCampo.ci.trim()) return toast.warning('Falta el CI', 'Escribe el CI de la persona');
    const r = await p.a.guardarPersona({
      id: formCampo.id,
      tipo: formCampo.tipo as TipoPersona,
      propiedadId: externo ? null : Number(formCampo.propiedadId),
      nombre: formCampo.nombre,
      ci: formCampo.ci,
    });
    if (!r.ok) return toast.error('No se pudo guardar', r.error);
    toast.success(formCampo.id ? 'Datos actualizados' : 'Persona agregada', formCampo.nombre.trim());
    setFormCampo(null);
  };

  const alternarCampo = async (f: FilaCampo) => {
    const r = await p.a.alternarPersona(f.id);
    if (!r.ok) return toast.error('No se pudo cambiar', r.error);
    toast.success(
      f.activo ? 'Persona desactivada' : 'Persona activada',
      f.activo ? `${f.nombre} ya no sale en la lista de "Entregado a"` : `${f.nombre} vuelve a salir en la lista`,
    );
  };

  const accionesPersona = (f: FilaCampo) => (
    <span className="inline-flex items-center gap-1">
      <BotonEditar
        titulo={`Editar a ${f.nombre}`}
        onClick={(ev) => {
          ev.stopPropagation();
          setFormCampo({
            id: f.id,
            tipo: f.tipo,
            propiedadId: f.propiedadId != null ? String(f.propiedadId) : '',
            nombre: f.nombre,
            ci: f.ci,
            personalId: '',
          });
        }}
      />
      <BotonIcono
        type="button"
        onClick={(ev) => {
          ev.stopPropagation();
          void alternarCampo(f);
        }}
        etiqueta={f.activo ? `Desactivar a ${f.nombre}` : `Activar a ${f.nombre}`}
        tono={f.activo ? 'peligro' : undefined}
      >
        {f.activo ? <VscClose className="h-4 w-4" /> : <VscAdd className="h-4 w-4" />}
      </BotonIcono>
    </span>
  );
  const colNombre: Columna<FilaCampo> = {
    titulo: 'Nombre',
    render: (f) => <span className="font-bold text-primary dark:text-white">{f.nombre}</span>,
  };
  const colCi: Columna<FilaCampo> = { titulo: 'CI', render: (f) => f.ci };
  const colEstado: Columna<FilaCampo> = {
    titulo: 'Estado',
    render: (f) => <Insignia tono={f.activo ? 'ok' : 'neutro'}>{f.activo ? 'Activo' : 'Inactivo'}</Insignia>,
  };
  const colAcc: Columna<FilaCampo> = {
    titulo: '',
    derecha: true,
    render: (f) => (p.puede.personal ? accionesPersona(f) : null),
  };
  const columnasCampo: Columna<FilaCampo>[] = [
    colNombre,
    colCi,
    { titulo: 'Tipo', render: (f) => <Insignia tono="neutro">{NOMBRE_TIPO[f.tipo]}</Insignia> },
    { titulo: 'Propiedad', render: (f) => f.propiedad },
    colEstado,
    colAcc,
  ];
  const columnasExternas: Columna<FilaCampo>[] = [colNombre, colCi, colEstado, colAcc];

  const nuevaPersona = (): FormPersona => ({
    tipo: p.puede.personal ? 'jornalero' : 'encargado',
    propiedadId: propF || (p.e.propiedades.length === 1 ? String(p.e.propiedades[0].id) : ''),
    nombre: '',
    ci: '',
    personalId: '',
  });

  const columnas: Columna<Fila>[] = [
    { titulo: 'Persona', render: (f) => <span className="font-bold text-primary dark:text-white">{f.persona}</span> },
    { titulo: 'Propiedad', render: (f) => f.propiedad },
    { titulo: 'Sigla', render: (f) => <Insignia tono="neutro">{f.inicial}</Insignia> },
    {
      titulo: '',
      derecha: true,
      render: (f) =>
        p.puede.encargados && (
          <BotonIcono
            type="button"
            onClick={(ev) => {
              ev.stopPropagation();
              void quitar(f);
            }}
            etiqueta={`Quitar a ${f.persona} de ${f.propiedad}`}
            tono="peligro"
          >
            <VscClose className="h-4 w-4" />
          </BotonIcono>
        ),
    },
  ];

  const libres =
    formCampo?.tipo === 'encargado'
      ? p.e.personal.filter(
          (x) =>
            !(p.e.propiedades.find((q) => q.id === Number(formCampo.propiedadId))?.personalIds ?? []).includes(x.id),
        )
      : [];

  return (
    <PaginaProp
      sinPropiedad
      titulo="Personal por propiedad"
      descripcion="Quién puede trabajar en cada propiedad. Quien tenga el permiso de ver todas las propiedades las ve sin estar designado."
      icono={VscOrganization}
      meta={`${filas.length} designación${filas.length === 1 ? '' : 'es'}`}
      acciones={
        p.e.propiedades.length > 0 &&
        (p.puede.personal || p.puede.encargados) && (
          <BotonNuevo onClick={() => setFormCampo(nuevaPersona())}>Nueva persona</BotonNuevo>
        )
      }
    >
      {p.e.propiedades.length === 0 ? (
        <div className="tarjeta">
          <Vacio
            icono={VscOrganization}
            titulo="Todavía no hay propiedades"
            texto='Crea un lugar de tipo "Propiedad" en Gestión → Lugares.'
          />
        </div>
      ) : (
        <>
          <p className="text-xs text-body-color dark:text-body-color-dark">
            Las propiedades se crean en{' '}
            <Link to="/admin/gestion/lugares" className="font-bold text-primary underline dark:text-white">
              Gestión → Lugares
            </Link>{' '}
            con el tipo "Propiedad".
          </p>
          <h2 className="text-sm font-bold text-black dark:text-white">Encargados (con acceso al sistema)</h2>
          <TablaDatos
            barra={
              <select
                aria-label="Propiedad"
                value={propF}
                onChange={(ev) => setPropF(ev.target.value)}
                className="campo campo-sm w-auto min-w-[12rem] font-bold"
              >
                <option value="">Todas las propiedades</option>
                {p.e.propiedades.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.nombre}
                  </option>
                ))}
              </select>
            }
            filas={filas}
            columnas={columnas}
            clave={(f) => f.clave}
            busqueda={(f) => `${f.persona} ${f.propiedad} ${f.inicial}`}
            placeholder="Buscar persona o propiedad…"
            nombre="designaciones"
            vacio="Nadie designado todavía."
          />
          <h2 className="mt-2 text-sm font-bold text-black dark:text-white">Jornaleros y operadores</h2>
          <TablaDatos
            filas={filasCampo}
            columnas={columnasCampo}
            clave={(f) => String(f.id)}
            busqueda={(f) => `${f.nombre} ${f.ci} ${NOMBRE_TIPO[f.tipo]} ${f.propiedad}`}
            placeholder="Buscar por nombre o CI…"
            nombre="jornaleros y operadores"
            vacio="Todavía no hay jornaleros ni operadores."
          />
          <h2 className="mt-2 text-sm font-bold text-black dark:text-white">Personal externo</h2>
          <TablaDatos
            filas={filasExternas}
            columnas={columnasExternas}
            clave={(f) => String(f.id)}
            busqueda={(f) => `${f.nombre} ${f.ci}`}
            placeholder="Buscar por nombre o CI…"
            nombre="personas externas"
            vacio="Todavía no hay personas externas."
          />
        </>
      )}

      {formCampo && (
        <ModalBase
          isOpen
          titulo={formCampo.id ? 'Editar persona' : 'Agregar persona'}
          icono={VscOrganization}
          ancho="md"
          onClose={() => setFormCampo(null)}
          onSubmit={guardarCampo}
          pie={<PieModal onCancelar={() => setFormCampo(null)} />}
        >
          <div className="grid gap-4">
            <CampoFormulario etiqueta="Tipo" requerido>
              <SegmentedSwitch<TipoForm>
                value={formCampo.tipo}
                onChange={(v) => setFormCampo({ ...formCampo, tipo: v })}
                options={[
                  ...(p.puede.personal
                    ? [
                        { value: 'jornalero' as const, label: 'Jornalero' },
                        { value: 'operador' as const, label: 'Operador' },
                        { value: 'externo' as const, label: 'Externo' },
                      ]
                    : []),
                  ...(formCampo.id || !p.puede.encargados ? [] : [{ value: 'encargado' as const, label: 'Encargado' }]),
                ]}
              />
            </CampoFormulario>
            {formCampo.tipo !== 'externo' && (
              <CampoFormulario etiqueta="Propiedad" requerido>
                <Selector
                  value={formCampo.propiedadId}
                  onChange={(v) => setFormCampo({ ...formCampo, propiedadId: v, personalId: '' })}
                  opciones={p.e.propiedades.map((q) => ({ id: q.id, label: q.nombre }))}
                  placeholder="Elegir propiedad…"
                />
              </CampoFormulario>
            )}
            {formCampo.tipo === 'encargado' ? (
              <CampoFormulario etiqueta="Persona" requerido>
                <Selector
                  value={formCampo.personalId}
                  onChange={(v) => setFormCampo({ ...formCampo, personalId: v })}
                  opciones={libres.map((x) => ({ id: x.id, label: x.nombre }))}
                  placeholder="Elegir persona…"
                />
              </CampoFormulario>
            ) : (
              <>
                <CampoFormulario etiqueta="Nombre" requerido>
                  <input
                    type="text"
                    value={formCampo.nombre}
                    maxLength={80}
                    onChange={(e) => setFormCampo({ ...formCampo, nombre: e.target.value })}
                    className="campo"
                  />
                </CampoFormulario>
                <CampoFormulario etiqueta="CI" requerido>
                  <input
                    type="text"
                    value={formCampo.ci}
                    maxLength={20}
                    onChange={(e) => setFormCampo({ ...formCampo, ci: e.target.value })}
                    className="campo"
                  />
                </CampoFormulario>
              </>
            )}
          </div>
        </ModalBase>
      )}
    </PaginaProp>
  );
};

export default PersonalPropiedadPage;
