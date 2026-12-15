import React from 'react';
import { VscCheck, VscCircleSlash, VscHistory, VscWarning } from 'react-icons/vsc';
import type { EstadoTarea } from '../../services/propiedades/store';
import { BarraProgreso } from './GraficosProp';
import { cant } from './format';

/**
 * "Cuándo toca" y "Estado" de una tarea del plan de mantenimiento.
 * Lo importante es que se note cuánto falta: una barra que se va vaciando a medida que se gasta el intervalo
 * (verde → ámbar → roja llena si ya se pasó) y la cantidad que falta escrita en grande.
 */

type Tono = 'error' | 'aviso' | 'ok';

export interface MedidaTarea {
  clave: 'uso' | 'tiempo';
  /** Lo que falta (negativo = ya se pasó) */
  falta: number;
  /** Cada cuánto toca (el intervalo completo) */
  cada: number;
  /** "h", "km" o "d" */
  unidad: string;
  /** Cuánto del intervalo ya se gastó, de 0 a 1 */
  usado: number;
  tono: Tono;
}

const COLOR: Record<Tono, string> = { error: '#dc2626', aviso: '#d9a21b', ok: '#2f9e6e' };
const TEXTO_COLOR: Record<Tono, string> = {
  error: 'text-red-600 dark:text-red-400',
  aviso: 'text-amber-600 dark:text-amber-400',
  ok: 'text-emerald-700 dark:text-emerald-400',
};

/** Las medidas de una tarea: por uso (horas o km) y/o por tiempo (días). Las que no aplican no salen. */
export const medidasDeTarea = (t: EstadoTarea, tipoMedidor: 'horas' | 'km'): MedidaTarea[] => {
  const un = tipoMedidor === 'km' ? 'km' : 'h';
  const medidas: MedidaTarea[] = [];
  if (t.faltaMedidor != null && t.tarea.cadaValor) {
    const f = t.faltaMedidor;
    medidas.push({ clave: 'uso', falta: f, cada: t.tarea.cadaValor, unidad: un, usado: 1 - f / t.tarea.cadaValor, tono: f <= 0 ? 'error' : f <= t.tarea.cadaValor * 0.1 ? 'aviso' : 'ok' });
  }
  if (t.faltaDias != null && t.tarea.cadaDias) {
    const f = t.faltaDias;
    medidas.push({ clave: 'tiempo', falta: f, cada: t.tarea.cadaDias, unidad: 'd', usado: 1 - f / t.tarea.cadaDias, tono: f <= 0 ? 'error' : f <= 7 ? 'aviso' : 'ok' });
  }
  return medidas;
};

/** La medida que está más cerca de vencer (la que manda en el estado) */
export const medidaUrgente = (medidas: MedidaTarea[]): MedidaTarea | null => medidas.slice().sort((a, b) => b.usado - a.usado)[0] ?? null;

/** Qué tan urgente es una tarea (para ordenar): mayor = más urgente. Sin historial va después de las próximas. */
export const urgenciaTarea = (t: EstadoTarea, tipoMedidor: 'horas' | 'km'): number => medidaUrgente(medidasDeTarea(t, tipoMedidor))?.usado ?? -1;

const dias = (n: number) => `${n} ${n === 1 ? 'día' : 'días'}`;

/** La frase larga: "Faltan 120 h", "Se pasó 30 km", "Toca hoy" */
const frase = (m: MedidaTarea): string => {
  if (m.clave === 'uso') return m.falta > 0 ? `Faltan ${cant(m.falta)} ${m.unidad}` : `Se pasó ${cant(-m.falta)} ${m.unidad}`;
  if (m.falta > 0) return m.falta === 1 ? 'Falta 1 día' : `Faltan ${dias(m.falta)}`;
  return m.falta === 0 ? 'Toca hoy' : `Se pasó ${dias(-m.falta)}`;
};

/** La frase corta para el estado: "faltan 8 h", "pasó por 30 km", "hoy" */
const corta = (m: MedidaTarea): string => {
  const cantidad = m.clave === 'uso' ? `${cant(Math.abs(m.falta))} ${m.unidad}` : dias(Math.abs(m.falta));
  if (m.clave === 'tiempo' && m.falta === 0) return 'toca hoy';
  return m.falta > 0 ? `faltan ${cantidad}` : `pasó por ${cantidad}`;
};

/** Barras con lo que falta, una por cada forma de medir la tarea */
export const CuandoToca: React.FC<{ tarea: EstadoTarea; tipoMedidor: 'horas' | 'km'; ocultarCada?: boolean }> = ({ tarea, tipoMedidor, ocultarCada }) => {
  if (tarea.estado === 'sin_historial') {
    return (
      <div className="text-xs">
        <p className="font-bold text-body-color dark:text-body-color-dark">Nunca registrada</p>
        <p className="text-[11px] text-body-color dark:text-body-color-dark">Se empieza a contar al registrarla</p>
      </div>
    );
  }
  const medidas = medidasDeTarea(tarea, tipoMedidor);
  return (
    <div className="min-w-[11rem] space-y-2">
      {medidas.map((m) => (
        <div key={m.clave} className="space-y-1">
          <div className="flex items-baseline justify-between gap-3">
            <span className={`font-titulo text-sm font-bold ${TEXTO_COLOR[m.tono]}`}>{frase(m)}</span>
            {!ocultarCada && (
              <span className="text-[10px] text-body-color dark:text-body-color-dark">
                cada {m.clave === 'uso' ? `${cant(m.cada)} ${m.unidad}` : dias(m.cada)}
              </span>
            )}
          </div>
          {/* La barra se vacía a medida que se acerca el momento; si ya se pasó, queda llena y roja */}
          <BarraProgreso ratio={m.tono === 'error' ? 1 : Math.max(m.falta / m.cada, 0.03)} color={COLOR[m.tono]} />
        </div>
      ))}
    </div>
  );
};

const ESTILO: Record<EstadoTarea['estado'], { texto: string; clase: string; icono: React.ElementType }> = {
  vencida: { texto: 'Vencida', clase: 'bg-red-500/10 text-red-700 ring-red-500/30 dark:text-red-300', icono: VscWarning },
  proxima: { texto: 'Próxima', clase: 'bg-amber-500/10 text-amber-700 ring-amber-500/30 dark:text-amber-300', icono: VscHistory },
  al_dia: { texto: 'Al día', clase: 'bg-emerald-500/10 text-emerald-700 ring-emerald-500/30 dark:text-emerald-300', icono: VscCheck },
  sin_historial: { texto: 'Sin historial', clase: 'bg-gray-light text-body-color ring-stroke dark:bg-white/10 dark:text-white dark:ring-stroke-dark', icono: VscCircleSlash },
};

/** El estado con su icono y, debajo, cuánto falta (o cuánto se pasó) de lo más urgente */
export const EstadoTareaCelda: React.FC<{ tarea: EstadoTarea; tipoMedidor: 'horas' | 'km'; enLinea?: boolean }> = ({ tarea, tipoMedidor, enLinea }) => {
  const e = ESTILO[tarea.estado];
  const Icono = e.icono;
  const urgente = tarea.estado === 'sin_historial' ? null : medidaUrgente(medidasDeTarea(tarea, tipoMedidor));
  return (
    <div className={`flex ${enLinea ? 'items-center gap-2' : 'flex-col items-start gap-1'}`}>
      <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ring-1 ring-inset ${e.clase}`}>
        <Icono className="h-3.5 w-3.5" /> {e.texto}
      </span>
      {urgente && <span className="text-[11px] font-semibold text-body-color dark:text-body-color-dark">{corta(urgente)}</span>}
    </div>
  );
};
