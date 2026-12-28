import { useCallback, useState } from 'react';

export const useCarga = (inicial = true) => {
  const [cargando, setCargando] = useState(inicial);

  const conCarga = useCallback(async <T>(tarea: () => Promise<T>): Promise<T> => {
    setCargando(true);
    try {
      return await tarea();
    } finally {
      setCargando(false);
    }
  }, []);

  return { cargando, setCargando, conCarga };
};
