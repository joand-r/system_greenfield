export const sesionRevocada = (
  emitidoEn: number | undefined,
  validaDesde: Date | string | null | undefined,
): boolean => {
  if (!validaDesde) return false;
  const desde = Math.floor(new Date(validaDesde).getTime() / 1000);
  return Number.isFinite(desde) && (emitidoEn ?? 0) < desde;
};
