import { useEffect, useState } from 'react';

/** true si la persona pidió menos movimiento en su sistema (se usa para pausar videos y carruseles) */
export const usePrefersReducedMotion = (): boolean => {
  const [reducido, setReducido] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducido(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reducido;
};
