// Small helper functions shared by the controllers.
// Keeping them here means each controller stays short and easy to read.

// Escape special regex characters so a user's search text is treated as plain text.
// Without this, typing "(" in the search box could crash the query (or be abused).
const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Accepts "2026-10-05" or a full ISO date. Returns a Date or null if invalid.
const parseDate = (value) => {
  if (typeof value !== 'string' || !value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

// "2026-10-05" (date only) -> make it the END of that day, so a "to" filter includes the whole day.
const endOfDay = (value) => {
  const d = parseDate(value);
  if (!d) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) d.setUTCHours(23, 59, 59, 999);
  return d;
};

// Query-string values can be arrays/objects (?type[$ne]=x). We only accept plain strings.
const asString = (value) => (typeof value === 'string' ? value.trim() : '');

// Turn "2026-10" into the UTC start/end of that month. Returns null if the format is wrong.
const monthRange = (month) => {
  if (typeof month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return null;
  const [year, mon] = month.split('-').map(Number);
  return { start: new Date(Date.UTC(year, mon - 1, 1)), end: new Date(Date.UTC(year, mon, 1)) };
};

// Small error class so controllers can say: throw new HttpError(400, 'message')
class HttpError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

module.exports = { escapeRegex, parseDate, endOfDay, asString, monthRange, HttpError };
