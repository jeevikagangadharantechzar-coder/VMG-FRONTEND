import { DASHBOARD_STATS, TODAYS_TRIPS, TRIPS_BY_STATUS, } from "../data/dashboardData";

function escapeCsv(value) {
    const text = String(value ?? "");
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function toCsv(rows) {
    return rows.map((row) => row.map(escapeCsv).join(",")).join("\r\n");
}

//  Download the dashboard overview (KPIs, status pipeline, today's trips). 
export function downloadDashboardCsv(filename = "vmg-dashboard.csv") {
    const rows = [
        ["Metric", "Value", "Note"],
        ...DASHBOARD_STATS.map((stat) => [stat.label, stat.value, stat.note]),
        [],
        ["Trips by status", "Count"],
        ...TRIPS_BY_STATUS.map((item) => [item.label, item.count]),
        [],
        ["Time", "Trip", "Customer", "Route", "Driver", "Status"],
        ...TODAYS_TRIPS.map((trip) => [
            trip.time,
            trip.id,
            trip.customer,
            trip.route,
            trip.driver,
            trip.status,
        ]),
    ];

    const blob = new Blob([`\uFEFF${toCsv(rows)}`], {
        type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}
