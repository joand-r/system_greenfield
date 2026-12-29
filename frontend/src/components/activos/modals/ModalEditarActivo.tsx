import React from 'react';
import {
  Activo,
  ClasificacionActivo,
  getNombreTipoActivo,
  CLASIFICACIONES,
  esActivoSimple,
  requiereMarcaProveedor,
} from '../../../services/activos/activo.service';
import { Lugar } from '../../../services/activos/lugar.service';
import { Marca } from '../../../services/activos/marca.service';
import { Proveedor } from '../../../services/activos/proveedor.service';
import { VscClose, VscLoading, VscCloudUpload } from 'react-icons/vsc';
import { SkeletonFormulario } from '../../ui/Skeleton';
import { Boton, BotonIcono } from '../../ui/Boton';
import { BotonEliminar } from '../../ui/TablaDatos';

export interface EditActivoFormData {
  nombre: string;
  clasificacion: ClasificacionActivo;
  imagen: string;
  estado: string;
  descripcion: string;
  fecha_adquision: string;
  costo_adquision: string;
  tipo_constancia: string;
  nro_constancia: string;
  lugar_id: string;
  marca_id: string;
  proveedor_id: string;
  cantidad: string;
}

interface ModalEditarActivoProps {
  isOpen: boolean;
  activo: Activo | null;
  cargando: boolean;
  formData: EditActivoFormData;
  setFormData: React.Dispatch<React.SetStateAction<EditActivoFormData>>;
  lugares: Lugar[];
  marcas: Marca[];
  proveedores: Proveedor[];
  imagenPreview: string;
  setImagenPreview: React.Dispatch<React.SetStateAction<string>>;
  subiendoImagen: boolean;
  onImagenChange: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  camposEquipoTec: { modelo: string; procesador: string; memoria: string; capacidad_disco: string };
  setCamposEquipoTec: React.Dispatch<
    React.SetStateAction<{ modelo: string; procesador: string; memoria: string; capacidad_disco: string }>
  >;
  camposCelular: {
    modelo: string;
    procesador: string;
    memoria: string;
    capacidad_disco: string;
    imei_1: string;
    imei_2: string;
  };
  setCamposCelular: React.Dispatch<
    React.SetStateAction<{
      modelo: string;
      procesador: string;
      memoria: string;
      capacidad_disco: string;
      imei_1: string;
      imei_2: string;
    }>
  >;
  camposMotorizado: {
    tipo_vehiculo: string;
    modelo: string;
    anho: string;
    motor: string;
    chasis: string;
    color: string;
    placa: string;
  };
  setCamposMotorizado: React.Dispatch<
    React.SetStateAction<{
      tipo_vehiculo: string;
      modelo: string;
      anho: string;
      motor: string;
      chasis: string;
      color: string;
      placa: string;
    }>
  >;
  camposTerreno: { folio: string; nro_registro: string; area: string; ubicacion: string };
  setCamposTerreno: React.Dispatch<
    React.SetStateAction<{ folio: string; nro_registro: string; area: string; ubicacion: string }>
  >;
  camposContenedor: {
    tipo_contenedor: string;
    dimensiones: string;
    codigo_identificador: string;
  };
  setCamposContenedor: React.Dispatch<
    React.SetStateAction<{
      tipo_contenedor: string;
      dimensiones: string;
      codigo_identificador: string;
    }>
  >;
  camposEquipamientoEstacion: {
    tipo_equipamiento: string;
  };
  setCamposEquipamientoEstacion: React.Dispatch<
    React.SetStateAction<{
      tipo_equipamiento: string;
    }>
  >;
  camposEquipamientoVehiculo: {
    tipo_equipamiento: string;
  };
  setCamposEquipamientoVehiculo: React.Dispatch<
    React.SetStateAction<{
      tipo_equipamiento: string;
    }>
  >;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  onClose: () => void;
}

