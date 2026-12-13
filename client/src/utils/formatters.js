const LOCALE = 'en-IN';

export const formatCurrency = (amount) => {
  const num = Number(amount);
  const safe = Number.isNaN(num) ? 0 : num;
  return new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: Number.isInteger(safe) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(safe);
};

const toDate = (dateValue) => {
  if (!dateValue) return null;
  const date = new Date(dateValue);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const formatDateTime = (dateValue) => {
  const date = toDate(dateValue);
  if (!date) return '';
  return date.toLocaleString(LOCALE, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

/** e.g. "Sat, 3 Jan 2027" */
export const formatDate = (dateValue) => {
  const date = toDate(dateValue);
  if (!date) return '';
  return date.toLocaleDateString(LOCALE, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

/** e.g. "5:00 pm" */
export const formatTime = (dateValue) => {
  const date = toDate(dateValue);
  if (!date) return '';
  return date.toLocaleTimeString(LOCALE, { hour: 'numeric', minute: '2-digit' });
};

/** Parts for a calendar-style date tile: { day: '03', month: 'JAN' } */
export const getDateParts = (dateValue) => {
  const date = toDate(dateValue);
  if (!date) return { day: '--', month: '' };
  return {
    day: String(date.getDate()).padStart(2, '0'),
    month: date.toLocaleDateString(LOCALE, { month: 'short' }).toUpperCase(),
  };
};

/** Today's local calendar date formatted as YYYY-MM-DD without UTC conversion. */
export const getTodayLocalDateString = (now = new Date()) => {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/** Minimum value for <input type="datetime-local"> so past dates are disabled while today remains selectable. */
export const getMinEventDateTimeInput = (now = new Date()) =>
  `${getTodayLocalDateString(now)}T00:00`;

/** Value for an <input type="datetime-local"> in the user's local time zone. */
export const toLocalDateTimeInput = (dateValue) => {
  const date = toDate(dateValue);
  if (!date) return '';
  const offsetMs = date.getTimezoneOffset() * 60 * 1000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
};

export const extractErrorMessage = (error, fallback = 'Something went wrong') => {
  return error?.response?.data?.message || error?.message || fallback;
};
