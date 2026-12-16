import React, { useCallback, useEffect, useState } from 'react';
import { VscAdd, VscEdit, VscTrash } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { TablaDatos, BotonFila, EstadoPill } from '../../components/ui/TablaDatos';
import ConfirmModal from '../../components/ui/ConfirmModal';
import { CATALOGOS, ModalCatalogo } from '../../components/vehiculos/catalogos';
import type { ItemCatalogo } from '../../components/vehiculos';
import { useModalState } from '../../hooks';
import { useLoading } from '../../contexts/LoadingContext';
import { useToast } from '../../contexts/ToastContext';
import { Boton } from '../../components/ui/Boton';

/** Página única de los catálogos de Control Vehicular (accesorios, tipos de mantenimiento y talleres) */
export const CatalogoVehiculoPage: React.FC<{ catalogo: keyof typeof CATALOGOS }> = ({ catalogo }) => {
  const config = CATALOGOS[catalogo];
  const Icono = config.icono;
  const { showLoading, hideLoading } = useLoading();
  const toast = useToast();
  const [items, setItems] = useState<ItemCatalogo[]>([]);
  const [cargando, setCargando] = useState(true);
  const modal = useModalState<ItemCatalogo | null>();
  const borrar = useModalState<ItemCatalogo>();

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      setItems((await config.servicio.getAll()) || []);
    } catch (e: any) {
      toast.error('Error', e.message || 'No se pudo cargar el catálogo');
      setItems([]);
    } finally {
      setCargando(false);
    }
  }, [config]);

  useEffect(() => {
    document.title = `${config.titulo} | Control Vehicular`;
    cargar();
  }, [cargar]);

  const guardar = async (datos: Partial<ItemCatalogo>) => {
    const editando = modal.data;
    showLoading('Guardando');
    try {
      if (editando) await config.servicio.update(editando.id, datos);
      else await config.servicio.create(datos);
      toast.success(editando ? 'Cambios guardados' : 'Registrado', `Se ${editando ? 'actualizó' : 'creó'} el ${config.singular}`);
      modal.close();
      cargar();
    } catch (e: any) {
      toast.error('No se pudo guardar', e.message || 'Revisa los datos');
    } finally {
      hideLoading();
    }
  };

  const eliminar = async () => {
    const item = borrar.data;
    if (!item) return;
    borrar.close();
    showLoading('Eliminando');
    try {
      await config.servicio.delete(item.id);
      toast.success('Eliminado', `Se eliminó el ${config.singular}`);
      cargar();
    } catch (e: any) {
      toast.error('No se pudo eliminar', e.message || 'Puede estar en uso: cámbialo a Inactivo');
    } finally {
      hideLoading();
    }
  };

  const columnas = config.campos.filter((c) => c.columna);

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={Icono}
        titulo={config.titulo}
        descripcion={config.descripcion}
        regresarA="/admin/panel"
        meta={<>Total: {items.length}</>}
        acciones={
          <Boton onClick={() => modal.open(null)}>
            <VscAdd className="h-4 w-4" />
            <span>Nuevo {config.singular}</span>
          </Boton>
        }
      />

      <TablaDatos
        filas={items}
        cargando={cargando}
        clave={(it) => it.id}
        busqueda={(it) => (config.buscar as string[]).map((k) => String((it as any)[k] ?? '')).join(' ')}
        placeholder={`Buscar ${config.titulo.toLowerCase()}...`}
        iconoVacio={Icono}
        vacio="No se encontraron resultados"
        nombre="registros"
        colorFila={(it) => (it.estado === 'ACTIVO' ? 'ok' : 'neutro')}
        columnas={[
          ...columnas.map((c, i) => ({
            titulo: c.etiqueta,
            render: (it: ItemCatalogo) => (
              <span className={i === 0 ? 'font-bold text-primary dark:text-white' : 'text-body-color dark:text-body-color-dark'}>
                {(it[c.clave] as string) || (c.clave === 'tipo_vehiculo' ? 'Todos' : '—')}
              </span>
            ),
          })),
          { titulo: 'Estado', render: (it: ItemCatalogo) => <EstadoPill tono={it.estado === 'ACTIVO' ? 'ok' : 'neutro'}>{it.estado === 'ACTIVO' ? 'Activo' : 'Inactivo'}</EstadoPill> },
        ]}
        acciones={(it) => (
          <>
            <BotonFila icono={VscEdit} titulo="Editar" tono="aviso" onClick={() => modal.open(it)} />
            <BotonFila icono={VscTrash} titulo="Eliminar" tono="peligro" onClick={() => borrar.open(it)} />
          </>
        )}
      />

      <ModalCatalogo isOpen={modal.isOpen} config={config} item={modal.data ?? null} onClose={modal.close} onGuardar={guardar} />
      <ConfirmModal
        isOpen={borrar.isOpen}
        title={`Eliminar ${config.singular}`}
        message={`¿Eliminar "${borrar.data?.nombre ?? ''}"? Si ya se usó en alguna actividad no se podrá eliminar; en ese caso márcalo como Inactivo.`}
        confirmText="Eliminar"
        onConfirm={eliminar}
        onCancel={borrar.close}
      />
    </div>
  );
};

export default CatalogoVehiculoPage;
