import React, { useState } from 'react';
import { VscCheck, VscCircleSlash, VscCalendar, VscOpenPreview, VscTools } from 'react-icons/vsc';
import { ModalBase } from '../../ui/ModalBase';
import { CampoFormulario } from '../../ui/CampoFormulario';
import { FotosActividad } from '../registro/FotosActividad';
import type { FotoItem } from '../registro/FotosActividad';
import { CARPETAS_IMAGEN } from '../../../config';
import { hoyISO } from '../../../utils/fecha';
import type { ReservarSolicitud, SolicitudMantenimiento } from './types';
import { Boton } from '../../ui/Boton';

interface Props {
  s: SolicitudMantenimiento;
  puedeValidar: boolean;
  onVistaPrevia: () => void;
  onAgendar: (d: ReservarSolicitud & { firmado_url?: string }) => void;
  onReservar: (d: ReservarSolicitud) => void;
  onDevolver?: () => void;
  onRechazar: (motivo: string) => void;
  onConvertir: () => void;
}

type Modal = null | 'agendar' | 'reservar' | 'rechazar';

export const AccionesSolicitud: React.FC<Props> = ({
  s,
  puedeValidar,
  onVistaPrevia,
  onAgendar,
  onReservar,
  onDevolver,
  onRechazar,
  onConvertir,
}) => {
  const [modal, setModal] = useState<Modal>(null);
  const [firmado, setFirmado] = useState<FotoItem[]>([]);
  const [fecha, setFecha] = useState(hoyISO());
  const [desde, setDesde] = useState('07:30');
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState('');
  const cerrar = () => {
    setModal(null);
    setError('');
  };

  const enTramite = s.estado === 'PENDIENTE' || s.estado === 'FIRMADA' || s.estado === 'RESERVADA';

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {!s.es_menor && (
          <Boton type="button" onClick={onVistaPrevia} variante={s.estado === 'PENDIENTE' ? 'primary' : 'secondary'}>
            <VscOpenPreview className="h-4 w-4" />
            Vista previa e imprimir
          </Boton>
        )}
        {puedeValidar && s.estado === 'PENDIENTE' && (
          <Boton type="button" onClick={() => setModal('agendar')}>
            <VscCalendar className="h-4 w-4" />
            Validar y agendar
          </Boton>
        )}
        {puedeValidar && s.estado === 'FIRMADA' && (
          <Boton type="button" onClick={() => setModal('reservar')}>
            <VscCalendar className="h-4 w-4" />
            Reservar fecha
          </Boton>
        )}
        {puedeValidar && s.estado === 'RESERVADA' && (
          <Boton type="button" onClick={onConvertir}>
            <VscTools className="h-4 w-4" />
            Ingresó al taller
          </Boton>
        )}
        {onDevolver && (
          <Boton type="button" onClick={onDevolver}>
            <VscCheck className="h-4 w-4" />
            Devolución del taller
          </Boton>
        )}
        {puedeValidar && enTramite && (
          <Boton type="button" onClick={() => setModal('rechazar')} variante="secondary">
            <VscCircleSlash className="h-4 w-4" />
            Rechazar
          </Boton>
        )}
      </div>

      <ModalBase
        isOpen={modal === 'agendar'}
        titulo="Validar y agendar"
        subtitulo={`${s.taller || 'Taller'} · ${s.placa} · ${s.comercial}`}
        onClose={cerrar}
        onSubmit={(e) => {
          e.preventDefault();
          if (!fecha || !desde) return setError('Indica la fecha y la hora de inicio.');
          cerrar();
          onAgendar({ fecha_agenda: fecha, hora_agenda_inicio: desde, firmado_url: firmado[0]?.url });
        }}
        pie={
          <>
            <Boton type="button" onClick={cerrar} variante="secondary">
              Cancelar
            </Boton>
            <Boton type="submit">
              <VscCheck className="h-4 w-4" />
              Confirmar
            </Boton>
          </>
        }
      >
        <FotosActividad
          fotos={firmado}
          onChange={(f) => {
            setFirmado(f.slice(-1));
            setError('');
          }}
          max={1}
          etiqueta="Hoja firmada (opcional)"
          carpeta={CARPETAS_IMAGEN.ACTIVIDAD_VEHICULAR_SOLICITUDES}
        />
        <CampoFormulario etiqueta="Fecha del servicio" requerido>
          <input
            type="date"
            className="campo"
            min={hoyISO()}
            value={fecha}
            onChange={(e) => {
              setFecha(e.target.value);
              setError('');
            }}
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="Hora de inicio" requerido>
          <input
            type="time"
            className="campo"
            value={desde}
            onChange={(e) => {
              setDesde(e.target.value);
              setError('');
            }}
          />
        </CampoFormulario>
        {error && <p className="text-[11px] font-semibold text-red-600 dark:text-red-400">{error}</p>}
      </ModalBase>

      <ModalBase
        isOpen={modal === 'reservar'}
        titulo="Reservar con el taller"
        subtitulo={`${s.taller || 'Taller'} · ${s.placa}`}
        onClose={cerrar}
        onSubmit={(e) => {
          e.preventDefault();
          if (!fecha || !desde) return setError('Indica la fecha y la hora de inicio.');
          cerrar();
          onReservar({ fecha_agenda: fecha, hora_agenda_inicio: desde });
        }}
        pie={
          <>
            <Boton type="button" onClick={cerrar} variante="secondary">
              Cancelar
            </Boton>
            <Boton type="submit">
              <VscCheck className="h-4 w-4" />
              Reservar
            </Boton>
          </>
        }
      >
        <CampoFormulario etiqueta="Fecha del servicio" requerido>
          <input
            type="date"
            className="campo"
            min={hoyISO()}
            value={fecha}
            onChange={(e) => {
              setFecha(e.target.value);
              setError('');
            }}
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="Hora de inicio" requerido>
          <input
            type="time"
            className="campo"
            value={desde}
            onChange={(e) => {
              setDesde(e.target.value);
              setError('');
            }}
          />
        </CampoFormulario>
        {error && <p className="text-[11px] font-semibold text-red-600 dark:text-red-400">{error}</p>}
      </ModalBase>

      <ModalBase
        isOpen={modal === 'rechazar'}
        titulo="Rechazar solicitud"
        subtitulo={`${s.placa} · ${s.comercial}`}
        onClose={cerrar}
        onSubmit={(e) => {
          e.preventDefault();
          if (!motivo.trim()) return setError('Escribe el motivo del rechazo.');
          cerrar();
          onRechazar(motivo.trim());
        }}
        pie={
          <>
            <Boton type="button" onClick={cerrar} variante="secondary">
              Cancelar
            </Boton>
            <Boton type="submit">Rechazar</Boton>
          </>
        }
      >
        <CampoFormulario etiqueta="Motivo" requerido error={error}>
          <textarea
            rows={3}
            className="campo resize-none"
            value={motivo}
            onChange={(e) => {
              setMotivo(e.target.value);
              setError('');
            }}
            placeholder="El comercial verá este motivo"
          />
        </CampoFormulario>
      </ModalBase>
    </>
  );
};
