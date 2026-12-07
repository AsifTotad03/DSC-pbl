/**
 * LIBRAX Date Utilities
 * Safe date parsing, formatting, and day-difference calculations.
 */

export function todayISO() {
  return toISODate(new Date());
}

export function toISODate(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return todayISO();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDays(isoDate, days) {
  const base = parseLocalDate(isoDate);
  if (!base) return null;
  base.setDate(base.getDate() + Number(days || 0));
  return toISODate(base);
}

export function parseLocalDate(isoDate) {
  if (!isoDate || typeof isoDate !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (match) {
    const [, y, m, d] = match;
    const dt = new Date(Number(y), Number(m) - 1, Number(d));
    if (
      dt.getFullYear() === Number(y) &&
      dt.getMonth() === Number(m) - 1 &&
      dt.getDate() === Number(d)
    ) {
      return dt;
    }
    return null;
  }
  const fallback = new Date(isoDate);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

export function diffInDays(fromISO, toISO) {
  const a = parseLocalDate(fromISO);
  const b = parseLocalDate(toISO);
  if (!a || !b) return null;
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / (1000 * 60 * 60 * 24));
}

export function calculateOverdueDays(dueDateISO, referenceDateISO = todayISO()) {
  const diff = diffInDays(dueDateISO, referenceDateISO);
  if (diff === null) return 0;
  return Math.max(0, diff);
}

export function isValidDateOrder(startISO, endISO) {
  const diff = diffInDays(startISO, endISO);
  return diff !== null && diff >= 0;
}

export function monthKey(isoDate) {
  const dt = parseLocalDate(isoDate);
  if (!dt) return 'Unknown';
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(key) {
  const [y, m] = String(key).split('-');
  const dt = new Date(Number(y), Number(m) - 1, 1);
  if (Number.isNaN(dt.getTime())) return key;
  return dt.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}
