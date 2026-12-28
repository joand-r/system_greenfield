import type { NextFunction, Request, Response } from 'express';

export interface OpcionesLimitador {
  ventanaMs: number;
  maximo: number;
  mensaje: string;
  metodos?: string[];
  clave?: (req: Request) => string;
  ahora?: () => number;
}

interface Cubeta {
  cuenta: number;
  vence: number;
}

const LIMITE_CUBETAS = 50000;

export const crearLimitador = (op: OpcionesLimitador) => {
  const cubetas = new Map<string, Cubeta>();
  const ahora = op.ahora ?? Date.now;
  const clave = op.clave ?? ((req: Request) => req.ip ?? 'desconocida');

  const purgar = (t: number) => {
    for (const [k, c] of cubetas) if (c.vence <= t) cubetas.delete(k);
  };

  return (req: Request, res: Response, next: NextFunction): void => {
    if (op.metodos && !op.metodos.includes(req.method)) return next();
    const t = ahora();
    if (cubetas.size >= LIMITE_CUBETAS) purgar(t);
    const k = clave(req);
    let c = cubetas.get(k);
    if (!c || c.vence <= t) {
      c = { cuenta: 0, vence: t + op.ventanaMs };
      cubetas.set(k, c);
    }
    c.cuenta += 1;
    res.setHeader('RateLimit-Limit', String(op.maximo));
    res.setHeader('RateLimit-Remaining', String(Math.max(0, op.maximo - c.cuenta)));
    if (c.cuenta > op.maximo) {
      res.setHeader('Retry-After', String(Math.max(1, Math.ceil((c.vence - t) / 1000))));
      res.status(429).json({ statusCode: 429, message: op.mensaje, error: 'Too Many Requests' });
      return;
    }
    next();
  };
};
