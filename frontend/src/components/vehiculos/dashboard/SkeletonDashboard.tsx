import React from 'react';
import { Skeleton } from '../../ui/Skeleton';

/** Esqueleto gris mientras llega el dashboard */
export const SkeletonDashboard: React.FC = () => (
  <div className="space-y-4" aria-busy="true">
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="tarjeta space-y-3 p-4">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-3 w-20" />
        </div>
      ))}
    </div>
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="tarjeta space-y-4 p-5">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-44 w-full" />
        </div>
      ))}
    </div>
  </div>
);
