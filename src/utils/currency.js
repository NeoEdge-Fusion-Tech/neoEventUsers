const CURRENCY_SYMBOLS = {
  NGN: '₦',
  USD: '$',
  EUR: '€',
  GBP: '£',
  CAD: 'CA$',
};

export function getCurrencySymbol(code = 'USD') {
  return CURRENCY_SYMBOLS[String(code).toUpperCase()] || '$';
}

export function formatCurrency(amount, code = 'USD') {
  const numeric = Number(amount);
  if (Number.isNaN(numeric)) return `${getCurrencySymbol(code)}0`;
  return `${getCurrencySymbol(code)}${numeric.toLocaleString(undefined, {
    minimumFractionDigits: numeric % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}
