import React, { useEffect, useState } from 'react';
import { VscCheck, VscCircleSlash, VscPackage } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import {
  TablaDatos,
  BotonFila,
  EstadoPill,
  type Columna,
  type TonoFila,
  BotonEditar,
} from '../../components/ui/TablaDatos';
import { BotonNuevo } from '../../components/ui/Boton';
import { ModalItemOficina } from '../../components/recepcion/ModalItemOficina';
import {
  inventarioOficinaService,
  type ItemOficina,
  type OpcionesInventario,
} from '../../services/recepcion/inventario.service';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { comoErrorApp } from '../../utils/errores';

const num = (n: number) => n.toLocaleString('es-BO', { maximumFractionDigits: 2 });
const estadoDe = (i: ItemOficina): { tono: TonoFila; texto: string } => {
  if (!i.activo) return { tono: 'neutro', texto: 'Inactivo' };
  if (i.stock <= 0) return { tono: 'peligro', texto: 'Sin stock' };
  if (i.stock <= i.stockMinimo) return { tono: 'aviso', texto: 'Bajo el mínimo' };
  return { tono: 'ok', texto: 'Disponible' };
};

export const StockPage: React.FC = () => {
  const { tienePermiso } = useAuth();
  const toast = useToast();
  const registra = tienePermiso('rec_inventario_registrar');
  const [items, setItems] = useState<ItemOficina[]>([]);
  const [cargando, setCargando] = useState(true);
  const [opciones, setOpciones] = useState<OpcionesInventario | null>(null);
  const [modal, setModal] = useState<{ item?: ItemOficina } | null>(null);

  const cargar = async () => {
    try {
      setItems(await inventarioOficinaService.items());
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error('No se pudo cargar el inventario', e?.message);
    } finally {
      setCargando(false);
    }
  };
  useEffect(() => {
    document.title = 'Ítems | Recepción';
    cargar();
  }, []);

  const abrir = async (accion: () => void) => {
    try {
      setOpciones(await inventarioOficinaService.opciones());
      accion();
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.warning('No se pudo abrir el formulario', e?.message);
    }
  };

  const alternar = async (i: ItemOficina) => {
    try {
      await inventarioOficinaService.alternarItem(i.id);
      toast.success(i.activo ? 'Ítem desactivado' : 'Ítem activado');
      cargar();
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.warning('No se pudo cambiar', e?.message);
    }
  };

  const columnas: Columna<ItemOficina>[] = [
    {
      titulo: 'Ítem',
      render: (i) => (
        <div>
          <p className="font-bold text-primary dark:text-white">{i.nombre}</p>
          <p className="text-[11px] text-body-color dark:text-body-color-dark">
            {[i.codigo, i.categoria].filter(Boolean).join(' · ')}
          </p>
        </div>
      ),
    },
    {
      titulo: 'Existencia',
      derecha: true,
      render: (i) => (
        <span className="font-titulo text-base font-bold text-black dark:text-white">
          {num(i.stock)} <span className="text-[11px] font-semibold text-body-color">{i.unidad}</span>
        </span>
      ),
    },
    { titulo: 'Mínimo', derecha: true, ocultarMovil: true, render: (i) => <span>{num(i.stockMinimo)}</span> },
    { titulo: 'Estado', render: (i) => <EstadoPill tono={estadoDe(i).tono}>{estadoDe(i).texto}</EstadoPill> },
  ];

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscPackage}
        titulo="Ítems"
        regresarA="/admin/recepcion"
        acciones={registra && <BotonNuevo onClick={() => void abrir(() => setModal({}))}>Nuevo ítem</BotonNuevo>}
      />

      <TablaDatos
        filas={items}
        columnas={columnas}
        cargando={cargando}
        clave={(i) => i.id}
        colorFila={(i) => estadoDe(i).tono}
        claseFila={(i) => (i.activo ? '' : 'opacity-60')}
        busqueda={(i) => `${i.nombre} ${i.codigo} ${i.categoria ?? ''}`}
        placeholder="Buscar por nombre, código o categoría..."
        iconoVacio={VscPackage}
        nombre="ítems"
        vacio="Todavía no hay ítems registrados."
        acciones={
          registra
            ? (i) => (
                <>
                  <BotonEditar titulo="Editar ítem" onClick={() => void abrir(() => setModal({ item: i }))} />
                  <BotonFila
                    icono={i.activo ? VscCircleSlash : VscCheck}
                    titulo={i.activo ? 'Desactivar ítem' : 'Activar ítem'}
                    tono={i.activo ? 'peligro' : 'ok'}
                    onClick={() => alternar(i)}
                  />
                </>
              )
            : undefined
        }
      />

      {modal && opciones && (
        <ModalItemOficina
          item={modal.item}
          categorias={opciones.categorias}
          unidades={opciones.unidades}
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

export default StockPage;
