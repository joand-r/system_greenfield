import React from "react";
import { UsePaginationReturn } from "@/hooks/usePagination";
import { VscChevronLeft, VscChevronRight } from "react-icons/vsc";
import { Boton } from './Boton';

interface PaginationControlProps {
  pagination: UsePaginationReturn;
  totalItems: number;
  itemName?: string;
}

export const PaginationControl: React.FC<PaginationControlProps> = ({
  pagination,
  totalItems,
  itemName = "registros",
}) => {
  if (totalItems === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-black/5 dark:border-white/5 bg-gray-50/50 dark:bg-white/5 text-xs text-body-color dark:text-gray-400 font-fruitela">
      <div>
        Mostrando{" "}
        <span className="font-bold text-black dark:text-white">
          {pagination.startIndex + 1}
        </span>{" "}
        a{" "}
        <span className="font-bold text-black dark:text-white">
          {pagination.endIndex}
        </span>{" "}
        de{" "}
        <span className="font-bold text-black dark:text-white">
          {totalItems}
        </span>{" "}
        {itemName}
      </div>

      <div className="flex items-center gap-1.5">
        <Boton
          onClick={pagination.prevPage}
          disabled={!pagination.hasPrevPage}
          variante="secondary"
        >
          <VscChevronLeft className="h-4 w-4" />
          <span>Anterior</span>
        </Boton>

        <span className="px-2 font-bold text-black dark:text-white">
          {pagination.currentPage} / {pagination.totalPages}
        </span>

        <Boton
          onClick={pagination.nextPage}
          disabled={!pagination.hasNextPage}
          variante="secondary"
        >
          <span>Siguiente</span>
          <VscChevronRight className="h-4 w-4" />
        </Boton>
      </div>
    </div>
  );
};
