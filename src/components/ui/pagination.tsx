"use client";

type PaginationProps = {
  page: number;
  pageCount: number;
  label: string;
  previousLabel: string;
  nextLabel: string;
  currentLabel: string;
  onPageChange: (page: number) => void;
};

export function Pagination({ page, pageCount, label, previousLabel, nextLabel, currentLabel, onPageChange }: PaginationProps) {
  if (!Number.isSafeInteger(page) || !Number.isSafeInteger(pageCount) || pageCount < 1 || page < 1 || page > pageCount) {
    throw new RangeError("Invalid pagination bounds");
  }
  if (pageCount === 1) return null;
  const classes = "min-h-11 rounded-sm border border-control-border bg-surface px-4 py-2 disabled:cursor-not-allowed disabled:text-muted";
  return (
    <nav aria-label={label} className="flex flex-wrap items-center justify-center gap-3">
      <button type="button" className={classes} disabled={page === 1} onClick={() => onPageChange(page - 1)}>{previousLabel}</button>
      <p aria-live="polite" aria-atomic="true" className="text-sm">{currentLabel}</p>
      <button type="button" className={classes} disabled={page === pageCount} onClick={() => onPageChange(page + 1)}>{nextLabel}</button>
    </nav>
  );
}
