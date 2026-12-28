import React, { useEffect, useRef, useState } from 'react';
import { VscAccount, VscCloudUpload, VscEye, VscFilePdf, VscTrash } from 'react-icons/vsc';
import { ModalBase } from '../ui/ModalBase';
import { CampoFormulario } from '../ui/CampoFormulario';
import { Boton, BotonIcono } from '../ui/Boton';
import { EstadoPill } from '../ui/TablaDatos';
import { useToast } from '../../contexts/ToastContext';
import { useAuth } from '../../contexts/AuthContext';
import { archivoABase64, esPdfArchivo } from '../../utils/archivo';
import { comoErrorApp } from '../../utils/errores';
import { ETIQUETA_TIPO, type TipoPersonal } from '../../utils/tipoPersonal';
import { estadoVencimiento } from '../recepcion/fechas';
import { organizacionService, type Departamento } from '../../services/organizacion/organizacion.service';
import { lineaService } from '../../services/telefonia/linea.service';
import { personalRecepcionService, type Persona, type TipoDocumento } from '../../services/recepcion/personal.service';

const MAX_MB = 5;

interface Props {
  persona: PersonaParcial | null;
  modo: 'gestion' | 'recepcion';
  tiposDisponibles: TipoPersonal[];
  tipoInicial?: TipoPersonal;
  onClose: () => void;
  onCambio: () => void;
}

export type PersonaParcial = Pick<Persona, 'id' | 'nombre'> & Partial<Persona>;

type Documento = { tipo: TipoDocumento; titulo: string; campo: 'carnetVence' | 'licenciaVence' };

const DOCUMENTOS: Documento[] = [
  { tipo: 'carnet', titulo: 'Carnet de identidad', campo: 'carnetVence' },
  { tipo: 'licencia', titulo: 'Licencia de conducir', campo: 'licenciaVence' },
];

const Seccion: React.FC<{ titulo: string; children: React.ReactNode }> = ({ titulo, children }) => (
  <div className="space-y-3">
    <h3 className="border-b border-stroke pb-1.5 text-[11px] font-bold uppercase tracking-wider text-body-color dark:border-stroke-dark dark:text-body-color-dark">
      {titulo}
    </h3>
    {children}
  </div>
);

const formularioDe = (p: PersonaParcial | null, tipo: TipoPersonal) => ({
  nombre: p?.nombre ?? '',
  tipo: p?.tipo ?? tipo,
  departamento: p?.departamento ?? '',
  cargo: p?.cargo ?? '',
  ci: p?.ci ?? '',
  zona: p?.zona ?? '',
  estado: p?.estado ?? ('ACTIVO' as 'ACTIVO' | 'INACTIVO'),
  fechaNacimiento: p?.fechaNacimiento ?? '',
  celularPersonal: p?.celularPersonal ?? '',
  celularCorporativo: p?.celularCorporativo ?? '',
  emergenciaNombre: p?.emergenciaNombre ?? '',
  emergenciaTelefono: p?.emergenciaTelefono ?? '',
  carnetVence: p?.carnetVence ?? '',
  licenciaVence: p?.licenciaVence ?? '',
});

