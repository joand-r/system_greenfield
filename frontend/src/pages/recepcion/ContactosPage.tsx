import React, { useEffect, useMemo, useState } from 'react';
import {
  VscBook,
  VscListFlat,
  VscMail,
  VscOrganization,
  VscAccount,
  VscCircleSlash,
  VscCheck,
  VscCallOutgoing,
  VscBriefcase,
} from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import {
  TablaDatos,
  BotonFila,
  EstadoPill,
  type Columna,
  type TonoFila,
  BotonEditar,
} from '../../components/ui/TablaDatos';
import { TarjetasFiltro } from '../../components/ui/TarjetasFiltro';
import { BotonNuevo } from '../../components/ui/Boton';
import { ModalContacto, CATEGORIAS } from '../../components/recepcion/ModalContacto';
import { contactoService, type CategoriaContacto, type Contacto } from '../../services/recepcion/contacto.service';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { comoErrorApp } from '../../utils/errores';

type Filtro = 'todos' | CategoriaContacto;

const TONO: Record<CategoriaContacto, TonoFila> = {
  proveedor: 'info',
  cliente: 'ok',
  institucion: 'violeta',
  otro: 'neutro',
};
const ICONO = { proveedor: VscBriefcase, cliente: VscAccount, institucion: VscOrganization, otro: VscBook };

export const ContactosPage: React.FC = () => {
  const { tienePermiso } = useAuth();
  const toast = useToast();
  const registra = tienePermiso('rec_contactos_registrar');
  const [contactos, setContactos] = useState<Contacto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [modal, setModal] = useState<{ contacto?: Contacto } | null>(null);

  const cargar = async () => {
    try {
      setContactos(await contactoService.listar());
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error('No se pudieron cargar los contactos', e?.message);
    } finally {
      setCargando(false);
    }
  };
  useEffect(() => {
    document.title = 'Contactos | Recepción';
    cargar();
  }, []);

  const cuenta = (f: Filtro) => contactos.filter((c) => f === 'todos' || c.categoria === f).length;
  const filas = useMemo(
    () => contactos.filter((c) => filtro === 'todos' || c.categoria === filtro),
    [contactos, filtro],
  );

  const alternar = async (c: Contacto) => {
    try {
      await contactoService.alternar(c.id);
      toast.success(c.activo ? 'Contacto desactivado' : 'Contacto activado');
      cargar();
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.warning('No se pudo cambiar', e?.message);
    }
  };

  const columnas: Columna<Contacto>[] = [
    {
      titulo: 'Contacto',
      render: (c) => (
        <div>
          <p className="font-bold text-primary dark:text-white">{c.nombre}</p>
          {(c.empresa || c.cargo) && (
            <p className="text-[11px] text-body-color dark:text-body-color-dark">
              {[c.cargo, c.empresa].filter(Boolean).join(' · ')}
            </p>
          )}
        </div>
      ),
    },
    {
      titulo: 'Categoría',
      render: (c) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <EstadoPill tono={TONO[c.categoria]}>{CATEGORIAS.find((x) => x.valor === c.categoria)?.etiqueta}</EstadoPill>
          {!c.activo && <EstadoPill tono="neutro">Inactivo</EstadoPill>}
        </div>
      ),
    },
    {
      titulo: 'Teléfono',
      render: (c) =>
        c.telefono || c.telefono2 ? (
          <div className="space-y-0.5">
            {[c.telefono, c.telefono2].filter(Boolean).map((t) => (
              <a
                key={t}
                href={`tel:${t}`}
                onClick={(e) => e.stopPropagation()}
                className="flex items-center gap-1.5 font-semibold text-black hover:text-primary dark:text-white"
              >
                <VscCallOutgoing className="h-3.5 w-3.5 text-body-color" /> {t}
              </a>
            ))}
          </div>
        ) : (
          <span className="text-body-color dark:text-body-color-dark">—</span>
        ),
    },
    {
      titulo: 'Correo',
      render: (c) =>
        c.email ? (
          <a
            href={`mailto:${c.email}`}
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-1.5 break-all font-semibold text-black hover:text-primary dark:text-white"
          >
            <VscMail className="h-3.5 w-3.5 shrink-0 text-body-color" /> {c.email}
          </a>
        ) : (
          <span className="text-body-color dark:text-body-color-dark">—</span>
        ),
    },
  ];

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscBook}
        titulo="Contactos"
        regresarA={false}
        acciones={registra && <BotonNuevo onClick={() => setModal({})}>Nuevo contacto</BotonNuevo>}
      />

      <TarjetasFiltro<Filtro>
        etiqueta="Filtrar por categoría"
        valor={filtro}
        onChange={setFiltro}
        opciones={[
          { valor: 'todos', titulo: 'Todos', icono: VscListFlat, tono: 'primario', cuenta: cuenta('todos') },
          ...CATEGORIAS.map((c) => ({
            valor: c.valor as Filtro,
            titulo: c.plural,
            icono: ICONO[c.valor],
            tono: TONO[c.valor],
            cuenta: cuenta(c.valor),
          })),
        ]}
      />

      <TablaDatos
        filas={filas}
        columnas={columnas}
        cargando={cargando}
        clave={(c) => c.id}
        colorFila={(c) => (c.activo ? TONO[c.categoria] : 'neutro')}
        claseFila={(c) => (c.activo ? '' : 'opacity-60')}
        busqueda={(c) =>
          `${c.nombre} ${c.empresa ?? ''} ${c.cargo ?? ''} ${c.telefono ?? ''} ${c.telefono2 ?? ''} ${c.email ?? ''}`
        }
        placeholder="Buscar por nombre, empresa, teléfono o correo..."
        iconoVacio={VscBook}
        nombre="contactos"
        vacio={contactos.length === 0 ? 'Todavía no hay contactos registrados.' : 'No hay contactos en esa categoría.'}
        acciones={
          registra
            ? (c) => (
                <>
                  <BotonEditar titulo="Editar contacto" onClick={() => setModal({ contacto: c })} />
                  <BotonFila
                    icono={c.activo ? VscCircleSlash : VscCheck}
                    titulo={c.activo ? 'Desactivar contacto' : 'Activar contacto'}
                    tono={c.activo ? 'peligro' : 'ok'}
                    onClick={() => alternar(c)}
                  />
                </>
              )
            : undefined
        }
      />

      {modal && (
        <ModalContacto
          contacto={modal.contacto}
          categoria={filtro === 'todos' ? 'proveedor' : filtro}
          onClose={() => setModal(null)}
          onGuardado={() => {
            setModal(null);
            cargar();
          }}
        />
      )}
    </div>
  );
};

export default ContactosPage;
