function toLocalDate(dateValue) {
  return new Date(`${dateValue}T12:00:00`);
}

function utcDayValue(date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
}

export function daysUntil(dateValue) {
  const today = new Date();
  return Math.round((utcDayValue(toLocalDate(dateValue)) - utcDayValue(today)) / 86400000);
}

export function formatExamDate(dateValue, locale) {
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(toLocalDate(dateValue));
}
