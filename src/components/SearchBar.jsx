import { Search, Xmark } from "iconoir-react";

export function SearchBar({ value, onChange, placeholder = "Search users" }) {
    return (
        <label className="search-field">
            <Search width={17} height={17} strokeWidth={2} color="#8E8E93" className="shrink-0" />
            <input
                type="search"
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder={placeholder}
                aria-label={placeholder}
            />
            {value ? (
                <button
                    type="button"
                    onClick={() => onChange("")}
                    className="search-clear"
                    aria-label="Clear search"
                >
                    <Xmark width={13} height={13} strokeWidth={2.6} color="#8E8E93" />
                </button>
            ) : null}
        </label>
    );
}
