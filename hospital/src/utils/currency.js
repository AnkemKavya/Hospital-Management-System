const inrWholeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Parse a numeric or currency string (e.g. "$148,920", "₹1,25,000") into a finite number.
 */
export function parseAmount(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  if (typeof value !== 'string') {
    return 0;
  }
  const cleaned = value.replace(/[^0-9.-]/g, '');
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Format an amount in Indian Rupees (₹) using the Indian numbering system (en-IN).
 */
export function formatINR(value, options = {}) {
  const num = parseAmount(value);
  const { forceDecimals = false } = options;
  if (forceDecimals || !Number.isInteger(num)) {
    return inrDecimalFormatter.format(num);
  }
  return inrWholeFormatter.format(num);
}

/**
 * Format an integer count using Indian number grouping.
 */
export function formatIndianNumber(value) {
  const num = parseAmount(value);
  return new Intl.NumberFormat('en-IN').format(num);
}
