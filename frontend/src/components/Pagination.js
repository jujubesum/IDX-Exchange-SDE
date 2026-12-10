export function getPageNumbers(currentPage, totalPages){
    // With this few pages the window below would show nearly all of them anyway,
    // so skip the ellipsis logic.
    if (totalPages <= 5) {
        return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    // Always show the first page, the last page, the current page and its neighbors.
    // A Set de-duplicates them: on the last page, "last" and "current" are the same
    // number. Adding the last page separately instead of through a Set is what produces
    // the bug "1 ... 2 3 4 ... 1" near the end.
    const wanted = new Set([1, totalPages, currentPage - 1, currentPage, currentPage + 1]);
    // currentPage - 1 and + 1 can fall outside 1..totalPages at either end. Sets keep
    // insertion order, not numeric order, so sort numerically.
    const sorted = [...wanted]
        .filter((p) => p >= 1 && p <= totalPages)
        .sort((a, b) => a - b);

    const result = [];
    for (let i = 0; i < sorted.length; i++) {
        result.push(sorted[i]);
        if(i < sorted.length - 1){
            // A gap of exactly 2 means one page is hidden, so show it. An ellipsis that
            // stands in for a single page is just a longer way to write the number.
            if(sorted[i + 1] - sorted[i] === 2){
                result.push(sorted[i] + 1);
            }else if(sorted[i + 1] - sorted[i] > 2){
                result.push("...");
            }
        }
    }

    return result;
}

export default function Pagination({ currentPage, totalPages, onPageChange }) {
  // Nothing to page through, so render nothing instead of a lone "1" button.
  if (totalPages <= 1) return null;

  const pages = getPageNumbers(currentPage, totalPages);

  return (
    <nav aria-label="Pagination">
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
      >
        Previous
      </button>

      {pages.map((page, index) =>
        page === '...' ? (
          // Two ellipses have the same text, so the index is needed to keep keys unique.
          <span key={`ellipsis-${index}`}>...</span>
        ) : (
          <button
            key={page}
            onClick={() => onPageChange(page)}
            // undefined (not false) leaves the attribute off entirely for other pages.
            aria-current={page === currentPage ? 'page' : undefined}
          >
            {page}
          </button>
        )
      )}
        <button
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
        >
            Next
        </button>
    </nav>
  );
}