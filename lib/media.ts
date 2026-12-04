export function localizedText(primary?: string | null, fallback?: string | null) {
  return primary?.trim() || fallback?.trim() || '';
}

export function routeNumber(value: string, allowZero = false) {
  if (!/^(0|[1-9]\d*)$/.test(value)) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= (allowZero ? 0 : 1) ? number : null;
}

export function asciiDigits(value: string) {
  return value.replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) & 15));
}
