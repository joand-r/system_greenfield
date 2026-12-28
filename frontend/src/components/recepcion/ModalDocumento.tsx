import React, { useState } from 'react';
import { VscMail } from 'react-icons/vsc';
import { ModalBase } from '../ui/ModalBase';
import { CampoFormulario } from '../ui/CampoFormulario';
import { Boton } from '../ui/Boton';
import { SegmentedSwitch } from '../ui/SegmentedSwitch';
import { FotosActividad, type FotoItem } from '../vehiculos/registro/FotosActividad';
import { useToast } from '../../contexts/ToastContext';
import { CARPETAS_IMAGEN } from '../../config';
import { horaAhora, hoyISO } from '../../utils/fecha';
import { documentoService, type Direccion, type OpcionesDocumento } from '../../services/recepcion/documento.service';
import { comoErrorApp } from '../../utils/errores';

const MAX_ARCHIVOS = 5;

interface Props {
  opciones: OpcionesDocumento;
  direccion?: Direccion;
  onClose: () => void;
  onGuardado: () => void;
}

export const ModalDocumento: React.FC<Props> = ({ opciones, direccion = 'enviado', onClose, onGuardado }) => {
  const toast = useToast();
  const [guardando, setGuardando] = useState(false);
  const [archivos, setArchivos] = useState<FotoItem[]>([]);
  const [f, setF] = useState({
    direccion,
    fecha: hoyISO(),
    hora: horaAhora(),
    ubicacion: '',
    destinatario: '',
    remitente: '',
    recibidoPorId: '',
    dirigidoAId: '',
  });
  const poner = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF({ ...f, [k]: e.target.value });
  const enviado = f.direccion === 'enviado';

  const guardar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (enviado) {
      if (!f.ubicacion.trim()) return toast.warning('Falta la ubicación de envío', 'Escribe a dónde se envió');
      if (!f.destinatario.trim()) return toast.warning('Falta a quién va dirigido', 'Escribe el nombre');
    } else {
      if (!f.remitente.trim()) return toast.warning('Falta quién lo mandó', 'Escribe el nombre o la empresa');
      if (!f.recibidoPorId) return toast.warning('Falta quién lo recibió', 'Elige a la persona');
      if (!f.dirigidoAId) return toast.warning('Falta para quién va', 'Elige a la persona');
    }
    setGuardando(true);
    try {
      await documentoService.crear({
        direccion: f.direccion,
        fecha: f.fecha,
        hora: f.hora,
        ...(enviado
          ? { ubicacion: f.ubicacion.trim(), destinatario: f.destinatario.trim() }
          : {
              remitente: f.remitente.trim(),
              recibidoPorId: Number(f.recibidoPorId),
              dirigidoAId: Number(f.dirigidoAId),
            }),
        adjuntos: archivos.map((a) => a.url),
      });
      toast.success(enviado ? 'Documento enviado registrado' : 'Documento recibido registrado');
      onGuardado();
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.warning('No se pudo guardar', e?.message);
    } finally {
      setGuardando(false);
    }
  };

  const personal = (valor: string, campo: 'recibidoPorId' | 'dirigidoAId') => (
    <select
      aria-label={campo === 'recibidoPorId' ? 'Recibido por' : 'Dirigido a'}
      value={valor}
      onChange={poner(campo)}
      className="campo"
    >
      <option value="">Elegir...</option>
      {opciones.personal.map((p) => (
        <option key={p.id} value={p.id}>
          {p.nombre}
        </option>
      ))}
    </select>
  );

  return (
    <ModalBase
      isOpen
      titulo="Registrar documento"
      icono={VscMail}
      ancho="lg"
      onClose={onClose}
      onSubmit={guardar}
      pie={
        <>
          <Boton type="button" variante="secondary" onClick={onClose}>
            Cancelar
          </Boton>
          <Boton type="submit" cargando={guardando}>
            Guardar
          </Boton>
        </>
      }
    >
      <SegmentedSwitch<Direccion>
        aria-label="Tipo de movimiento"
        value={f.direccion}
        onChange={(v) => setF({ ...f, direccion: v })}
        options={[
          { value: 'enviado', label: 'Enviado' },
          { value: 'recibido', label: 'Recibido' },
        ]}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoFormulario etiqueta="Fecha" requerido>
          <input type="date" value={f.fecha} max={hoyISO()} onChange={poner('fecha')} className="campo" />
        </CampoFormulario>
        <CampoFormulario etiqueta="Hora" requerido>
          <input type="time" value={f.hora} onChange={poner('hora')} className="campo" />
        </CampoFormulario>
        {enviado ? (
          <>
            <CampoFormulario etiqueta="Ubicación de envío" requerido>
              <input type="text" value={f.ubicacion} onChange={poner('ubicacion')} maxLength={200} className="campo" />
            </CampoFormulario>
            <CampoFormulario etiqueta="Dirigido a" requerido>
              <input
                type="text"
                value={f.destinatario}
                onChange={poner('destinatario')}
                maxLength={120}
                className="campo"
              />
            </CampoFormulario>
          </>
        ) : (
          <>
            <CampoFormulario etiqueta="Enviado por (nombre o empresa)" requerido className="sm:col-span-2">
              <input type="text" value={f.remitente} onChange={poner('remitente')} maxLength={120} className="campo" />
            </CampoFormulario>
            <CampoFormulario etiqueta="Recibido por" requerido>
              {personal(f.recibidoPorId, 'recibidoPorId')}
            </CampoFormulario>
            <CampoFormulario etiqueta="Dirigido a" requerido>
              {personal(f.dirigidoAId, 'dirigidoAId')}
            </CampoFormulario>
          </>
        )}
        <div className="sm:col-span-2">
          <FotosActividad
            fotos={archivos}
            onChange={setArchivos}
            max={MAX_ARCHIVOS}
            etiqueta="PDF o JPG"
            carpeta={CARPETAS_IMAGEN.RECEPCION_DOCUMENTOS}
          />
        </div>
      </div>
    </ModalBase>
  );
};
