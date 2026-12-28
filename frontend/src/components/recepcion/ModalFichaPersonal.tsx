import React, { useRef, useState } from 'react';
import { VscAccount, VscCloudUpload, VscEye, VscFilePdf, VscTrash } from 'react-icons/vsc';
import { ModalBase } from '../ui/ModalBase';
import { CampoFormulario } from '../ui/CampoFormulario';
import { Boton, BotonIcono } from '../ui/Boton';
import { EstadoPill } from '../ui/TablaDatos';
import { useToast } from '../../contexts/ToastContext';
import { archivoABase64, esPdfArchivo } from '../../utils/archivo';
import { personalRecepcionService, type Persona, type TipoDocumento } from '../../services/recepcion/personal.service';
import { comoErrorApp } from '../../utils/errores';

const MAX_MB = 5;

interface Props {
  persona: Persona;
  puedeEditar: boolean;
  puedeDocumentos: boolean;
  onClose: () => void;
  onCambio: () => void;
}

const DOCUMENTOS: { tipo: TipoDocumento; titulo: string }[] = [
  { tipo: 'carnet', titulo: 'Carnet de identidad' },
  { tipo: 'licencia', titulo: 'Licencia de conducir' },
];

export const ModalFichaPersonal: React.FC<Props> = ({ persona, puedeEditar, puedeDocumentos, onClose, onCambio }) => {
  const toast = useToast();
  const [guardando, setGuardando] = useState(false);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const entrada = useRef<HTMLInputElement>(null);
  const [subiendo, setSubiendo] = useState<TipoDocumento>('carnet');
  const [f, setF] = useState({
    fechaNacimiento: persona.fechaNacimiento ?? '',
    licenciaVence: persona.licenciaVence ?? '',
    celularPersonal: persona.celularPersonal ?? '',
    celularCorporativo: persona.celularCorporativo ?? '',
    emergenciaNombre: persona.emergenciaNombre ?? '',
    emergenciaTelefono: persona.emergenciaTelefono ?? '',
  });
  const poner = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const guardar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!!f.emergenciaNombre.trim() !== !!f.emergenciaTelefono.trim())
      return toast.warning('Contacto de emergencia', 'Anota el nombre y el teléfono (los dos, o ninguno)');
    setGuardando(true);
    try {
      await personalRecepcionService.guardarFicha(persona.id, {
        fechaNacimiento: f.fechaNacimiento || null,
        licenciaVence: f.licenciaVence || null,
        celularPersonal: f.celularPersonal.trim() || null,
        celularCorporativo: f.celularCorporativo.trim() || null,
        emergenciaNombre: f.emergenciaNombre.trim() || null,
        emergenciaTelefono: f.emergenciaTelefono.trim() || null,
      });
      toast.success('Ficha guardada');
      onCambio();
      onClose();
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.warning('No se pudo guardar', e?.message);
    } finally {
      setGuardando(false);
    }
  };

  const ver = async (tipo: TipoDocumento) => {
    const w = window.open('', '_blank');
    setOcupado(`ver-${tipo}`);
    try {
      const url = await personalRecepcionService.urlDocumento(persona.id, tipo);
      if (w) {
        w.opener = null;
        w.location.href = url;
      } else window.location.href = url;
    } catch (causa) {
      const e = comoErrorApp(causa);
      w?.close();
      toast.warning('No se pudo abrir el PDF', e?.message);
    } finally {
      setOcupado(null);
    }
  };

  const elegir = (tipo: TipoDocumento) => {
    setSubiendo(tipo);
    entrada.current?.click();
  };

  const subir = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0];
    e.target.value = '';
    if (!archivo) return;
    if (!esPdfArchivo(archivo)) return toast.warning('Solo PDF', 'El archivo debe ser un PDF');
    if (archivo.size > MAX_MB * 1024 * 1024)
      return toast.warning('PDF muy pesado', `Máximo ${MAX_MB} MB. Comprímelo o sube uno más liviano.`);
    setOcupado(`subir-${subiendo}`);
    try {
      await personalRecepcionService.subirDocumento(persona.id, subiendo, await archivoABase64(archivo));
      toast.success('PDF guardado');
      onCambio();
    } catch (causa) {
      const err = comoErrorApp(causa);
      toast.warning('No se pudo subir el PDF', err?.message);
    } finally {
      setOcupado(null);
    }
  };

  const quitar = async (tipo: TipoDocumento) => {
    setOcupado(`quitar-${tipo}`);
    try {
      await personalRecepcionService.quitarDocumento(persona.id, tipo);
      toast.success('PDF quitado');
      onCambio();
    } catch (causa) {
      const err = comoErrorApp(causa);
      toast.warning('No se pudo quitar el PDF', err?.message);
    } finally {
      setOcupado(null);
    }
  };

  const tiene = (tipo: TipoDocumento) => (tipo === 'carnet' ? persona.tieneCarnet : persona.tieneLicencia);

  return (
    <ModalBase
      isOpen
      titulo={persona.nombre}
      subtitulo={[persona.cargo, persona.departamento].filter(Boolean).join(' · ')}
      icono={VscAccount}
      ancho="lg"
      onClose={onClose}
      onSubmit={puedeEditar ? guardar : undefined}
      pie={
        puedeEditar ? (
          <>
            <Boton type="button" variante="secondary" onClick={onClose}>
              Cancelar
            </Boton>
            <Boton type="submit" cargando={guardando}>
              Guardar
            </Boton>
          </>
        ) : (
          <Boton type="button" variante="secondary" onClick={onClose}>
            Cerrar
          </Boton>
        )
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoFormulario etiqueta="Fecha de nacimiento">
          <input
            type="date"
            value={f.fechaNacimiento}
            onChange={poner('fechaNacimiento')}
            disabled={!puedeEditar}
            className="campo"
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="Vencimiento de la licencia">
          <input
            type="date"
            value={f.licenciaVence}
            onChange={poner('licenciaVence')}
            disabled={!puedeEditar}
            className="campo"
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="Celular personal">
          <input
            type="tel"
            value={f.celularPersonal}
            onChange={poner('celularPersonal')}
            maxLength={30}
            disabled={!puedeEditar}
            className="campo"
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="Celular corporativo">
          <input
            type="tel"
            value={f.celularCorporativo}
            onChange={poner('celularCorporativo')}
            maxLength={30}
            disabled={!puedeEditar}
            className="campo"
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="Contacto de emergencia">
          <input
            type="text"
            value={f.emergenciaNombre}
            onChange={poner('emergenciaNombre')}
            maxLength={120}
            disabled={!puedeEditar}
            className="campo"
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="Teléfono de emergencia">
          <input
            type="tel"
            value={f.emergenciaTelefono}
            onChange={poner('emergenciaTelefono')}
            maxLength={30}
            disabled={!puedeEditar}
            className="campo"
          />
        </CampoFormulario>
      </div>

      {puedeDocumentos && (
        <div className="space-y-2">
          <h3 className="border-b border-stroke pb-1.5 text-[11px] font-bold uppercase tracking-wider text-body-color dark:border-stroke-dark dark:text-body-color-dark">
            Documentos (PDF)
          </h3>
          <input ref={entrada} type="file" accept=".pdf,application/pdf" className="hidden" onChange={subir} />
          {DOCUMENTOS.map(({ tipo, titulo }) => (
            <div
              key={tipo}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stroke p-3 dark:border-stroke-dark"
            >
              <div className="flex items-center gap-2.5">
                <VscFilePdf className="h-5 w-5 text-red-500" />
                <div>
                  <p className="font-bold text-black dark:text-white">{titulo}</p>
                  <EstadoPill tono={tiene(tipo) ? 'ok' : 'neutro'}>{tiene(tipo) ? 'Cargado' : 'Sin cargar'}</EstadoPill>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {tiene(tipo) && (
                  <BotonIcono
                    icono={VscEye}
                    etiqueta={`Ver ${titulo}`}
                    tono="info"
                    onClick={() => ver(tipo)}
                    cargando={ocupado === `ver-${tipo}`}
                  />
                )}
                {puedeEditar && (
                  <Boton
                    type="button"
                    variante="soft"
                    tamano="sm"
                    icono={VscCloudUpload}
                    cargando={ocupado === `subir-${tipo}`}
                    onClick={() => elegir(tipo)}
                  >
                    {tiene(tipo) ? 'Reemplazar' : 'Subir PDF'}
                  </Boton>
                )}
                {puedeEditar && tiene(tipo) && (
                  <BotonIcono
                    icono={VscTrash}
                    etiqueta={`Quitar ${titulo}`}
                    tono="peligro"
                    onClick={() => quitar(tipo)}
                    cargando={ocupado === `quitar-${tipo}`}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </ModalBase>
  );
};
