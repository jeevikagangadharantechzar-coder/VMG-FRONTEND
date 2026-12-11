// Builds a query string, skipping empty values and the "all" sentinel
export function toQuery(params = {}) {
    const search = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value === undefined || value === null || value === "" || value === "all") {
            return;
        }
        search.set(key, String(value));
    });

    const query = search.toString();
    return query ? `?${query}` : "";
}