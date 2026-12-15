/**
 * Monto en letras para el recibo: 1250.5 → "MIL DOSCIENTOS CINCUENTA CON 50/100".
 * Llega hasta 999.999.999,99. El recibo ya imprime "Bolivianos/Dólares Americanos" a continuación.
 */

const UNIDADES = ['', 'UNO', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE', 'DIEZ', 'ONCE', 'DOCE', 'TRECE', 'CATORCE', 'QUINCE', 'DIECISÉIS', 'DIECISIETE', 'DIECIOCHO', 'DIECINUEVE'];
const DECENAS = ['', '', 'VEINTE', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'];
const CENTENAS = ['', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS', 'SEISCIENTOS', 'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS'];

/** 0–999. `apocope`: "UN"/"VEINTIÚN" cuando va antes de MIL o MILLÓN */
const centenas = (n: number, apocope: boolean): string => {
  if (n === 0) return '';
  if (n === 100) return 'CIEN';
  const c = Math.floor(n / 100);
  const r = n % 100;
  const partes: string[] = [];
  if (c) partes.push(CENTENAS[c]);
  if (r) {
    if (r < 20) partes.push(r === 1 && apocope ? 'UN' : UNIDADES[r]);
    else if (r < 30) partes.push(r === 20 ? 'VEINTE' : r === 21 && apocope ? 'VEINTIÚN' : r === 22 ? 'VEINTIDÓS' : r === 23 ? 'VEINTITRÉS' : r === 26 ? 'VEINTISÉIS' : `VEINTI${UNIDADES[r - 20]}`);
    else {
      const d = Math.floor(r / 10);
      const u = r % 10;
      partes.push(u === 0 ? DECENAS[d] : `${DECENAS[d]} Y ${u === 1 && apocope ? 'UN' : UNIDADES[u]}`);
    }
  }
  return partes.join(' ');
};

const entero = (n: number): string => {
  if (n === 0) return 'CERO';
  const millones = Math.floor(n / 1_000_000);
  const miles = Math.floor((n % 1_000_000) / 1000);
  const resto = n % 1000;
  const partes: string[] = [];
  if (millones) partes.push(millones === 1 ? 'UN MILLÓN' : `${centenas(millones, true)} MILLONES`);
  if (miles) partes.push(miles === 1 ? 'MIL' : `${centenas(miles, true)} MIL`);
  if (resto) partes.push(centenas(resto, false));
  return partes.join(' ');
};

export const montoEnLetras = (monto: number): string => {
  const total = Math.round(Math.abs(Number.isFinite(monto) ? monto : 0) * 100);
  const e = Math.floor(total / 100);
  const c = total % 100;
  return `${entero(e)} CON ${String(c).padStart(2, '0')}/100`;
};
