const ENTIDADES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export const escaparHtml = (valor: unknown): string =>
  valor === null || valor === undefined ? '' : String(valor).replace(/[&<>"']/g, (c) => ENTIDADES[c]);
