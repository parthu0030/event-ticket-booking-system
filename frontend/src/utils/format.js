const wholeRupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const rupeesAndPaise = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// The API stores money as integer paise (₹1 = 100 paise).
export function formatAmount(paise) {
  return (paise % 100 === 0 ? wholeRupees : rupeesAndPaise).format(paise / 100);
}

// Ticket prices read better as "Free" than "₹0".
export function formatPrice(paise) {
  return paise === 0 ? 'Free' : formatAmount(paise);
}

const dayFormat = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
const timeFormat = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
const fullDateFormat = new Intl.DateTimeFormat('en-IN', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const shortDateFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export const formatDay = (date) => dayFormat.format(new Date(date)); // Sat, 13 Dec
// A non-breaking space keeps "7:30" and "PM" on the same line in narrow cards.
export const formatTime = (date) => timeFormat.format(new Date(date)).toUpperCase().replace(/\s+/g, ' '); // 7:30 PM
export const formatFullDate = (date) => fullDateFormat.format(new Date(date)); // Saturday, 13 December 2026
export const formatShortDate = (date) => shortDateFormat.format(new Date(date)); // 13 Dec 2026
export const formatDayAndTime = (date) => `${formatDay(date)} · ${formatTime(date)}`;
export const formatDateTime = (date) => `${formatShortDate(date)}, ${formatTime(date)}`; // 13 Dec 2026, 7:30 PM

export function pluralize(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}