export const ModalEditarActivo: React.FC<ModalEditarActivoProps> = ({
  isOpen,
  activo,
  cargando,
  formData,
  setFormData,
  lugares,
  marcas,
  proveedores,
  imagenPreview,
  setImagenPreview,
  subiendoImagen,
  onImagenChange,
  camposEquipoTec,
  setCamposEquipoTec,
  camposCelular,
  setCamposCelular,
  camposMotorizado,
  setCamposMotorizado,
  camposTerreno,
  setCamposTerreno,
  camposContenedor,
  setCamposContenedor,
  camposEquipamientoEstacion,
  setCamposEquipamientoEstacion,
  camposEquipamientoVehiculo,
  setCamposEquipamientoVehiculo,
  onSubmit,
  onClose,
}) => {
  if (!isOpen || !activo) return null;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto font-fruitela">
      <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl bg-white dark:bg-gray-dark shadow-2xl border border-black/10 dark:border-white/10 overflow-hidden my-auto animate-scaleIn">
        <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 px-6 py-4 shrink-0 bg-gray-50/50 dark:bg-white/5">
          <div className="flex items-center gap-3">
            <div>
              <h3 className="text-base font-bold text-black dark:text-white leading-tight">
                Editar Activo [{activo.codigo}]
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">{activo.nombre}</p>
            </div>
          </div>
          <BotonIcono type="button" onClick={onClose} etiqueta="Cerrar">
            <VscClose className="h-5 w-5" />
          </BotonIcono>
        </div>

        {cargando ? (
          <div className="px-6 py-5">
            <SkeletonFormulario campos={8} />
          </div>
        ) : (
          <form onSubmit={onSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4 text-xs">
              <div className="rounded-xl border border-primary/20 bg-primary/5 dark:bg-primary/10 p-4">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-primary mb-3">Ubicación y Estado</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                      Lugar <span className="text-red-500">*</span>
                    </label>
                    <select
                      aria-label="Lugar"
                      name="lugar_id"
                      value={formData.lugar_id}
                      onChange={handleInputChange}
                      required
                      className="campo"
                    >
                      <option value="">-- Seleccionar Lugar --</option>
                      {lugares.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.nombre} ({l.inicial})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-black dark:text-white mb-1.5">Estado</label>
                    <select
                      aria-label="Estado"
                      name="estado"
                      value={formData.estado}
                      onChange={handleInputChange}
                      className="campo"
                    >
                      <option value="NUEVO">Nuevo</option>
                      <option value="USADO">Usado</option>
                      <option value="DISPONIBLE">Disponible</option>
                      <option value="ASIGNADO">Asignado</option>
                      <option value="DANADO">Dañado</option>
                      <option value="REPARADO">Reparado</option>
                      <option value="DESUSO">En Desuso</option>
                      <option value="DONADO">Donado</option>
                      <option value="VENDIDO">Vendido</option>
                      <option value="EXTRAVIADO">Extraviado</option>
                      <option value="TRANSFERIR">Por Transferir</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/30 p-4">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3">
                  Información Básica
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                  <div>
                    <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                      Nombre <span className="text-red-500">*</span>
                    </label>
                    <input
                      aria-label="Nombre"
                      type="text"
                      name="nombre"
                      value={formData.nombre}
                      onChange={handleInputChange}
                      required
                      placeholder="Nombre del activo"
                      className="campo"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                      Clasificación <span className="text-red-500">*</span>
                    </label>
                    <select
                      aria-label="Clasificación"
                      name="clasificacion"
                      value={formData.clasificacion}
                      onChange={handleInputChange}
                      className="campo"
                    >
                      {CLASIFICACIONES.map((op) => (
                        <option key={op.valor} value={op.valor}>
                          {op.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                {formData.clasificacion === 'MENOR' && (
                  <div>
                    <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                      Cantidad <span className="text-red-500">*</span>
                    </label>
                    <input
                      aria-label="Cantidad"
                      type="number"
                      min={1}
                      step={1}
                      name="cantidad"
                      value={formData.cantidad}
                      onChange={handleInputChange}
                      required
                      className="campo"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-bold text-black dark:text-white mb-1.5">Descripción</label>
                  <textarea
                    aria-label="Descripción"
                    name="descripcion"
                    rows={2}
                    value={formData.descripcion}
                    onChange={handleInputChange}
                    placeholder="Descripción..."
                    className="campo p-3 resize-none"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/30 p-4">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3">
                  Adquisición
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                      Fecha de Adquisición
                    </label>
                    <input
                      aria-label="Fecha de Adquisición"
                      type="date"
                      name="fecha_adquision"
                      value={formData.fecha_adquision}
                      onChange={handleInputChange}
                      className="campo"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-black dark:text-white mb-1.5">Costo (Bs.)</label>
                    <input
                      aria-label="Costo (Bs.)"
                      type="number"
                      step="0.01"
                      name="costo_adquision"
                      value={formData.costo_adquision}
                      onChange={handleInputChange}
                      placeholder="0.00"
                      className="campo"
                    />
                  </div>
                  {requiereMarcaProveedor(activo.tipo_activo) && (
                    <>
                      <div>
                        <label className="block text-xs font-bold text-black dark:text-white mb-1.5">Marca</label>
                        <select
                          aria-label="Marca"
                          name="marca_id"
                          value={formData.marca_id}
                          onChange={handleInputChange}
                          className="campo"
                        >
                          <option value="">-- Sin marca --</option>
                          {marcas.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.nombre}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-black dark:text-white mb-1.5">Proveedor</label>
                        <select
                          aria-label="Proveedor"
                          name="proveedor_id"
                          value={formData.proveedor_id}
                          onChange={handleInputChange}
                          className="campo"
                        >
                          <option value="">-- Sin proveedor --</option>
                          {proveedores.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.nombre}
                            </option>
                          ))}
                        </select>
                      </div>
                    </>
                  )}
                  <div>
                    <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                      Tipo de Constancia
                    </label>
                    <select
                      aria-label="Tipo de Constancia"
                      name="tipo_constancia"
                      value={formData.tipo_constancia}
                      onChange={handleInputChange}
                      className="campo"
                    >
                      <option value="">Seleccionar...</option>
                      <option value="FACTURA">Factura</option>
                      <option value="PROFORMA">Proforma</option>
                      <option value="RECIBO">Recibo</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-black dark:text-white mb-1.5">Nro. Constancia</label>
                    <input
                      aria-label="Nro. Constancia"
                      type="text"
                      name="nro_constancia"
                      value={formData.nro_constancia}
                      onChange={handleInputChange}
                      placeholder="Ej: 001-001234"
                      className="campo"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/30 p-4">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3">
                  Imagen del Activo
                </h4>
                {!imagenPreview ? (
                  <label
                    htmlFor="edit-activo-img"
                    className="flex flex-col items-center justify-center w-full h-28 border-2 border-gray-300 dark:border-gray-700 border-dashed rounded-xl cursor-pointer bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                  >
                    <div className="flex flex-col items-center justify-center py-3">
                      {subiendoImagen ? (
                        <VscLoading className="w-7 h-7 text-primary animate-spin" />
                      ) : (
                        <>
                          <VscCloudUpload className="w-7 h-7 mb-1 text-gray-500" />
                          <p className="text-xs text-gray-500">Click para subir foto (PNG, JPG, máx 5MB)</p>
                        </>
                      )}
                    </div>
                    <input
                      id="edit-activo-img"
                      type="file"
                      accept="image/*"
                      onChange={onImagenChange}
                      disabled={subiendoImagen}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <div className="relative">
                    <img
                      src={imagenPreview}
                      alt="preview"
                      className="w-full h-36 object-contain rounded-xl border border-gray-200 dark:border-gray-700 bg-black/5 dark:bg-white/5"
                    />
                    {subiendoImagen && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center rounded-xl bg-black/50 text-white">
                        <VscLoading className="w-7 h-7 mb-1 animate-spin" />
                        <p className="text-xs font-semibold">Subiendo imagen...</p>
                      </div>
                    )}
                    <BotonEliminar
                      titulo="Quitar imagen"
                      onClick={() => {
                        setImagenPreview('');
                        setFormData((p) => ({ ...p, imagen: '' }));
                      }}
                      deshabilitado={subiendoImagen}
                    />
                  </div>
                )}
              </div>

              {!esActivoSimple(activo.tipo_activo) && (
                <div className="rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-900/20 p-4">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-3">
                    Datos Técnicos - {getNombreTipoActivo(activo.tipo_activo)}
                  </h4>
                  {activo.tipo_activo === 'EQUIPO_TECNOLOGICO' && (
                    <div className="grid grid-cols-2 gap-3">
                      {(['modelo', 'procesador', 'memoria', 'capacidad_disco'] as const).map((k) => (
                        <div key={k}>
                          <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-400 capitalize">
                            {k === 'capacidad_disco' ? 'Almacenamiento' : k.replace('_', ' ')}
                          </label>
                          <input
                            aria-label={k === 'capacidad_disco' ? 'Almacenamiento' : k.replace('_', ' ')}
                            type="text"
                            value={camposEquipoTec[k]}
                            onChange={(e) => setCamposEquipoTec((p) => ({ ...p, [k]: e.target.value }))}
                            className="campo"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                  {activo.tipo_activo === 'CELULAR' && (
                    <div className="grid grid-cols-2 gap-3">
                      {(['modelo', 'procesador', 'memoria', 'capacidad_disco', 'imei_1', 'imei_2'] as const).map(
                        (k) => (
                          <div key={k}>
                            <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-400 capitalize">
                              {k === 'imei_1'
                                ? 'IMEI 1 (Opcional)'
                                : k === 'imei_2'
                                  ? 'IMEI 2 (Opcional)'
                                  : k === 'capacidad_disco'
                                    ? 'Almacenamiento'
                                    : k.replace('_', ' ')}
                            </label>
                            <input
                              aria-label={
                                k === 'imei_1'
                                  ? 'IMEI 1 (Opcional)'
                                  : k === 'imei_2'
                                    ? 'IMEI 2 (Opcional)'
                                    : k === 'capacidad_disco'
                                      ? 'Almacenamiento'
                                      : k.replace('_', ' ')
                              }
                              type="text"
                              value={camposCelular[k]}
                              onChange={(e) => setCamposCelular((p) => ({ ...p, [k]: e.target.value }))}
                              className="campo"
                            />
                          </div>
                        ),
                      )}
                    </div>
                  )}
                  {(activo.tipo_activo === 'VEHICULO' || activo.tipo_activo === 'MAQUINARIA') && (
                    <div className="grid grid-cols-2 gap-3">
                      {(['tipo_vehiculo', 'modelo', 'anho', 'motor', 'chasis', 'color', 'placa'] as const).map((k) => (
                        <div key={k}>
                          <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-400 capitalize">
                            {k === 'anho'
                              ? 'Año'
                              : k === 'tipo_vehiculo'
                                ? activo.tipo_activo === 'MAQUINARIA'
                                  ? 'Tipo de Maquinaria'
                                  : 'Tipo de Vehículo'
                                : k.replace(/_/g, ' ')}
                          </label>
                          <input
                            aria-label={
                              k === 'anho'
                                ? 'Año'
                                : k === 'tipo_vehiculo'
                                  ? activo.tipo_activo === 'MAQUINARIA'
                                    ? 'Tipo de Maquinaria'
                                    : 'Tipo de Vehículo'
                                  : k.replace(/_/g, ' ')
                            }
                            type={k === 'anho' ? 'number' : 'text'}
                            value={camposMotorizado[k]}
                            onChange={(e) => setCamposMotorizado((p) => ({ ...p, [k]: e.target.value }))}
                            className="campo"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                  {activo.tipo_activo === 'TERRENO' && (
                    <div className="grid grid-cols-2 gap-3">
                      {(['folio', 'nro_registro', 'area'] as const).map((k) => (
                        <div key={k}>
                          <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-400 capitalize">
                            {k.replace('_', ' ')}
                          </label>
                          <input
                            aria-label={k.replace('_', ' ')}
                            type={k === 'area' ? 'number' : 'text'}
                            value={camposTerreno[k]}
                            onChange={(e) => setCamposTerreno((p) => ({ ...p, [k]: e.target.value }))}
                            className="campo"
                          />
                        </div>
                      ))}
                      <div className="col-span-2">
                        <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-400">
                          Ubicación
                        </label>
                        <textarea
                          aria-label="Ubicación"
                          rows={2}
                          value={camposTerreno.ubicacion}
                          onChange={(e) => setCamposTerreno((p) => ({ ...p, ubicacion: e.target.value }))}
                          className="campo p-3 resize-none"
                        />
                      </div>
                    </div>
                  )}
                  {activo.tipo_activo === 'CONTENEDOR' && (
                    <div className="grid grid-cols-2 gap-3">
                      {(['tipo_contenedor', 'codigo_identificador', 'dimensiones'] as const).map((k) => (
                        <div key={k}>
                          <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-400 capitalize">
                            {k.replace(/_/g, ' ')}
                          </label>
                          <input
                            aria-label={k.replace(/_/g, ' ')}
                            type="text"
                            value={camposContenedor[k]}
                            onChange={(e) => setCamposContenedor((p) => ({ ...p, [k]: e.target.value }))}
                            className="campo"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                  {activo.tipo_activo === 'EQUIPAMIENTO_ESTACION_SERVICIO' && (
                    <div className="grid grid-cols-1 gap-3">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-400 capitalize">
                          Tipo de Equipamiento
                        </label>
                        <input
                          aria-label="Tipo de Equipamiento"
                          type="text"
                          value={camposEquipamientoEstacion.tipo_equipamiento}
                          onChange={(e) => setCamposEquipamientoEstacion({ tipo_equipamiento: e.target.value })}
                          placeholder="Ej: Surtidor / Dispensador, Bomba sumergible, Consola telemedición"
                          className="campo"
                        />
                      </div>
                    </div>
                  )}
                  {activo.tipo_activo === 'EQUIPAMIENTO_VEHICULO' && (
                    <div className="grid grid-cols-1 gap-3">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-400 capitalize">
                          Tipo de Equipamiento
                        </label>
                        <input
                          aria-label="Tipo de Equipamiento"
                          type="text"
                          value={camposEquipamientoVehiculo.tipo_equipamiento}
                          onChange={(e) => setCamposEquipamientoVehiculo({ tipo_equipamiento: e.target.value })}
                          placeholder="Ej: GPS Tracker, Radio Base VHF, Tacógrafo, Dashcam"
                          className="campo"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex justify-between items-center border-t border-gray-200 dark:border-gray-700 px-6 py-4 shrink-0 bg-gray-50/50 dark:bg-white/5">
              <p className="text-xs text-gray-500 dark:text-gray-500 font-mono">ID: #{activo.id}</p>
              <div className="flex gap-2.5">
                <Boton type="button" onClick={onClose} variante="secondary">
                  Cancelar
                </Boton>
                <Boton type="submit" cargando={subiendoImagen} className="disabled:opacity-60">
                  {subiendoImagen ? 'Subiendo imagen...' : 'Guardar'}
                </Boton>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
