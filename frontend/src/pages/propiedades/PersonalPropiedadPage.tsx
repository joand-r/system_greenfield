import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { VscAdd, VscClose, VscOrganization } from 'react-icons/vsc';
import { PaginaProp, PieModal, Selector, Vacio } from '../../components/propiedades/comunes';
import { ModalBase } from '../../components/ui/ModalBase';
import { CampoFormulario } from '../../components/ui/CampoFormulario';
import { Insignia } from '../../components/ui/Insignia';
import { TablaDatos, type Columna } from '../../components/ui/TablaDatos';
import { useToast } from '../../contexts/ToastContext';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import { Boton, BotonIcono } from '../../components/ui/Boton';

interface Fila {
  clave: string;
  propiedadId: number;
  propiedad: string;
  inicial: string;
  personaId: number;
  persona: string;
}

/** Configuración → Personal por propiedad: quién está designado en cada propiedad (una fila por persona y propiedad) */
export const PersonalPropiedadPage: React.FC = () => {
  const p = usePropiedades();
  const toast = useToast();
  const [propF, setPropF] = useState('');
  const [form, setForm] = useState<{ propiedadId: string; personaId: string } | null>(null);
  useEffect(() => {
    document.title = 'Personal por propiedad | Propiedades';
  }, []);

  const filas = useMemo<Fila[]>(
    () =>
      p.e.propiedades
        .filter((q) => !propF || String(q.id) === propF)
        .flatMap((q) => q.personalIds.map((id) => ({ clave: `${q.id}-${id}`, propiedadId: q.id, propiedad: q.nombre, inicial: q.inicial, personaId: id, persona: p.persona(id) })))
        .sort((a, b) => a.propiedad.localeCompare(b.propiedad) || a.persona.localeCompare(b.persona)),
    [p, propF],
  );

  const quitar = async (f: Fila) => {
    const q = p.e.propiedades.find((x) => x.id === f.propiedadId);
    if (!q) return;
    const r = await p.a.guardarPersonalPropiedad(q.id, q.personalIds.filter((x) => x !== f.personaId));
    if (!r.ok) return toast.error('No se pudo quitar', r.error);
    toast.success('Persona quitada', `${f.persona} ya no está designada en ${f.propiedad}`);
  };

  const designar = async () => {
    if (!form) return;
    const q = p.e.propiedades.find((x) => x.id === Number(form.propiedadId));
    if (!q) return toast.warning('Falta la propiedad', 'Elige en qué propiedad trabajará');
    if (!form.personaId) return toast.warning('Falta la persona', 'Elige a quién designar');
    const r = await p.a.guardarPersonalPropiedad(q.id, [...q.personalIds, Number(form.personaId)]);
    if (!r.ok) return toast.error('No se pudo designar', r.error);
    toast.success('Persona designada', `${p.persona(Number(form.personaId))} ya puede trabajar en ${q.nombre}`);
    setForm(null);
  };

  const columnas: Columna<Fila>[] = [
    { titulo: 'Persona', render: (f) => <span className="font-bold text-primary dark:text-white">{f.persona}</span> },
    { titulo: 'Propiedad', render: (f) => f.propiedad },
    { titulo: 'Sigla', render: (f) => <Insignia tono="neutro">{f.inicial}</Insignia> },
    {
      titulo: '',
      derecha: true,
      render: (f) => (
        <BotonIcono type="button" onClick={(ev) => { ev.stopPropagation(); void quitar(f); }} etiqueta={`Quitar a ${f.persona} de ${f.propiedad}`} tono="peligro">
          <VscClose className="h-4 w-4" />
        </BotonIcono>
      ),
    },
  ];

  const libres = form ? p.e.personal.filter((x) => !(p.e.propiedades.find((q) => q.id === Number(form.propiedadId))?.personalIds ?? []).includes(x.id)) : [];

  return (
    <PaginaProp
      sinPropiedad
      titulo="Personal por propiedad"
      descripcion="Quién puede trabajar en cada propiedad. Quien tenga el permiso de ver todas las propiedades las ve sin estar designado."
      icono={VscOrganization}
      meta={`${filas.length} designación${filas.length === 1 ? '' : 'es'}`}
      acciones={
        p.e.propiedades.length > 0 && (
          <Boton type="button" onClick={() => setForm({ propiedadId: propF || (p.e.propiedades.length === 1 ? String(p.e.propiedades[0].id) : ''), personaId: '' })}>
            <VscAdd className="h-4 w-4" /> Designar personal
          </Boton>
        )
      }
    >
      {p.e.propiedades.length === 0 ? (
        <div className="tarjeta">
          <Vacio icono={VscOrganization} titulo="Todavía no hay propiedades" texto='Crea un lugar de tipo "Propiedad" en Gestión → Lugares.' />
        </div>
      ) : (
        <>
          <p className="text-xs text-body-color dark:text-body-color-dark">
            Las propiedades se crean en <Link to="/admin/gestion/lugares" className="font-bold text-primary underline dark:text-white">Gestión → Lugares</Link> con el tipo "Propiedad".
          </p>
          <TablaDatos
            barra={
              <select aria-label="Propiedad" value={propF} onChange={(ev) => setPropF(ev.target.value)} className="campo campo-sm w-auto min-w-[12rem] font-bold">
                <option value="">Todas las propiedades</option>
                {p.e.propiedades.map((q) => (
                  <option key={q.id} value={q.id}>{q.nombre}</option>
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
        </>
      )}

      {form && (
        <ModalBase isOpen titulo="Designar personal" subtitulo="Podrá trabajar en la propiedad elegida" icono={VscOrganization} ancho="md" onClose={() => setForm(null)} onSubmit={designar} pie={<PieModal onCancelar={() => setForm(null)} texto="Designar" />}>
          <div className="grid gap-4">
            <CampoFormulario etiqueta="Propiedad" requerido>
              <Selector value={form.propiedadId} onChange={(v) => setForm({ propiedadId: v, personaId: '' })} opciones={p.e.propiedades.map((q) => ({ id: q.id, label: q.nombre }))} placeholder="Elegir propiedad…" />
            </CampoFormulario>
            <CampoFormulario etiqueta="Persona" requerido>
              <Selector value={form.personaId} onChange={(v) => setForm({ ...form, personaId: v })} opciones={libres.map((x) => ({ id: x.id, label: x.nombre }))} placeholder="Elegir persona…" />
            </CampoFormulario>
          </div>
        </ModalBase>
      )}
    </PaginaProp>
  );
};

export default PersonalPropiedadPage;
