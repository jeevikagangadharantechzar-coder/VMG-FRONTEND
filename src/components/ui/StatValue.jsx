// Renders a numeric value with locale grouping. Anything that is not a finite
// number is passed through untouched so text values keep working.
export function StatValue({ value, format }) {
    const numeric = Number(value);

    if (!Number.isFinite(numeric)) return value;

    return format ? format(numeric) : numeric.toLocaleString("en-US");
}
