import React, { useEffect, useState } from 'react';
import { ModalBase } from '../../ui/ModalBase';
import { CampoFormulario } from '../../ui/CampoFormulario';
import { CampoCatalogo, DefinicionCatalogo, FilaCatalogo } from '../../../services/administracion/catalogos.service';
import { Boton } from '../../ui/Boton';

interface Props {
  def: DefinicionCatalogo;
  /** fila que se edita; null = nueva */
  fila: FilaCatalogo | null;
  /** si el catálogo cuelga de otro: valor fijo del campo que apunta al padre */
  padreId?: number | null;
  onCerrar: () => void;
  onGuardar: (cuerpo: Record<string, any>) => Promise<void>;
}

const paso = (c: CampoCatalogo) => (c.decimales ? String(1 / 10 ** c.decimales) : '1');
const texto = (v: any) => (v === null || v === undefined ? '' : String(v));

/** Formulario que se arma solo a partir de los campos del catálogo */
export const FormularioCatalogo: React.FC<Props> = ({ def, fila, padreId, onCerrar, onGuardar }) => {
  const campos = def.campos.filter((c) => !c.soloLectura && !(def.padre && padreId && c.campo === def.padre.fk) && !(c.tipo === 'estado' && !fila));
  const [v, setV] = useState<Record<string, string>>({});
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    const ini: Record<string, string> = {};
    for (const c of campos) ini[c.campo] = fila ? texto(fila[c.campo]) : '';
    setV(ini);
    setErrores({});
  }, [fila?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    for (const c of campos) if (c.requerido && !(v[c.campo] ?? '').trim()) err[c.campo] = 'Es obligatorio';
    setErrores(err);
    if (Object.keys(err).length) return;
    const cuerpo: Record<string, any> = {};
    for (const c of campos) cuerpo[c.campo] = (v[c.campo] ?? '').trim() === '' ? null : v[c.campo];
    if (def.padre && padreId) cuerpo[def.padre.fk] = padreId;
    setGuardando(true);
    try {
      await onGuardar(cuerpo);
    } finally {
      setGuardando(false);
    }
  };

  const ancho = (c: CampoCatalogo) => (c.tipo === 'texto' && (c.max ?? 0) >= 200) || c.campo === 'nombre';

  return (
    <ModalBase
      isOpen
      titulo={fila ? `Editar ${def.singular}` : `${def.femenino ? 'Nueva' : 'Nuevo'} ${def.singular}`}
      onClose={onCerrar}
      ancho={campos.length > 4 ? 'lg' : 'md'}
      pie={
        <>
          <Boton type="button" variante="secondary" onClick={onCerrar}>
            Cancelar
          </Boton>
          <Boton type="submit" form="form-catalogo" cargando={guardando}>
            {guardando ? 'Guardando…' : 'Guardar'}
          </Boton>
        </>
      }
    >
      <form id="form-catalogo" onSubmit={enviar} className="grid gap-3 sm:grid-cols-2" noValidate>
        {campos.map((c, i) => (
          <CampoFormulario key={c.campo} etiqueta={c.etiqueta} requerido={c.requerido} error={errores[c.campo]} ayuda={c.ayuda} className={ancho(c) || campos.length <= 2 ? 'sm:col-span-2' : ''}>
            {c.tipo === 'ref' ? (
              <select className="campo" value={v[c.campo] ?? ''} onChange={(e) => setV((x) => ({ ...x, [c.campo]: e.target.value }))}>
                <option value="">{c.requerido ? 'Elige…' : '—'}</option>
                {c.opciones?.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.nombre}
                  </option>
                ))}
              </select>
            ) : c.tipo === 'opcion' ? (
              <select className="campo" value={v[c.campo] ?? ''} onChange={(e) => setV((x) => ({ ...x, [c.campo]: e.target.value }))}>
                <option value="">{c.requerido ? 'Elige…' : '—'}</option>
                {c.valores?.map((o) => (
                  <option key={o.valor} value={o.valor}>
                    {o.etiqueta}
                  </option>
                ))}
              </select>
            ) : c.tipo === 'estado' ? (
              <select className="campo" value={v[c.campo] ?? 'ACTIVO'} onChange={(e) => setV((x) => ({ ...x, [c.campo]: e.target.value }))}>
                <option value="ACTIVO">Activo</option>
                <option value="INACTIVO">Inactivo</option>
              </select>
            ) : (
              <input
                className="campo"
                type={c.tipo === 'numero' ? 'number' : c.tipo === 'email' ? 'email' : 'text'}
                step={c.tipo === 'numero' ? paso(c) : undefined}
                min={c.min}
                max={c.maxValor}
                maxLength={c.max}
                value={v[c.campo] ?? ''}
                autoFocus={i === 0}
                onChange={(e) => setV((x) => ({ ...x, [c.campo]: e.target.value }))}
              />
            )}
          </CampoFormulario>
        ))}
      </form>
    </ModalBase>
  );
};
