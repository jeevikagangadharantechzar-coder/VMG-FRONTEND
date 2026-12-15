export const TRIP_TYPE_OPTIONS = [
  { value: "ONE_WAY", label: "One way" },
  { value: "TWO_WAY", label: "Two way" },
  { value: "CONSOLE", label: "Console" },
];

export const GOODS_TYPE_OPTIONS = [
  { value: "LOOSE", label: "Loose" },
  { value: "PALLET", label: "Pallet" },
  { value: "BAG", label: "Bag" },
];

export const CURRENCY_OPTIONS = [
  { value: "MYR", label: "MYR · Malaysian Ringgit" },
  { value: "SGD", label: "SGD · Singapore Dollar" },
  { value: "USD", label: "USD · US Dollar" },
  { value: "IDR", label: "IDR · Indonesian Rupiah" },
];

export const TIMEZONE_OPTIONS = [
  { value: "Asia/Kuala_Lumpur", label: "Asia/Kuala Lumpur (GMT+8)" },
  { value: "Asia/Singapore", label: "Asia/Singapore (GMT+8)" },
  { value: "Asia/Jakarta", label: "Asia/Jakarta (GMT+7)" },
  { value: "UTC", label: "UTC" },
];

export const SETTINGS_META = {
  "salary.formula": { group: "salary", label: "Driver salary formula" },
  "notification.preferences": {
    group: "notification",
    label: "Notification preferences",
  },
};

export function settingValueType(value) {
  if (typeof value === "boolean") return "BOOLEAN";
  if (typeof value === "number") return "NUMBER";
  if (value !== null && typeof value === "object") return "JSON";
  return "STRING";
}

export function getSetting(settings, key, fallback) {
  const value = settings?.[key];
  return value === undefined || value === null ? fallback : value;
}

export function toNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function normalizeStringList(value, fallback = []) {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed.map(String);
    } catch {
      return fallback;
    }
  }
  return fallback;
}

/* ---------- Salary formula ---------- */

export const DEFAULT_SALARY_FORMULA = {
  basePerTrip: 35,
  perKm: 0.55,
  perTon: 4.5,
  manpowerAllowance: 12,
  nightBonusPercent: 10,
  minimumPayout: 50,
};

export function normalizeSalaryFormula(value) {
  const source = value && typeof value === "object" ? value : {};
  return Object.fromEntries(
    Object.entries(DEFAULT_SALARY_FORMULA).map(([key, fallback]) => [
      key,
      toNumber(source[key], fallback),
    ]),
  );
}

/** Example calculation used by the live preview card. */
export function calculateSalaryPreview(
  formula,
  sample = { distanceKm: 220, tons: 12, workers: 2, night: true },
) {
  const rates = normalizeSalaryFormula(formula);
  const base = rates.basePerTrip;
  const distance = Math.max(0, toNumber(sample.distanceKm)) * rates.perKm;
  const load = Math.max(0, toNumber(sample.tons)) * rates.perTon;
  const manpower =
    Math.max(0, toNumber(sample.workers)) * rates.manpowerAllowance;
  const subtotal = base + distance + load + manpower;
  const nightBonus = sample.night
    ? (subtotal * rates.nightBonusPercent) / 100
    : 0;
  const gross = subtotal + nightBonus;
  const total = Math.max(rates.minimumPayout, gross);

  return { base, distance, load, manpower, subtotal, nightBonus, gross, total, minimumApplied: gross < rates.minimumPayout };
}

/* ---------- Notifications ---------- */

export const NOTIFICATION_EVENTS = [
  {
    key: "newOrder",
    label: "New order received",
    description: "A booking is submitted from the app or keyed in by a planner.",
  },
  {
    key: "podUploaded",
    label: "POD uploaded",
    description: "A driver uploads proof of delivery for verification.",
  },
  {
    key: "driverRejected",
    label: "Driver rejected a trip",
    description: "A trip goes back to dispatch for reassignment.",
  },
  {
    key: "invoiceOverdue",
    label: "Invoice overdue",
    description: "An invoice passes its due date without payment.",
  },
  {
    key: "ticketEscalated",
    label: "Ticket escalated",
    description: "A support ticket is escalated to the operations desk.",
  },
  {
    key: "salaryReady",
    label: "Salary batch ready",
    description: "A generated salary batch is ready for review.",
  },
];

export const DIGEST_OPTIONS = [
  { value: "instant", label: "Instant · as events happen" },
  { value: "daily", label: "Daily · 8:00 AM summary" },
  { value: "weekly", label: "Weekly · Monday 8:00 AM" },
  { value: "off", label: "Off · no digest email" },
];

export function defaultNotificationPreferences() {
  return {
    events: Object.fromEntries(
      NOTIFICATION_EVENTS.map((event) => [
        event.key,
        { email: true, inApp: true },
      ]),
    ),
    digest: "daily",
    recipients: "",
    quietHoursEnabled: false,
    quietHoursStart: "22:00",
    quietHoursEnd: "07:00",
  };
}

export function normalizeNotificationPreferences(value) {
  const defaults = defaultNotificationPreferences();
  if (!value || typeof value !== "object") return defaults;

  const events = { ...defaults.events };
  Object.keys(defaults.events).forEach((key) => {
    const saved = value.events?.[key];
    if (saved && typeof saved === "object") {
      events[key] = {
        email: saved.email ?? defaults.events[key].email,
        inApp: saved.inApp ?? defaults.events[key].inApp,
      };
    }
  });

  return {
    events,
    digest: value.digest ?? defaults.digest,
    recipients: typeof value.recipients === "string" ? value.recipients : "",
    quietHoursEnabled: Boolean(
      value.quietHoursEnabled ?? defaults.quietHoursEnabled,
    ),
    quietHoursStart: value.quietHoursStart ?? defaults.quietHoursStart,
    quietHoursEnd: value.quietHoursEnd ?? defaults.quietHoursEnd,
  };
}

/* ---------- Formatting ---------- */

const TIMESTAMP_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatTimestamp(value, fallback = "Never") {  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return TIMESTAMP_FORMAT.format(date).replace(/\b(am|pm)\b/i, (match) =>
    match.toUpperCase(),
  );
}

// "Now", "12 min ago", "1 h ago", "Yesterday", "3 d ago"
export function formatRelativeTime(value, fallback = "Never") {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;

  const minutes = Math.round((Date.now() - date.getTime()) / 60_000);
  if (minutes < 1) return "Now";
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;

  const days = Math.round(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} d ago`;

  return TIMESTAMP_FORMAT.format(date).replace(/\b(am|pm)\b/i, (match) =>
    match.toUpperCase(),
  );
}

export function formatCurrency(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return new Intl.NumberFormat("en-MY", {
    style: "currency",
    currency: "MYR",
    minimumFractionDigits: 2,
  }).format(number);
}
