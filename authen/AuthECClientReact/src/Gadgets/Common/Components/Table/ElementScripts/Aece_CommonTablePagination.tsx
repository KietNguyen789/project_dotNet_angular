import { AecButton } from "../../Button";
import { useState } from "react";

export type CommonTablePaginationProps = {
  intCurrentPage: number;
  intTotalPages: number;
  intMaxVisiblePages?: number;
  onChangePage: (intPage: number) => void;
};



export type CommonTablePageItem = number | "ellipsis";

function SalGetTablePageItems(
  intCurrentPage: number,
  intTotalPages: number,
  intMaxVisiblePages: number,
): CommonTablePageItem[] {
  if (intTotalPages <= 0) return [];

  const arrPageItems: CommonTablePageItem[] = [];

  if (intMaxVisiblePages >= intTotalPages) {
    for (let intPage = intCurrentPage; intPage <= intTotalPages; intPage++) {
      arrPageItems.push(intPage);
    }
  } else {
    const intHalfVisiblePages = Math.floor(intMaxVisiblePages / 2);
    let intStartPage = Math.max(1, intCurrentPage - intHalfVisiblePages);
    let intEndPage = Math.min(
      intTotalPages,
      intCurrentPage + intHalfVisiblePages,
    );
    for (
      let intPage = intStartPage;
      intPage < intStartPage + intHalfVisiblePages;
      intPage++
    ) {
      arrPageItems.push(intPage);
    }
    arrPageItems.push("ellipsis");
    for (
      let intPage = intEndPage;
      intPage > intEndPage - intHalfVisiblePages;
      intPage--
    ) {
      arrPageItems.push(intPage);
    }
  }
  return arrPageItems;
}

export function Aece_CommonTablePagination({
  intCurrentPage,
  intTotalPages,
  intMaxVisiblePages = 2,
  onChangePage,
}: CommonTablePaginationProps) {
  const bolCanGoPrevious = intCurrentPage > 1;
  const bolCanGoNext = intCurrentPage < intTotalPages;
  const arrPageItems = SalGetTablePageItems(
    intCurrentPage,
    intTotalPages,
    intMaxVisiblePages,
  );

  return (
    <nav className="common-table__pagination" aria-label="Pagination">
      <AecButton
        strVariant="secondary"
        strSize="small"
        strClassName="common-table__page"
        aria-label="Previous page"
        disabled={!bolCanGoPrevious}
        onClick={() => onChangePage(intCurrentPage - 1)}
      >
        &#8592;
      </AecButton>
      {arrPageItems.map((objPageItem, intIndex) =>
        objPageItem === "ellipsis" ? (
          <span
            key={`ellipsis-${intIndex}`}
            className="common-table__ellipsis"
            aria-hidden="true"
          >
            &#8230;
          </span>
        ) : (
          <AecButton
            key={objPageItem}
            strVariant={objPageItem === intCurrentPage ? "primary" : "secondary"}
            strSize="small"
            strClassName="common-table__page"
            aria-current={objPageItem === intCurrentPage ? "page" : undefined}
            aria-label={`Page ${objPageItem}`}
            onClick={() => onChangePage(objPageItem)}
          >
            {objPageItem}
          </AecButton>
        ),
      )}
      <AecButton
        strVariant="secondary"
        strSize="small"
        strClassName="common-table__page"
        aria-label="Next page"
        disabled={!bolCanGoNext}
        onClick={() => onChangePage(intCurrentPage + 1)}
      >
        &#8594;
      </AecButton>
      <span className="common-table__page-info">
        {intCurrentPage} / {intTotalPages}
      </span>
    </nav>
  );
}
