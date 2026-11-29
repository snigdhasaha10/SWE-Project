/** Formatting helpers for money, dates and times (no Intl needed). */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** 1650 -> "৳1,650" */
export function formatPrice(amount: number): string {
  const rounded = Math.round(amount);
  const sign = rounded < 0 ? '-' : '';
  const digits = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}৳${digits}`;
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** Local date of the device as YYYY-MM-DD */
export function toLocalDateString(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Local time of the device as HH:mm:ss (24h) */
export function toLocalTimeString(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

/** "2026-11-28" -> "28 Nov 2026" */
export function formatDateString(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return ymd;
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** "18:05:09" -> "6:05 PM" (or "6:05:09 PM" when withSeconds is true) */
export function formatTimeString(hms: string, withSeconds = false): string {
  const [h, m, s] = hms.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hms;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return withSeconds ? `${hour12}:${pad(m)}:${pad(s || 0)} ${suffix}` : `${hour12}:${pad(m)} ${suffix}`;
}

/** epoch ms -> "28 Nov 2026" */
export function formatDate(epochMs: number): string {
  return formatDateString(toLocalDateString(new Date(epochMs)));
}

/** epoch ms -> "28 Nov 2026, 6:05 PM" */
export function formatDateTime(epochMs: number): string {
  const date = new Date(epochMs);
  return `${formatDateString(toLocalDateString(date))}, ${formatTimeString(toLocalTimeString(date))}`;
}

/** Greeting that matches the device clock. */
export function greeting(date = new Date()): string {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatRating(value: number | null): string {
  return value == null ? 'New' : value.toFixed(1);
}

/** "Rahim Uddin" -> "Rahim" */
export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? fullName;
}

export function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? '?').slice(0, 2);
  return letters.toUpperCase();
}