export const ModalPersonal: React.FC<Props> = ({
  persona: inicial,
  modo,
  tiposDisponibles,
  tipoInicial = 'GREENFIELD',
  onClose,
  onCambio,
}) => {
  const toast = useToast();
  const { tienePermiso } = useAuth();
  const [persona, setPersona] = useState<PersonaParcial | null>(inicial);
  const [f, setF] = useState(formularioDe(inicial, tipoInicial));
  const [catalogo, setCatalogo] = useState<Departamento[]>([]);
  const [cargandoFicha, setCargandoFicha] = useState(modo === 'gestion' && !!inicial);
  const [guardando, setGuardando] = useState(false);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const entrada = useRef<HTMLInputElement>(null);
  const [subiendo, setSubiendo] = useState<TipoDocumento>('carnet');

  const esGestion = modo === 'gestion';
  const editaLaboral = esGestion;
  const editaFicha = esGestion || tienePermiso('rec_personal_editar');
  const puedeVerPdf = tienePermiso('rec_personal_documentos');
  const puedeSubirPdf = puedeVerPdf && tienePermiso('rec_personal_editar');
  const esFamilia = f.tipo === 'FAMILIA';
  const nuevo = !persona;

  useEffect(() => {
    if (!esGestion) return;
    organizacionService
      .getAll()
      .then(setCatalogo)
      .catch(() => setCatalogo([]));
  }, [esGestion]);

  useEffect(() => {
    if (!esGestion || !inicial) return;
    lineaService
      .getPersonalPorId(inicial.id)
      .then((p) => {
        setPersona(p);
        setF(formularioDe(p, tipoInicial));
      })
      .catch((causa) => toast.warning('No se pudo cargar la ficha', comoErrorApp(causa)?.message))
      .finally(() => setCargandoFicha(false));
  }, []);

  const poner = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF((prev) => ({ ...prev, [k]: e.target.value }));

  const departamentoActual = catalogo.find((d) => d.nombre === f.departamento);
  const departamentos = catalogo.filter((d) => d.estado === 'ACTIVO' || d.nombre === f.departamento);
  const cargos = (departamentoActual?.cargos || []).filter((c) => c.estado === 'ACTIVO' || c.nombre === f.cargo);

  const ficha = () => ({
    fechaNacimiento: f.fechaNacimiento || null,
    celularPersonal: f.celularPersonal.trim() || null,
    celularCorporativo: f.celularCorporativo.trim() || null,
    emergenciaNombre: f.emergenciaNombre.trim() || null,
    emergenciaTelefono: f.emergenciaTelefono.trim() || null,
    carnetVence: f.carnetVence || null,
    licenciaVence: f.licenciaVence || null,
  });

  const guardar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (editaLaboral && !f.nombre.trim()) return toast.warning('Falta el nombre', 'Escribe el nombre completo');
    if (editaLaboral && !esFamilia && (!f.departamento.trim() || !f.cargo.trim()))
      return toast.warning('Falta el cargo', 'Elige el departamento y el cargo');
    if (!!f.emergenciaNombre.trim() !== !!f.emergenciaTelefono.trim())
      return toast.warning('Contacto de emergencia', 'Anota el nombre y el teléfono (los dos, o ninguno)');
    setGuardando(true);
    try {
      if (esGestion) {
        const datos = {
          nombre: f.nombre.trim(),
          departamento: esFamilia ? undefined : f.departamento.trim(),
          cargo: esFamilia ? undefined : f.cargo.trim(),
          ci: f.ci.trim() || undefined,
          zona: esFamilia ? undefined : f.zona.trim() || undefined,
          estado: f.estado,
          tipo: f.tipo,
          ficha: ficha(),
        };
        if (persona)
          await lineaService.updatePersonal(persona.id, {
            ...datos,
            ci: f.ci.trim(),
            zona: esFamilia ? undefined : f.zona.trim(),
          });
        else await lineaService.createPersonal(datos);
        toast.success(persona ? 'Personal actualizado' : 'Personal registrado');
      } else if (persona) {
        await personalRecepcionService.guardarFicha(persona.id, ficha());
        toast.success('Ficha guardada');
      }
      onCambio();
      onClose();
    } catch (causa) {
      toast.warning('No se pudo guardar', comoErrorApp(causa)?.message);
    } finally {
      setGuardando(false);
    }
  };

  const tiene = (tipo: TipoDocumento) => (tipo === 'carnet' ? persona?.tieneCarnet : persona?.tieneLicencia);

  const refrescar = async () => {
    if (!persona) return;
    try {
      const lista = await personalRecepcionService.listar();
      const actual = lista.find((p) => p.id === persona.id);
      if (actual)
        setPersona((p) => (p ? { ...p, tieneCarnet: actual.tieneCarnet, tieneLicencia: actual.tieneLicencia } : p));
    } catch {
      return;
    }
    onCambio();
  };

  const ver = async (tipo: TipoDocumento) => {
    if (!persona) return;
    const w = window.open('', '_blank');
    setOcupado(`ver-${tipo}`);
    try {
      const url = await personalRecepcionService.urlDocumento(persona.id, tipo);
      if (w) {
        w.opener = null;
        w.location.href = url;
      } else window.location.href = url;
    } catch (causa) {
      w?.close();
      toast.warning('No se pudo abrir el PDF', comoErrorApp(causa)?.message);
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
    if (!archivo || !persona) return;
    if (!esPdfArchivo(archivo)) return toast.warning('Solo PDF', 'El archivo debe ser un PDF');
    if (archivo.size > MAX_MB * 1024 * 1024)
      return toast.warning('PDF muy pesado', `Máximo ${MAX_MB} MB. Comprímelo o sube uno más liviano.`);
    setOcupado(`subir-${subiendo}`);
    try {
      await personalRecepcionService.subirDocumento(persona.id, subiendo, await archivoABase64(archivo));
      toast.success('PDF guardado');
      await refrescar();
    } catch (causa) {
      toast.warning('No se pudo subir el PDF', comoErrorApp(causa)?.message);
    } finally {
      setOcupado(null);
    }
  };

  const quitar = async (tipo: TipoDocumento) => {
    if (!persona) return;
    setOcupado(`quitar-${tipo}`);
    try {
      await personalRecepcionService.quitarDocumento(persona.id, tipo);
      toast.success('PDF quitado');
      await refrescar();
    } catch (causa) {
      toast.warning('No se pudo quitar el PDF', comoErrorApp(causa)?.message);
    } finally {
      setOcupado(null);
    }
  };

  const puedeGuardar = editaLaboral || editaFicha;
  const fechaDisabled = !editaFicha || cargandoFicha;

  return (
    <ModalBase
      isOpen
      titulo={nuevo ? 'Registrar nuevo colaborador' : persona.nombre}
      subtitulo={
        nuevo
          ? 'Datos laborales, personales y documentos.'
          : esFamilia
            ? 'Familia'
            : [persona.cargo, persona.departamento].filter(Boolean).join(' · ')
      }
      icono={VscAccount}
      ancho="lg"
      onClose={onClose}
      onSubmit={puedeGuardar ? guardar : undefined}
      pie={
        puedeGuardar ? (
          <>
            <Boton type="button" variante="secondary" onClick={onClose}>
              Cancelar
            </Boton>
            <Boton type="submit" cargando={guardando} disabled={cargandoFicha}>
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
      <Seccion titulo="Datos laborales">
        <div className="grid gap-4 sm:grid-cols-2">
          <CampoFormulario etiqueta="Nombre completo" requerido={editaLaboral} className="sm:col-span-2">
            <input
              type="text"
              value={f.nombre}
              onChange={poner('nombre')}
              disabled={!editaLaboral || cargandoFicha}
              placeholder="Ej: Lic. Juan Pérez Morales"
              className="campo"
            />
          </CampoFormulario>
          <CampoFormulario etiqueta="Tipo">
            <select value={f.tipo} onChange={poner('tipo')} disabled={!editaLaboral || cargandoFicha} className="campo">
              {[...new Set<TipoPersonal>([...tiposDisponibles, f.tipo])].map((t) => (
                <option key={t} value={t}>
                  {ETIQUETA_TIPO[t]}
                </option>
              ))}
            </select>
          </CampoFormulario>
          {!nuevo && (
            <CampoFormulario etiqueta="Estado">
              <select
                value={f.estado}
                onChange={poner('estado')}
                disabled={!editaLaboral || cargandoFicha}
                className="campo"
              >
                <option value="ACTIVO">Activo (habilitado)</option>
                <option value="INACTIVO">No disponible (no se puede elegir)</option>
              </select>
            </CampoFormulario>
          )}
          {!esFamilia && (
            <>
              <CampoFormulario etiqueta="Departamento / Área" requerido={editaLaboral}>
                {editaLaboral ? (
                  <select
                    value={f.departamento}
                    onChange={(e) => setF((prev) => ({ ...prev, departamento: e.target.value, cargo: '' }))}
                    disabled={cargandoFicha}
                    className="campo"
                  >
                    <option value="">-- Selecciona el departamento --</option>
                    {departamentos.map((d) => (
                      <option key={d.id} value={d.nombre}>
                        {d.nombre}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input type="text" value={f.departamento} disabled className="campo" />
                )}
              </CampoFormulario>
              <CampoFormulario etiqueta="Cargo / Función" requerido={editaLaboral}>
                {editaLaboral ? (
                  <select
                    value={f.cargo}
                    onChange={poner('cargo')}
                    disabled={!f.departamento || cargandoFicha}
                    className="campo"
                  >
                    <option value="">
                      {f.departamento ? '-- Selecciona el cargo --' : 'Primero elige el departamento'}
                    </option>
                    {cargos.map((c) => (
                      <option key={c.id} value={c.nombre}>
                        {c.nombre}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input type="text" value={f.cargo} disabled className="campo" />
                )}
              </CampoFormulario>
            </>
          )}
          <CampoFormulario etiqueta="C.I.">
            <input
              type="text"
              value={f.ci}
              onChange={poner('ci')}
              disabled={!editaLaboral || cargandoFicha}
              placeholder="Ej: 1234567 LP"
              className="campo"
            />
          </CampoFormulario>
          {!esFamilia && (
            <CampoFormulario etiqueta="Zona asignada">
              <input
                type="text"
                value={f.zona}
                onChange={poner('zona')}
                disabled={!editaLaboral || cargandoFicha}
                placeholder="Ej: La Paz - Zona Sur"
                className="campo"
              />
            </CampoFormulario>
          )}
        </div>
        {!editaLaboral && (
          <p className="text-[11px] text-body-color dark:text-body-color-dark">
            Los datos laborales se cambian en Gestión → Personal de la Empresa.
          </p>
        )}
      </Seccion>

      <Seccion titulo="Datos personales">
        <div className="grid gap-4 sm:grid-cols-2">
          <CampoFormulario etiqueta="Fecha de nacimiento">
            <input
              type="date"
              value={f.fechaNacimiento}
              onChange={poner('fechaNacimiento')}
              disabled={fechaDisabled}
              className="campo"
            />
          </CampoFormulario>
          <span className="hidden sm:block" />
          <CampoFormulario etiqueta="Celular personal">
            <input
              type="tel"
              value={f.celularPersonal}
              onChange={poner('celularPersonal')}
              maxLength={30}
              disabled={fechaDisabled}
              className="campo"
            />
          </CampoFormulario>
          <CampoFormulario etiqueta="Celular corporativo">
            <input
              type="tel"
              value={f.celularCorporativo}
              onChange={poner('celularCorporativo')}
              maxLength={30}
              disabled={fechaDisabled}
              className="campo"
            />
          </CampoFormulario>
          <CampoFormulario etiqueta="Contacto de emergencia">
            <input
              type="text"
              value={f.emergenciaNombre}
              onChange={poner('emergenciaNombre')}
              maxLength={120}
              disabled={fechaDisabled}
              className="campo"
            />
          </CampoFormulario>
          <CampoFormulario etiqueta="Teléfono de emergencia">
            <input
              type="tel"
              value={f.emergenciaTelefono}
              onChange={poner('emergenciaTelefono')}
              maxLength={30}
              disabled={fechaDisabled}
              className="campo"
            />
          </CampoFormulario>
        </div>
      </Seccion>

      <Seccion titulo="Documentos">
        <input ref={entrada} type="file" accept=".pdf,application/pdf" className="hidden" onChange={subir} />
        <div className="space-y-2">
          {DOCUMENTOS.map(({ tipo, titulo, campo }) => {
            const estado = f[campo] ? estadoVencimiento(f[campo], tipo === 'licencia') : null;
            return (
              <div
                key={tipo}
                className="grid gap-3 rounded-xl border border-stroke p-3 dark:border-stroke-dark sm:grid-cols-[1fr_auto]"
              >
                <div className="flex items-start gap-2.5">
                  <VscFilePdf className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-black dark:text-white">{titulo}</p>
                      {persona && puedeVerPdf && (
                        <EstadoPill tono={tiene(tipo) ? 'ok' : 'neutro'}>
                          {tiene(tipo) ? 'PDF cargado' : 'Sin PDF'}
                        </EstadoPill>
                      )}
                      {estado && <EstadoPill tono={estado.tono}>{estado.texto}</EstadoPill>}
                    </div>
                    <CampoFormulario etiqueta="Vencimiento">
                      <input
                        type="date"
                        value={f[campo]}
                        onChange={poner(campo)}
                        disabled={fechaDisabled}
                        className="campo sm:max-w-[200px]"
                      />
                    </CampoFormulario>
                  </div>
                </div>
                {puedeVerPdf && (
                  <div className="flex items-center gap-1.5 sm:self-center">
                    {persona && tiene(tipo) && (
                      <BotonIcono
                        icono={VscEye}
                        etiqueta={`Ver ${titulo}`}
                        tono="info"
                        onClick={() => ver(tipo)}
                        cargando={ocupado === `ver-${tipo}`}
                      />
                    )}
                    {persona && puedeSubirPdf && (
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
                    {persona && puedeSubirPdf && tiene(tipo) && (
                      <BotonIcono
                        icono={VscTrash}
                        etiqueta={`Quitar ${titulo}`}
                        tono="peligro"
                        onClick={() => quitar(tipo)}
                        cargando={ocupado === `quitar-${tipo}`}
                      />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {nuevo && puedeVerPdf && (
          <p className="text-[11px] text-body-color dark:text-body-color-dark">
            Los PDF se suben después de guardar a la persona.
          </p>
        )}
      </Seccion>
    </ModalBase>
  );
};
