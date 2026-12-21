import React from "react";
import ComboboxCreator from "@/components/ui/ComboboxCreator";
import { Lugar } from "@/services/activos/lugar.service";
import { Marca } from "@/services/activos/marca.service";
import { Proveedor } from "@/services/activos/proveedor.service";
import { getNombreEstadoActivo } from "@/services/activos/activo.service";
import { ActivoImagenUploader } from "./ActivoImagenUploader";

interface InformacionBasicaSectionProps {
  formData: {
    codigo?: string;
    nombre: string;
    serie: string;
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
  };
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
  onLugarChange: (lugarId: string) => void;
  onMarcaChange: (marcaId: string) => void;
  onProveedorChange: (proveedorId: string) => void;
  lugares: Lugar[];
  marcas: Marca[];
  proveedores: Proveedor[];
  /** Maquinaria: el código lo escriben ellos (es su identificador) en vez de generarse solo */
  codigoManual?: boolean;
  codigoProximo: string;
  cargandoCodigo: boolean;
  onReloadSelects: () => Promise<void>;
  mostrarMarcaProveedor: boolean;
  imagenPreview: string;
  subiendoImagen: boolean;
  onImagenChange: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  onEliminarImagen: () => void;
}

export const InformacionBasicaSection: React.FC<InformacionBasicaSectionProps> = ({
  formData,
  onChange,
  onLugarChange,
  onMarcaChange,
  onProveedorChange,
  lugares,
  marcas,
  proveedores,
  codigoManual = false,
  codigoProximo,
  cargandoCodigo,
  onReloadSelects,
  mostrarMarcaProveedor,
  imagenPreview,
  subiendoImagen,
  onImagenChange,
  onEliminarImagen,
}) => {
  return (
    <div className="mb-8 tarjeta p-6 font-fruitela">
      <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-black/70 dark:text-white/70 border-b border-black/5 dark:border-white/5 pb-2">
        2. Información Básica
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {codigoManual && (
          <div className="md:col-span-2">
            <label htmlFor="codigo" className="mb-1.5 block text-xs font-bold text-dark dark:text-white">
              Código del equipo <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="codigo"
              id="codigo"
              value={formData.codigo ?? ''}
              onChange={onChange}
              placeholder="Ej: MQ-014"
              maxLength={50}
              required
              className="campo uppercase"
            />
            <p className="mt-1 text-[11px] text-body-color dark:text-body-color-dark">El código que ya usan para este equipo. Es su identificador y no se puede repetir.</p>
          </div>
        )}
        <div>
          <label
            htmlFor="nombre"
            className="mb-1.5 block text-xs font-bold text-dark dark:text-white"
          >
            Nombre del Activo <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            name="nombre"
            id="nombre"
            value={formData.nombre}
            onChange={onChange}
            placeholder="Ej: Laptop Dell Inspiron"
            required
            className="campo"
          />
        </div>

        <div>
          <label
            htmlFor="estado"
            className="mb-1.5 block text-xs font-bold text-dark dark:text-white"
          >
            Estado
          </label>
          <select
            name="estado"
            id="estado"
            value={formData.estado}
            onChange={onChange}
            className="campo"
          >
            <option value="NUEVO">{getNombreEstadoActivo("NUEVO")}</option>
            <option value="USADO">{getNombreEstadoActivo("USADO")}</option>
            <option value="DISPONIBLE">{getNombreEstadoActivo("DISPONIBLE")}</option>
            <option value="ASIGNADO">{getNombreEstadoActivo("ASIGNADO")}</option>
            <option value="DANADO">{getNombreEstadoActivo("DANADO")}</option>
            <option value="REPARADO">{getNombreEstadoActivo("REPARADO")}</option>
            <option value="DESUSO">{getNombreEstadoActivo("DESUSO")}</option>
            <option value="DONADO">{getNombreEstadoActivo("DONADO")}</option>
            <option value="VENDIDO">{getNombreEstadoActivo("VENDIDO")}</option>
            <option value="TRANSFERIR">{getNombreEstadoActivo("TRANSFERIR")}</option>
          </select>
        </div>

        <div>
          <ComboboxCreator
            label="Lugar"
            placeholder="-- Seleccione un lugar --"
            value={formData.lugar_id}
            options={lugares}
            type="lugar"
            required
            onChange={onLugarChange}
            onCreated={onReloadSelects}
          />

          {!codigoManual && codigoProximo && (
            <div className="mt-3 rounded-xl bg-blue-50 dark:bg-blue-900/20 p-3 border border-blue-200 dark:border-blue-800">
              <p className="text-xs text-blue-800 dark:text-blue-300">
                <strong>Código que se asignará:</strong> {codigoProximo}
              </p>
            </div>
          )}

          {!codigoManual && cargandoCodigo && (
            <div className="mt-3">
              <p className="text-xs text-gray-400">
                Cargando código...
              </p>
            </div>
          )}
        </div>

        {mostrarMarcaProveedor && (
          <div>
            <ComboboxCreator
              label="Marca"
              placeholder="-- Seleccione una marca --"
              value={formData.marca_id}
              options={marcas}
              type="marca"
              onChange={onMarcaChange}
              onCreated={onReloadSelects}
            />
          </div>
        )}

        {mostrarMarcaProveedor && (
          <div>
            <ComboboxCreator
              label="Proveedor"
              placeholder="-- Seleccione un proveedor --"
              value={formData.proveedor_id}
              options={proveedores}
              type="proveedor"
              onChange={onProveedorChange}
              onCreated={onReloadSelects}
            />
          </div>
        )}

        <div>
          <label
            htmlFor="fecha_adquision"
            className="mb-1.5 block text-xs font-bold text-dark dark:text-white"
          >
            Fecha de Adquisición
          </label>
          <input
            type="date"
            name="fecha_adquision"
            id="fecha_adquision"
            value={formData.fecha_adquision}
            onChange={onChange}
            className="campo"
          />
        </div>

        <div>
          <label
            htmlFor="costo_adquision"
            className="mb-1.5 block text-xs font-bold text-dark dark:text-white"
          >
            Costo de Adquisición (S/)
          </label>
          <input
            type="number"
            step="0.01"
            name="costo_adquision"
            id="costo_adquision"
            value={formData.costo_adquision}
            onChange={onChange}
            placeholder="0.00"
            className="campo"
          />
        </div>

        <div>
          <label
            htmlFor="serie"
            className="mb-1.5 block text-xs font-bold text-dark dark:text-white"
          >
            Nro. de Serie
          </label>
          <input
            type="text"
            name="serie"
            id="serie"
            value={formData.serie}
            onChange={onChange}
            placeholder="Ej: SN-12345678"
            className="campo"
          />
        </div>

        <ActivoImagenUploader
          imagenPreview={imagenPreview}
          subiendoImagen={subiendoImagen}
          onImagenChange={onImagenChange}
          onEliminarImagen={onEliminarImagen}
        />

        <div className="md:col-span-2">
          <label
            htmlFor="descripcion"
            className="mb-1.5 block text-xs font-bold text-dark dark:text-white"
          >
            Descripción
          </label>
          <textarea
            name="descripcion"
            id="descripcion"
            rows={3}
            value={formData.descripcion}
            onChange={onChange}
            placeholder="Describe el activo..."
            className="campo"
          />
        </div>

        <div>
          <label
            htmlFor="tipo_constancia"
            className="mb-1.5 block text-xs font-bold text-dark dark:text-white"
          >
            Tipo de Constancia
          </label>
          <select
            name="tipo_constancia"
            id="tipo_constancia"
            value={formData.tipo_constancia}
            onChange={onChange}
            className="campo"
          >
            <option value="">Seleccionar...</option>
            <option value="FACTURA">Factura</option>
            <option value="PROFORMA">Proforma</option>
            <option value="RECIBO">Recibo</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="nro_constancia"
            className="mb-1.5 block text-xs font-bold text-dark dark:text-white"
          >
            Número de Constancia
          </label>
          <input
            type="text"
            name="nro_constancia"
            id="nro_constancia"
            value={formData.nro_constancia}
            onChange={onChange}
            placeholder="Ej: 001-001234"
            className="campo"
          />
        </div>
      </div>
    </div>
  );
};
