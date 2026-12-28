import React, { useCallback, useState } from 'react';
import { VscClose, VscCheck, VscSend } from 'react-icons/vsc';
import { comentarioService } from '../../../services/inicio/comentario.service';
import { useEscapeKey } from '../../../hooks/useEscapeKey';
import { BotonIcono, Boton } from '../../ui/Boton';
import { comoErrorApp } from '../../../utils/errores';

const MAX_MENSAJE = 1000;

interface Props {
  abierto: boolean;
  onClose: () => void;
}

const inputClass =
  'w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white placeholder-white/40 outline-none transition-colors focus:border-white/30 focus:bg-white/10';

export const ComentarioModal: React.FC<Props> = ({ abierto, onClose }) => {
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [sitio, setSitio] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [error, setError] = useState('');

  const cerrar = useCallback(() => {
    if (enviado) {
      setNombre('');
      setEmail('');
      setMensaje('');
      setEnviado(false);
    }
    setError('');
    onClose();
  }, [enviado, onClose]);

  useEscapeKey(abierto, cerrar);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (mensaje.trim().length < 5) {
      setError('Escribe un comentario de al menos 5 caracteres.');
      return;
    }
    setEnviando(true);
    try {
      await comentarioService.enviar({
        nombre: nombre.trim() || undefined,
        email: email.trim() || undefined,
        mensaje: mensaje.trim(),
        sitio,
      });
      setEnviado(true);
    } catch (causa) {
      const err = comoErrorApp(causa);
      setError(err?.message || 'No se pudo enviar el comentario. Intenta de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  if (!abierto) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && cerrar()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-comentarios"
    >
      <div className="w-full max-w-md animate-scaleIn rounded-2xl border border-white/10 bg-[#0b1511] text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h2 id="titulo-comentarios" className="text-lg font-bold">
            Enviar comentarios
          </h2>
          <BotonIcono etiqueta="Cerrar" tono="claro" type="button" onClick={cerrar}>
            <VscClose className="h-5 w-5" />
          </BotonIcono>
        </div>

        {enviado ? (
          <div className="flex flex-col items-center gap-4 px-6 py-10 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white ring-1 ring-white/20">
              <VscCheck className="h-7 w-7" />
            </div>
            <p className="text-lg font-bold">¡Gracias por tu comentario!</p>
            <p className="text-sm text-white/60">Lo recibimos y lo vamos a revisar.</p>
            <Boton
              variante="primary"
              tamano="lg"
              className="mt-2 border border-white/20"
              type="button"
              onClick={cerrar}
            >
              Cerrar
            </Boton>
          </div>
        ) : (
          <form onSubmit={enviar} className="space-y-4 px-6 py-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="c-nombre" className="mb-1.5 block text-xs font-semibold text-white/70">
                  Nombre (opcional)
                </label>
                <input
                  id="c-nombre"
                  type="text"
                  maxLength={100}
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className={inputClass}
                  placeholder="Tu nombre"
                />
              </div>
              <div>
                <label htmlFor="c-email" className="mb-1.5 block text-xs font-semibold text-white/70">
                  Correo (opcional)
                </label>
                <input
                  id="c-email"
                  type="email"
                  maxLength={150}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                  placeholder="tu@correo.com"
                />
              </div>
            </div>

            <div>
              <label htmlFor="c-mensaje" className="mb-1.5 block text-xs font-semibold text-white/70">
                Comentario
              </label>
              <textarea
                id="c-mensaje"
                required
                autoFocus
                rows={5}
                maxLength={MAX_MENSAJE}
                value={mensaje}
                onChange={(e) => setMensaje(e.target.value)}
                className={`${inputClass} resize-none`}
                placeholder="Cuéntanos qué te parece o qué podemos mejorar..."
              />
              <p className="mt-1 text-right text-[11px] text-white/40">
                {mensaje.length}/{MAX_MENSAJE}
              </p>
            </div>

            <input
              type="text"
              name="sitio"
              value={sitio}
              onChange={(e) => setSitio(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="absolute -left-[9999px] h-0 w-0 opacity-0"
            />

            {error && (
              <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <Boton variante="vidrio" className="text-sm" type="button" onClick={cerrar}>
                Cancelar
              </Boton>
              <Boton
                variante="primary"
                cargando={enviando}
                textoCargando="Enviando..."
                icono={VscSend}
                className="border border-white/20 text-sm"
                type="submit"
              >
                Enviar
              </Boton>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
