import React from 'react';
import { Skeleton } from './Skeleton';

/** Contenedor accesible: anuncia "cargando" a lectores de pantalla */
const Carga: React.FC<{ className?: string; children: React.ReactNode }> = ({ className = '', children }) => (
  <div role="status" aria-busy="true" aria-label="Cargando" className={className}>
    {children}
  </div>
);

const ANCHOS = ['w-3/4', 'w-1/2', 'w-2/3', 'w-5/6', 'w-1/3', 'w-3/5'];

/** Varias líneas de texto */
export const SkeletonTexto: React.FC<{ lineas?: number; className?: string }> = ({ lineas = 3, className = '' }) => (
  <Carga className={`space-y-2 ${className}`}>
    {Array.from({ length: lineas }, (_, i) => (
      <Skeleton key={i} className={`h-3 ${i === lineas - 1 ? 'w-2/3' : 'w-full'}`} />
    ))}
  </Carga>
);

/** Tabla de datos: encabezado + filas (para todos los listados) */
export const SkeletonTabla: React.FC<{ filas?: number; columnas?: number; className?: string; /** true si ya va dentro de un contenedor con borde */ sinMarco?: boolean }> = ({ filas = 8, columnas = 5, className = '', sinMarco = false }) => (
  <Carga className={`overflow-hidden ${sinMarco ? '' : 'rounded-xl border border-stroke bg-white dark:border-stroke-dark dark:bg-dark'} ${className}`}>
    <div className="flex gap-4 border-b border-stroke bg-gray-light/60 px-4 py-3 dark:border-stroke-dark dark:bg-white/[0.03]">
      {Array.from({ length: columnas }, (_, c) => (
        <Skeleton key={c} className="h-3 flex-1" />
      ))}
    </div>
    {Array.from({ length: filas }, (_, f) => (
      <div key={f} className="flex items-center gap-4 border-b border-stroke px-4 py-3.5 last:border-b-0 dark:border-stroke-dark">
        {Array.from({ length: columnas }, (_, c) => (
          <div key={c} className="flex-1">
            <Skeleton className={`h-3.5 ${c === 0 ? 'w-3/4' : ANCHOS[(f + c) % ANCHOS.length]}`} />
          </div>
        ))}
      </div>
    ))}
  </Carga>
);

/** Tarjetas de resumen / estadísticas */
export const SkeletonStats: React.FC<{ cantidad?: number; className?: string }> = ({ cantidad = 4, className = '' }) => (
  <Carga className={`grid grid-cols-2 gap-4 lg:grid-cols-4 ${className}`}>
    {Array.from({ length: cantidad }, (_, i) => (
      <div key={i} className="rounded-xl border border-stroke bg-white p-4 dark:border-stroke-dark dark:bg-dark">
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="mt-3 h-7 w-1/3" />
      </div>
    ))}
  </Carga>
);

/** Cuadrícula de tarjetas con foto (activos, vehículos, lugares) */
export const SkeletonTarjetas: React.FC<{ cantidad?: number; conImagen?: boolean; className?: string }> = ({ cantidad = 6, conImagen = true, className = '' }) => (
  <Carga className={`grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 ${className}`}>
    {Array.from({ length: cantidad }, (_, i) => (
      <div key={i} className="rounded-2xl border border-stroke bg-white p-3 dark:border-stroke-dark dark:bg-dark">
        {conImagen && <Skeleton className="aspect-[4/3] w-full rounded-xl" />}
        <Skeleton className="mt-3 h-4 w-2/3" />
        <Skeleton className="mt-2 h-3 w-1/2" />
      </div>
    ))}
  </Carga>
);

/** Formulario: etiquetas y campos */
export const SkeletonFormulario: React.FC<{ campos?: number; columnas?: 1 | 2; className?: string }> = ({ campos = 6, columnas = 2, className = '' }) => (
  <Carga className={`grid gap-5 ${columnas === 2 ? 'sm:grid-cols-2' : ''} ${className}`}>
    {Array.from({ length: campos }, (_, i) => (
      <div key={i}>
        <Skeleton className="h-3 w-24" />
        <Skeleton className="mt-2 h-11 w-full rounded-xl" />
      </div>
    ))}
  </Carga>
);

