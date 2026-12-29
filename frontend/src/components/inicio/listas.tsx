import React from 'react';
import { Link } from 'react-router-dom';

export const FilaInicio: React.FC<{ a: React.ReactNode; b?: React.ReactNode; c?: React.ReactNode }> = ({ a, b, c }) => (
  <li className="flex items-center justify-between gap-3 py-2.5 text-xs">
    <div className="min-w-0">
      <p className="truncate font-bold text-black dark:text-white">{a}</p>
      {b && <p className="truncate text-[11px] text-body-color dark:text-body-color-dark">{b}</p>}
    </div>
    {c}
  </li>
);

export const VerTodo: React.FC<{ a: string; texto?: string }> = ({ a, texto = 'Ver todo' }) => (
  <Link to={a} className="text-[11px] font-bold text-primary hover:underline dark:text-emerald-400">
    {texto}
  </Link>
);
