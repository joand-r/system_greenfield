import React from 'react';
import { EstadoPill, type TonoFila } from './TablaDatos';

export type TonoInsignia = 'ok' | 'aviso' | 'error' | 'info' | 'neutro';

const A_TONO: Record<TonoInsignia, TonoFila> = {
  ok: 'ok',
  aviso: 'aviso',
  error: 'peligro',
  info: 'info',
  neutro: 'neutro',
};

export const Insignia: React.FC<{ tono?: TonoInsignia; children: React.ReactNode }> = ({
  tono = 'neutro',
  children,
}) => <EstadoPill tono={A_TONO[tono]}>{children}</EstadoPill>;
