const HEADER_FORMAT = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
});

const LONG_FORMAT = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
});

// Thu, 10 Dec 2026 - used in the top bar. 
export function formatHeaderDate(date = new Date()) {
    return HEADER_FORMAT.format(date);
}

// Thursday, 10 December 2026 - used in the dashboard greeting.
export function formatLongDate(date = new Date()) {
    return LONG_FORMAT.format(date);
}

// Good morning / Good afternoon / Good evening
export function getGreeting(date = new Date()) {
    const hour = date.getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
}
