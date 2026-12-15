import React, { useState } from 'react';
import { VscCheck, VscCircleSlash, VscCalendar, VscOpenPreview, VscTools } from 'react-icons/vsc';
import { ModalBase } from '../../ui/ModalBase';
import { CampoFormulario } from '../../ui/CampoFormulario';
import { FotosActividad } from '../registro/FotosActividad';
import type { FotoItem } from '../registro/FotosActividad';
import { CARPETAS_IMAGEN } from '../../../config';
import { hoyISO } from '../../../utils/fecha';
import type { ReservarSolicitud, SolicitudMantenimiento } from './types';

interface Props {
  s: SolicitudMantenimiento;
  /** Permiso "Validar y aprobar": sin él solo se ve la vista previa */
  puedeValidar: boolean;
  /** Abre la vista previa de la hoja para revisarla e imprimirla */
  onVistaPrevia: () => void;
  onAgendar: (d: ReservarSolicitud & { firmado_url?: string }) => void;
  /** Solo para solicitudes que ya estaban firmadas antes de unir los pasos */
  onReservar: (d: ReservarSolicitud) => void;
  /** Devolución del taller (solo si el mantenimiento sigue abierto) */
  onDevolver?: () => void;
  onRechazar: (motivo: string) => void;
  onConvertir: () => void;
}

type Modal = null | 'agendar' | 'reservar' | 'rechazar';

/** Lo que el operador puede hacer según el estado: vista previa e impresión, validar y agendar, ingreso al taller, devolución y rechazar */
export const AccionesSolicitud: React.FC<Props> = ({ s, puedeValidar, onVistaPrevia, onAgendar, onReservar, onDevolver, onRechazar, onConvertir }) => {
  const [modal, setModal] = useState<Modal>(null);
  const [firmado, setFirmado] = useState<FotoItem[]>([]);
  const [fecha, setFecha] = useState(hoyISO());
  const [desde, setDesde] = useState('07:30');
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState('');
  const cerrar = () => { setModal(null); setError(''); };

  const enTramite = s.estado === 'PENDIENTE' || s.estado === 'FIRMADA' || s.estado === 'RESERVADA';

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onVistaPrevia} className={`btn btn-md ${s.estado === 'PENDIENTE' ? 'btn-primary' : 'btn-secondary'}`}><VscOpenPreview className="h-4 w-4" />Vista previa e imprimir</button>
        {puedeValidar && s.estado === 'PENDIENTE' && <button type="button" onClick={() => setModal('agendar')} className="btn btn-md btn-primary"><VscCalendar className="h-4 w-4" />Validar y agendar</button>}
        {puedeValidar && s.estado === 'FIRMADA' && <button type="button" onClick={() => setModal('reservar')} className="btn btn-md btn-primary"><VscCalendar className="h-4 w-4" />Reservar fecha</button>}
        {puedeValidar && s.estado === 'RESERVADA' && <button type="button" onClick={onConvertir} className="btn btn-md btn-primary"><VscTools className="h-4 w-4" />Ingresó al taller</button>}
        {onDevolver && <button type="button" onClick={onDevolver} className="btn btn-md btn-primary"><VscCheck className="h-4 w-4" />Devolución del taller</button>}
        {puedeValidar && enTramite && <button type="button" onClick={() => setModal('rechazar')} className="btn btn-md btn-secondary"><VscCircleSlash className="h-4 w-4" />Rechazar</button>}
      </div>

      <ModalBase
        isOpen={modal === 'agendar'} titulo="Validar y agendar" subtitulo={`${s.taller || 'Taller'} · ${s.placa} · ${s.comercial}`} onClose={cerrar}
        onSubmit={(e) => {
          e.preventDefault();
          if (!fecha || !desde) return setError('Indica la fecha y la hora de inicio.');
          cerrar();
          onAgendar({ fecha_agenda: fecha, hora_agenda_inicio: desde, firmado_url: firmado[0]?.url });
        }}
        pie={<><button type="button" onClick={cerrar} className="btn btn-md btn-secondary">Cancelar</button><button type="submit" className="btn btn-md btn-primary"><VscCheck className="h-4 w-4" />Confirmar</button></>}
      >
        <FotosActividad fotos={firmado} onChange={(f) => { setFirmado(f.slice(-1)); setError(''); }} max={1} etiqueta="Hoja firmada (opcional)" carpeta={CARPETAS_IMAGEN.ACTIVIDAD_VEHICULAR_SOLICITUDES} />
        <CampoFormulario etiqueta="Fecha del servicio" requerido>
          <input type="date" className="campo" min={hoyISO()} value={fecha} onChange={(e) => { setFecha(e.target.value); setError(''); }} />
        </CampoFormulario>
        <CampoFormulario etiqueta="Hora de inicio" requerido><input type="time" className="campo" value={desde} onChange={(e) => { setDesde(e.target.value); setError(''); }} /></CampoFormulario>
        {error && <p className="text-[11px] font-semibold text-red-600 dark:text-red-400">{error}</p>}
      </ModalBase>

      <ModalBase
        isOpen={modal === 'reservar'} titulo="Reservar con el taller" subtitulo={`${s.taller || 'Taller'} · ${s.placa}`} onClose={cerrar}
        onSubmit={(e) => {
          e.preventDefault();
          if (!fecha || !desde) return setError('Indica la fecha y la hora de inicio.');
          cerrar();
          onReservar({ fecha_agenda: fecha, hora_agenda_inicio: desde });
        }}
        pie={<><button type="button" onClick={cerrar} className="btn btn-md btn-secondary">Cancelar</button><button type="submit" className="btn btn-md btn-primary"><VscCheck className="h-4 w-4" />Reservar</button></>}
      >
        <CampoFormulario etiqueta="Fecha del servicio" requerido>
          <input type="date" className="campo" min={hoyISO()} value={fecha} onChange={(e) => { setFecha(e.target.value); setError(''); }} />
        </CampoFormulario>
        <CampoFormulario etiqueta="Hora de inicio" requerido><input type="time" className="campo" value={desde} onChange={(e) => { setDesde(e.target.value); setError(''); }} /></CampoFormulario>
        {error && <p className="text-[11px] font-semibold text-red-600 dark:text-red-400">{error}</p>}
      </ModalBase>

      <ModalBase
        isOpen={modal === 'rechazar'} titulo="Rechazar solicitud" subtitulo={`${s.placa} · ${s.comercial}`} onClose={cerrar}
        onSubmit={(e) => {
          e.preventDefault();
          if (!motivo.trim()) return setError('Escribe el motivo del rechazo.');
          cerrar();
          onRechazar(motivo.trim());
        }}
        pie={<><button type="button" onClick={cerrar} className="btn btn-md btn-secondary">Cancelar</button><button type="submit" className="btn btn-md btn-primary">Rechazar</button></>}
      >
        <CampoFormulario etiqueta="Motivo" requerido error={error}>
          <textarea rows={3} className="campo resize-none" value={motivo} onChange={(e) => { setMotivo(e.target.value); setError(''); }} placeholder="El comercial verá este motivo" />
        </CampoFormulario>
      </ModalBase>
    </>
  );
};
