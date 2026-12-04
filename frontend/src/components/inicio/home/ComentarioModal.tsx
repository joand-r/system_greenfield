import React, { useCallback, useState } from 'react';
import { VscClose, VscCheck, VscLoading, VscSend } from 'react-icons/vsc';
import { comentarioService } from '../../../services/inicio/comentario.service';
import { useEscapeKey } from '../../../hooks/useEscapeKey';

const MAX_MENSAJE = 1000;

interface Props {
  abierto: boolean;
  onClose: () => void;
}

const inputClass =
  'w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white placeholder-white/40 outline-none transition-colors focus:border-white/30 focus:bg-white/10';

/** Formulario público para enviar comentarios (tiene un campo trampa anti-spam) */
export const ComentarioModal: React.FC<Props> = ({ abierto, onClose }) => {
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [sitio, setSitio] = useState(''); // campo trampa: las personas no lo ven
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
      await comentarioService.enviar({ nombre: nombre.trim() || undefined, email: email.trim() || undefined, mensaje: mensaje.trim(), sitio });
      setEnviado(true);
    } catch (err: any) {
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
          <button type="button" onClick={cerrar} className="rounded-lg p-1.5 text-white/60 transition-colors hover:bg-white/10 hover:text-white" aria-label="Cerrar">
            <VscClose className="h-5 w-5" />
          </button>
        </div>

        {enviado ? (
          <div className="flex flex-col items-center gap-4 px-6 py-10 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white ring-1 ring-white/20">
              <VscCheck className="h-7 w-7" />
            </div>
            <p className="text-lg font-bold">¡Gracias por tu comentario!</p>
            <p className="text-sm text-white/60">Lo recibimos y lo vamos a revisar.</p>
            <button type="button" onClick={cerrar} className="mt-2 rounded-xl border border-white/20 bg-primary px-6 py-2.5 text-sm font-bold transition hover:brightness-125">
              Cerrar
            </button>
          </div>
        ) : (
          <form onSubmit={enviar} className="space-y-4 px-6 py-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="c-nombre" className="mb-1.5 block text-xs font-semibold text-white/70">
                  Nombre (opcional)
                </label>
                <input id="c-nombre" type="text" maxLength={100} value={nombre} onChange={(e) => setNombre(e.target.value)} className={inputClass} placeholder="Tu nombre" />
              </div>
              <div>
                <label htmlFor="c-email" className="mb-1.5 block text-xs font-semibold text-white/70">
                  Correo (opcional)
                </label>
                <input id="c-email" type="email" maxLength={150} value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} placeholder="tu@correo.com" />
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

            <input type="text" name="sitio" value={sitio} onChange={(e) => setSitio(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />

            {error && <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">{error}</p>}

            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={cerrar} className="rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-white/10">
                Cancelar
              </button>
              <button type="submit" disabled={enviando} className="flex items-center gap-2 rounded-xl border border-white/20 bg-primary px-5 py-2.5 text-sm font-bold transition hover:brightness-125 disabled:cursor-not-allowed disabled:opacity-60">
                {enviando ? <VscLoading className="h-4 w-4 animate-spin" /> : <VscSend className="h-4 w-4" />}
                {enviando ? 'Enviando...' : 'Enviar'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
