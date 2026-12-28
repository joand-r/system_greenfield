import React, { useCallback, useEffect, useState } from 'react';
import { EncabezadoPagina } from '../../../components/ui/EncabezadoPagina';
import { TablaDatos, EstadoPill, BotonEditar, BotonEliminar } from '../../../components/ui/TablaDatos';
import ConfirmModal from '../../../components/ui/ConfirmModal';
import { CATALOGOS, ModalCatalogo } from '../../../components/vehiculos/catalogos';
import type { ItemCatalogo } from '../../../components/vehiculos';
import { useModalState } from '../../../hooks';
import { useLoading } from '../../../contexts/LoadingContext';
import { useToast } from '../../../contexts/ToastContext';
import { BotonNuevo } from '../../../components/ui/Boton';
import { comoErrorApp } from '../../../utils/errores';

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
    } catch (causa) {
      const e = comoErrorApp(causa);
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
      toast.success(
        editando ? 'Cambios guardados' : 'Registrado',
        `Se ${editando ? 'actualizó' : 'creó'} el ${config.singular}`,
      );
      modal.close();
      cargar();
    } catch (causa) {
      const e = comoErrorApp(causa);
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
    } catch (causa) {
      const e = comoErrorApp(causa);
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
        acciones={<BotonNuevo onClick={() => modal.open(null)}>Nuevo {config.singular}</BotonNuevo>}
      />

      <TablaDatos
        filas={items}
        cargando={cargando}
        clave={(it) => it.id}
        busqueda={(it) =>
          (config.buscar as string[]).map((k) => String((it as unknown as Record<string, unknown>)[k] ?? '')).join(' ')
        }
        placeholder={`Buscar ${config.titulo.toLowerCase()}...`}
        iconoVacio={Icono}
        vacio="No se encontraron resultados"
        nombre="registros"
        colorFila={(it) => (it.estado === 'ACTIVO' ? 'ok' : 'neutro')}
        columnas={[
          ...columnas.map((c, i) => ({
            titulo: c.etiqueta,
            render: (it: ItemCatalogo) => (
              <span
                className={
                  i === 0 ? 'font-bold text-primary dark:text-white' : 'text-body-color dark:text-body-color-dark'
                }
              >
                {(it[c.clave] as string) || (c.clave === 'tipo_vehiculo' ? 'Todos' : '—')}
              </span>
            ),
          })),
          {
            titulo: 'Estado',
            render: (it: ItemCatalogo) => (
              <EstadoPill tono={it.estado === 'ACTIVO' ? 'ok' : 'neutro'}>
                {it.estado === 'ACTIVO' ? 'Activo' : 'Inactivo'}
              </EstadoPill>
            ),
          },
        ]}
        acciones={(it) => (
          <>
            <BotonEditar titulo="Editar" onClick={() => modal.open(it)} />
            <BotonEliminar titulo="Eliminar" onClick={() => borrar.open(it)} />
          </>
        )}
      />

      <ModalCatalogo
        isOpen={modal.isOpen}
        config={config}
        item={modal.data ?? null}
        onClose={modal.close}
        onGuardar={guardar}
      />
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
