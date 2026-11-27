import { formatDayLabel } from "../utils/format";

export function DayDivider({ value }) {
    const label = formatDayLabel(value);
    if (!label) return null;

    return (
        <div className="day-divider" role="separator" aria-label={label}>
            <span className="day-pill">{label}</span>
        </div>
    );
}
