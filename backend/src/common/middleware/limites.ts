import type { Request } from 'express';
import { crearLimitador } from './limitador.middleware';

const MINUTO = 60_000;

const identificador = (req: Request): string => {
  const valor = (req.body as { identificador?: unknown } | undefined)?.identificador;
  return typeof valor === 'string' ? valor.trim().toLowerCase().slice(0, 120) : '';
};

export const limiteGeneral = () =>
  crearLimitador({
    ventanaMs: MINUTO,
    maximo: 2400,
    mensaje: 'Demasiadas peticiones. Espera un momento e inténtalo de nuevo.',
  });

export const limiteLoginPorIp = () =>
  crearLimitador({
    ventanaMs: 15 * MINUTO,
    maximo: 300,
    metodos: ['POST'],
    mensaje: 'Demasiados intentos de ingreso. Espera unos minutos.',
  });

export const limiteLoginPorCuenta = () =>
  crearLimitador({
    ventanaMs: 15 * MINUTO,
    maximo: 10,
    metodos: ['POST'],
    clave: (req) => `${req.ip ?? ''}|${identificador(req)}`,
    mensaje: 'Demasiados intentos de ingreso. Espera unos minutos.',
  });

export const limiteComentarios = () =>
  crearLimitador({
    ventanaMs: 60 * MINUTO,
    maximo: 10,
    metodos: ['POST'],
    mensaje: 'Ya enviaste varios comentarios. Inténtalo más tarde.',
  });
