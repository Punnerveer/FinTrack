const DAY = 86_400_000;

export function isoToday(timeZone = "Asia/Kolkata") {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());
  const part = (type) => parts.find((item) => item.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function shiftDate(value, amount) {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function dateDays(from, to) {
  return Math.round((new Date(`${to}T00:00:00Z`) - new Date(`${from}T00:00:00Z`)) / DAY) + 1;
}

export function monthStart(value) {
  return `${value.slice(0, 7)}-01`;
}

function shiftMonths(value, amount) {
  const [year, month, day] = value.split("-").map(Number);
  const first = new Date(Date.UTC(year, month - 1 + amount, 1));
  const lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(day, lastDay));
  return first.toISOString().slice(0, 10);
}

export function getRange(preset, today = isoToday()) {
  const day = new Date(`${today}T00:00:00Z`);
  const weekday = day.getUTCDay();
  const year = Number(today.slice(0, 4));
  const thisMonth = monthStart(today);
  switch (preset) {
    case "today": return { from: today, to: today };
    case "yesterday": return { from: shiftDate(today, -1), to: shiftDate(today, -1) };
    case "7d": return { from: shiftDate(today, -6), to: today };
    case "30d": return { from: shiftDate(today, -29), to: today };
    case "90d": return { from: shiftDate(today, -89), to: today };
    case "week": return { from: shiftDate(today, -weekday), to: today };
    case "lastWeek": return { from: shiftDate(today, -weekday - 7), to: shiftDate(today, -weekday - 1) };
    case "month": return { from: thisMonth, to: today };
    case "lastMonth": {
      const end = shiftDate(thisMonth, -1);
      return { from: monthStart(end), to: end };
    }
    case "3m": return { from: shiftMonths(today, -3), to: today };
    case "6m": return { from: shiftMonths(today, -6), to: today };
    case "year": return { from: `${year}-01-01`, to: today };
    default: return getRange("month", today);
  }
}

export const RANGE_OPTIONS = [
  ["today", "Today"], ["yesterday", "Yesterday"], ["7d", "Last 7 days"],
  ["30d", "Last 30 days"], ["90d", "Last 90 days"], ["week", "This week"],
  ["lastWeek", "Last week"], ["month", "This month"], ["lastMonth", "Last month"],
  ["3m", "Last 3 months"], ["6m", "Last 6 months"], ["year", "This year"], ["custom", "Custom range"]
];
