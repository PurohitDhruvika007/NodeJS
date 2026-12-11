
import { FaSearch, FaTimes } from "react-icons/fa";

import "./SearchBar.css";

function SearchBar({
    value,
    onChange,
    placeholder = "Search...",
    onClear,
    disabled = false
}) {
    const handleClear = () => {
        if (onClear) {
            onClear();
        } else {
            onChange("");
        }
    };

    return (
        <div className="search-bar">
            <FaSearch className="search-bar-icon" />

            <input
                type="search"
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder={placeholder}
                disabled={disabled}
                aria-label={placeholder}
            />

            {value && (
                <button
                    type="button"
                    className="search-clear-button"
                    onClick={handleClear}
                    disabled={disabled}
                    aria-label="Clear search"
                >
                    <FaTimes />
                </button>
            )}
        </div>
    );
}

export default SearchBar;
