/**
 * Format an ISO date string (YYYY-MM-DD) or display date into a readable label matching the app preference.
 */
export function formatDisplayDate(input, format = 'MMM D, YYYY') {
  if (!input) return '';
  const isoMatch = /^\d{4}-\d{2}-\d{2}$/.test(String(input).trim());
  const dateObj = isoMatch ? new Date(`${input}T00:00:00`) : new Date(input);
  if (Number.isNaN(dateObj.getTime())) {
    return String(input);
  }

  const day = dateObj.getDate();
  const monthIdx = dateObj.getMonth();
  const year = dateObj.getFullYear();
  const dd = String(day).padStart(2, '0');
  const mm = String(monthIdx + 1).padStart(2, '0');
  const shortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  if (format === 'DD/MM/YYYY') {
    return `${dd}/${mm}/${year}`;
  }
  if (format === 'YYYY-MM-DD') {
    return `${year}-${mm}-${dd}`;
  }
  return `${shortMonths[monthIdx]} ${day}, ${year}`;
}

/**
 * Convert a display date like "Sep 12, 2026" or "Mar 2027" into an ISO YYYY-MM-DD value for <input type="date">.
 */
export function toInputDate(input) {
  if (!input) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(input).trim())) {
    return String(input).trim();
  }
  const dateObj = new Date(input);
  if (Number.isNaN(dateObj.getTime())) {
    return '';
  }
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Convert a 24h time string ("14:30") to "02:30 PM", or pass through already formatted 12h time.
 */
export function formatTime12h(timeValue) {
  if (!timeValue) return '';
  const trimmed = String(timeValue).trim();
  if (/AM|PM/i.test(trimmed)) return trimmed;
  const parts = trimmed.split(':');
  if (parts.length < 2) return trimmed;
  let hours = Number.parseInt(parts[0], 10);
  const mins = parts[1].padStart(2, '0');
  if (!Number.isFinite(hours)) return trimmed;
  const suffix = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${String(hours).padStart(2, '0')}:${mins} ${suffix}`;
}

/**
 * Convert "09:30 AM" to "09:30" for <input type="time">.
 */
export function toInputTime(timeValue) {
  if (!timeValue) return '';
  const match = String(timeValue).trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return timeValue;
  let hours = Number.parseInt(match[1], 10);
  const mins = match[2];
  const period = match[3].toUpperCase();
  if (period === 'PM' && hours !== 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return `${String(hours).padStart(2, '0')}:${mins}`;
}

/**
 * Compute 2-letter uppercase initials from a person's name.
 */
export function getInitials(name) {
  if (!name) return 'NA';
  const parts = String(name)
    .replace(/^Dr\.\s*/i, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'NA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Generate next sequential ID given existing records and prefix (e.g. "P-006", "INV-1046").
 */
export function nextSequentialId(items, field, prefix, startNumber = 1, padWidth = 3) {
  let maxNum = startNumber - 1;
  items.forEach((item) => {
    const raw = String(item[field] || '');
    const match = raw.match(/(\d+)$/);
    if (match) {
      const n = Number.parseInt(match[1], 10);
      if (Number.isFinite(n) && n > maxNum) {
        maxNum = n;
      }
    }
  });
  return `${prefix}${String(maxNum + 1).padStart(padWidth, '0')}`;
}