/** Línea de tiempo (historiales) */
export const SkeletonTimeline: React.FC<{ items?: number; className?: string; tono?: 'auto' | 'oscuro' }> = ({ items = 4, className = '', tono = 'auto' }) => (
  <Carga className={`space-y-6 ${className}`}>
    {Array.from({ length: items }, (_, i) => (
      <div key={i} className="flex gap-4">
        <Skeleton tono={tono} circulo className="h-7 w-7 shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between gap-4">
            <Skeleton tono={tono} className="h-4 w-1/3" />
            <Skeleton tono={tono} className="h-3 w-24" />
          </div>
          <Skeleton tono={tono} className="h-3 w-3/4" />
          <Skeleton tono={tono} className="h-16 w-full rounded-xl" />
        </div>
      </div>
    ))}
  </Carga>
);

/** Lista simple (filas con avatar): personal, comentarios, usuarios */
export const SkeletonLista: React.FC<{ filas?: number; className?: string }> = ({ filas = 5, className = '' }) => (
  <Carga className={`space-y-3 ${className}`}>
    {Array.from({ length: filas }, (_, i) => (
      <div key={i} className="flex items-center gap-3 rounded-xl border border-stroke bg-white p-3 dark:border-stroke-dark dark:bg-dark">
        <Skeleton circulo className="h-10 w-10 shrink-0" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3.5 w-1/3" />
          <Skeleton className="h-3 w-1/2" />
        </div>
        <Skeleton className="h-6 w-16 rounded-full" />
      </div>
    ))}
  </Carga>
);

/** Listado típico: barra de búsqueda + tabla (lo más usado en el sistema) */
export const SkeletonListado: React.FC<{ filas?: number; columnas?: number; conStats?: boolean }> = ({ filas = 8, columnas = 5, conStats = false }) => (
  <div className="space-y-5">
    {conStats && <SkeletonStats />}
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Skeleton className="h-11 w-full max-w-sm rounded-full" />
      <Skeleton className="h-11 w-36 rounded-xl" />
    </div>
    <SkeletonTabla filas={filas} columnas={columnas} />
  </div>
);

/** Página completa (título + contenido): para rutas que cargan de golpe */
export const SkeletonPagina: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <div className="mx-auto w-full max-w-7xl space-y-6">
    <div className="space-y-2">
      <Skeleton className="h-7 w-64" />
      <Skeleton className="h-3 w-80 max-w-full" />
    </div>
    {children ?? <SkeletonListado />}
  </div>
);

/** Estructura completa de la app (menú lateral + barra superior + página): mientras se verifica la sesión */
export const SkeletonAplicacion: React.FC = () => (
  <div role="status" aria-busy="true" aria-label="Cargando" className="flex min-h-screen bg-gray-light dark:bg-black">
    <aside className="m-4 hidden w-52 shrink-0 flex-col gap-4 rounded-3xl bg-white p-4 dark:bg-dark md:flex">
      <Skeleton className="mx-auto h-16 w-16 rounded-xl" />
      <Skeleton className="h-9 w-full rounded-xl" />
      <div className="flex-1" />
      <Skeleton className="h-12 w-full rounded-xl" />
      <Skeleton className="h-9 w-full rounded-xl" />
      <Skeleton className="h-10 w-full rounded-xl" />
    </aside>
    <div className="flex-1">
      <div className="border-b border-stroke bg-white px-8 py-5 dark:border-stroke-dark dark:bg-dark">
        <Skeleton className="h-5 w-48" />
      </div>
      <div className="p-6 sm:p-8">
        <SkeletonPagina />
      </div>
    </div>
  </div>
);

/** Contenido de un modal con varios campos */
export const SkeletonModal: React.FC<{ campos?: number }> = ({ campos = 4 }) => <SkeletonFormulario campos={campos} columnas={1} />;
