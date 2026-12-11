
import {
    FaChevronLeft,
    FaChevronRight
} from "react-icons/fa";

import "./Pagination.css";

function Pagination({
    currentPage = 1,
    totalPages = 1,
    onPageChange,
    disabled = false
}) {
    if (totalPages <= 1) {
        return null;
    }

    const page = Math.min(Math.max(currentPage, 1), totalPages);

    const getPages = () => {
        const pages = [];
        let start = Math.max(1, page - 2);
        let end = Math.min(totalPages, page + 2);

        if (page <= 3) {
            end = Math.min(5, totalPages);
        }

        if (page >= totalPages - 2) {
            start = Math.max(1, totalPages - 4);
        }

        for (let i = start; i <= end; i++) {
            pages.push(i);
        }

        return pages;
    };

    const pages = getPages();

    return (
        <nav className="pagination-container" aria-label="Pagination">
            <button
                type="button"
                className="pagination-arrow"
                onClick={() => onPageChange(page - 1)}
                disabled={disabled || page === 1}
                aria-label="Previous page"
            >
                <FaChevronLeft />
            </button>

            {pages[0] > 1 && (
                <>
                    <button
                        type="button"
                        className="pagination-page"
                        onClick={() => onPageChange(1)}
                        disabled={disabled}
                    >
                        1
                    </button>

                    {pages[0] > 2 && (
                        <span className="pagination-ellipsis">...</span>
                    )}
                </>
            )}

            {pages.map((pageNumber) => (
                <button
                    key={pageNumber}
                    type="button"
                    className={`pagination-page ${pageNumber === page ? "active" : ""
                        }`}
                    onClick={() => onPageChange(pageNumber)}
                    disabled={disabled}
                    aria-current={pageNumber === page ? "page" : undefined}
                    aria-label={`Page ${pageNumber}`}
                >
                    {pageNumber}
                </button>
            ))}

            {pages[pages.length - 1] < totalPages && (
                <>
                    {pages[pages.length - 1] < totalPages - 1 && (
                        <span className="pagination-ellipsis">...</span>
                    )}

                    <button
                        type="button"
                        className="pagination-page"
                        onClick={() => onPageChange(totalPages)}
                        disabled={disabled}
                    >
                        {totalPages}
                    </button>
                </>
            )}

            <button
                type="button"
                className="pagination-arrow"
                onClick={() => onPageChange(page + 1)}
                disabled={disabled || page === totalPages}
                aria-label="Next page"
            >
                <FaChevronRight />
            </button>
        </nav>
    );
}

export default Pagination;
