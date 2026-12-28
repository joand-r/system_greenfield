import { Segmento } from './Controles';

interface Props<T extends string> {
  opciones: { id: T; label: string }[];
  valor: T;
  onCambio: (id: T) => void;
}

export function Pestanas<T extends string>({ opciones, valor, onCambio }: Props<T>) {
  return (
    <div className="flex flex-wrap gap-1.5 rounded-xl bg-gray-light p-1 dark:bg-gray-dark" role="tablist">
      {opciones.map((o) => (
        <Segmento key={o.id} activo={valor === o.id} onClick={() => onCambio(o.id)}>
          {o.label}
        </Segmento>
      ))}
    </div>
  );
}
