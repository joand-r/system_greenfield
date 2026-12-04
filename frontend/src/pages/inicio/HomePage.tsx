import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { VideoBackground, ComentarioModal } from '../../components/inicio/home';
import { MarcaGreenfield } from '../../components/marca';
import { Loading } from '../../components/ui/Loading';

// Videos de fondo: se reproducen en orden con fundido. Para agregar otro, copiarlo a public/videos y sumarlo aquí.
const VIDEOS = ['/videos/campo.mp4', '/videos/campo2.mp4', '/videos/campo3.mp4'];

/** Portada pública: video de fondo, título y accesos a iniciar sesión / enviar comentarios */
export const HomePage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [comentariosAbierto, setComentariosAbierto] = useState(false);
  const [videoListo, setVideoListo] = useState(false);

  useEffect(() => {
    document.title = 'Gestión Administrativa';
  }, []);

  // Si el video tarda demasiado, mostramos la portada igual
  useEffect(() => {
    const t = setTimeout(() => setVideoListo(true), 5000);
    return () => clearTimeout(t);
  }, []);

  const destino = isAuthenticated ? '/admin/panel' : '/signin';

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#020a07] font-fruitela text-white">
      {!videoListo && <Loading mensaje="Preparando la portada" />}
      <VideoBackground sources={VIDEOS} poster="/videos/campo-poster.jpg" onListo={() => setVideoListo(true)} />

      {/* Sombras para que el texto se lea bien */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/25 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/60 to-transparent" />

      {/* Barra superior flotante */}
      <header className="absolute inset-x-0 top-0 z-10 px-4 pt-4 sm:px-8 sm:pt-6">
        <nav className="mx-auto flex max-w-6xl items-center justify-between rounded-2xl border border-white/10 bg-black/70 px-4 py-2.5 shadow-two sm:px-6">
          <Link to="/" className="flex items-center" aria-label="Inicio">
            <img src="/images/logo/greenfield-blanco.png" alt="Logo" className="h-10 w-10 object-contain" />
          </Link>
          <Link to={destino} className="rounded-xl px-4 py-2 text-sm font-semibold text-white/90 transition-colors hover:bg-white/10">
            {isAuthenticated ? 'Ir al sistema' : 'Iniciar sesión'}
          </Link>
        </nav>
      </header>

      <main className="relative z-10 flex min-h-screen items-center px-6 pb-16 pt-28 sm:px-12 lg:px-20">
        <div className="max-w-2xl">
          <h1 className="sr-only">Guiados por el conocimiento. Gestión Administrativa</h1>
          <MarcaGreenfield />
         
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link
              to={destino}
              className="rounded-xl border border-white/20 bg-primary px-6 py-3 text-sm font-bold text-white shadow-btn transition hover:brightness-125 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              {isAuthenticated ? 'Ir al sistema' : 'Iniciar Sesión'}
            </Link>
            <button
              type="button"
              onClick={() => setComentariosAbierto(true)}
              className="rounded-xl border border-white/10 bg-black/70 px-6 py-3 text-sm font-bold text-white transition hover:bg-black/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              Enviar Comentarios
            </button>
          </div>
        </div>
      </main>

      <footer className="absolute inset-x-0 bottom-4 z-10 px-6 text-xs text-white/40 sm:px-12 lg:px-20">© {new Date().getFullYear()}</footer>

      <ComentarioModal abierto={comentariosAbierto} onClose={() => setComentariosAbierto(false)} />
    </div>
  );
};

export default HomePage;
