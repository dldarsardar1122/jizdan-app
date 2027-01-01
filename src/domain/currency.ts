import type { Currency, Language, NumeralStyle } from './types';

const EASTERN_ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
const PERSIAN_KURDISH_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

/**
 * Convert Eastern Arabic (٠-٩) and Persian/Kurdish (۰-۹) digits and localized
 * decimal/thousand separators into standard Western ASCII characters.
 */
export function normalizeNumerals(input: string): string {
  if (!input) return '';
  let out = '';
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    const arIdx = EASTERN_ARABIC_DIGITS.indexOf(ch);
    if (arIdx !== -1) {
      out += String(arIdx);
      continue;
    }
    const faIdx = PERSIAN_KURDISH_DIGITS.indexOf(ch);
    if (faIdx !== -1) {
      out += String(faIdx);
      continue;
    }
    if (ch === '٫') {
      out += '.';
    } else if (ch === '٬') {
      out += ',';
    } else if (ch === '×') {
      out += '*';
    } else if (ch === '÷') {
      out += '/';
    } else if (ch === '−') {
      out += '-';
    } else {
      out += ch;
    }
  }
  return out;
}

/**
 * Convert Western digits (0-9) to Eastern Arabic-Indic digits (٠-٩) if requested.
 */
export function localizeDigits(str: string, numeralStyle: NumeralStyle): string {
  if (numeralStyle !== 'EASTERN') return str;
  let out = '';
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    if (code >= 48 && code <= 57) {
      out += EASTERN_ARABIC_DIGITS[code - 48];
    } else {
      out += str[i];
    }
  }
  return out;
}

/**
 * Integer-only BigInt division with round-half-up (symmetric for negative numbers).
 */
function divRoundHalfUp(numerator: bigint, denominator: bigint): bigint {
  if (denominator <= 0n) {
    throw new Error('Exchange rate denominator must be positive.');
  }
  const negative = numerator < 0n;
  const absNum = negative ? -numerator : numerator;
  const q = absNum / denominator;
  const r = absNum % denominator;
  const rounded = r * 2n >= denominator ? q + 1n : q;
  return negative ? -rounded : rounded;
}

/**
 * Convert USD integer cents to whole IQD using exact BigInt arithmetic.
 * Convention: 100 USD (10,000 cents) = iqdPer100Usd IQD.
 * Formula: iqd = round((usdCents * iqdPer100Usd) / 10000)
 */
export function usdCentsToIqd(usdCents: number, iqdPer100Usd: number): number {
  const safeCents = BigInt(Math.trunc(usdCents));
  const safeRate = BigInt(Math.trunc(iqdPer100Usd));
  if (safeRate <= 0n) {
    throw new Error('Exchange rate must be greater than zero.');
  }
  return Number(divRoundHalfUp(safeCents * safeRate, 10000n));
}

/**
 * Convert whole IQD to USD integer cents using exact BigInt arithmetic.
 * Convention: iqdPer100Usd IQD = 100 USD (10,000 cents).
 * Formula: usdCents = round((iqd * 10000) / iqdPer100Usd)
 */
export function iqdToUsdCents(iqd: number, iqdPer100Usd: number): number {
  const safeIqd = BigInt(Math.trunc(iqd));
  const safeRate = BigInt(Math.trunc(iqdPer100Usd));
  if (safeRate <= 0n) {
    throw new Error('Exchange rate must be greater than zero.');
  }
  return Number(divRoundHalfUp(safeIqd * 10000n, safeRate));
}

/**
 * Convert any stored integer amount from one currency to another using exact integer math.
 */
export function convertAmount(
  amount: number,
  from: Currency,
  to: Currency,
  iqdPer100Usd: number
): number {
  if (from === to) return Math.trunc(amount);
  if (from === 'USD' && to === 'IQD') {
    return usdCentsToIqd(amount, iqdPer100Usd);
  }
  return iqdToUsdCents(amount, iqdPer100Usd);
}

/**
 * Parse a human-entered decimal/integer string (supporting Kurdish/Arabic digits & commas)
 * into a stored integer unit (whole IQD for IQD, integer cents for USD).
 * Never uses floating-point multiplication for decimal parsing!
 */
export function parseAmountToStored(raw: string, currency: Currency): number | null {
  const normalized = normalizeNumerals(raw).replace(/,/g, '').replace(/\s+/g, '');
  if (!normalized) return null;
  const match = normalized.match(/^(\d+)(?:\.(\d*))?$/);
  if (!match) return null;
  const wholePart = match[1];
  const fracPart = match[2] ?? '';

  if (currency === 'IQD') {
    const val = Number.parseInt(wholePart, 10);
    if (!Number.isSafeInteger(val) || val < 0) return null;
    if (fracPart.length > 0 && Number.parseInt(fracPart[0], 10) >= 5) {
      return val + 1;
    }
    return val;
  }

  // USD stored in cents — pure string math, zero float error
  const wholeCents = BigInt(wholePart) * 100n;
  const d1 = fracPart[0] ? BigInt(fracPart[0]) : 0n;
  const d2 = fracPart[1] ? BigInt(fracPart[1]) : 0n;
  const d3 = fracPart[2] ? BigInt(fracPart[2]) : 0n;
  let totalCents = wholeCents + d1 * 10n + d2;
  if (d3 >= 5n) {
    totalCents += 1n;
  }
  const num = Number(totalCents);
  if (!Number.isSafeInteger(num) || num < 0) return null;
  return num;
}

/**
 * Convert stored integer amount back into an editable plain input string (no commas).
 */
export function storedToInputString(stored: number, currency: Currency): string {
  const intVal = Math.trunc(stored);
  if (currency === 'IQD') {
    return String(intVal);
  }
  const abs = Math.abs(intVal);
  const dollars = Math.floor(abs / 100);
  const cents = abs % 100;
  const sign = intVal < 0 ? '-' : '';
  if (cents === 0) return `${sign}${dollars}`;
  return `${sign}${dollars}.${String(cents).padStart(2, '0')}`;
}

function addThousandSeparators(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export interface FormatMoneyOptions {
  language?: Language;
  numeralStyle?: NumeralStyle;
  hide?: boolean;
  showPlus?: boolean;
  compact?: boolean;
}

/**
 * Format stored integer amount (whole IQD or USD cents) cleanly with tabular readability.
 * - IQD: `150,000 د.ع` (in ckb/ar) or `150,000 IQD` (in en)
 * - USD: `$125.50` or `$100` (omits .00 for clean whole dollars)
 */
export function formatMoney(
  storedAmount: number,
  currency: Currency,
  options: FormatMoneyOptions = {}
): string {
  const {
    language = 'ckb',
    numeralStyle = 'WESTERN',
    hide = false,
    showPlus = false,
    compact = false,
  } = options;

  if (hide) {
    return currency === 'USD' ? '$••••' : '••••••';
  }

  const intVal = Math.trunc(storedAmount);
  const isNegative = intVal < 0;
  const abs = Math.abs(intVal);
  const signPrefix = isNegative ? '-' : showPlus && intVal > 0 ? '+' : '';

  if (currency === 'IQD') {
    let numberStr: string;
    if (compact && abs >= 1_000_000) {
      const mWhole = Math.floor(abs / 1_000_000);
      const mTenth = Math.floor((abs % 1_000_000) / 100_000);
      numberStr = mTenth > 0 ? `${mWhole}.${mTenth}M` : `${mWhole}M`;
    } else if (compact && abs >= 10_000) {
      const kWhole = Math.floor(abs / 1000);
      numberStr = `${kWhole}K`;
    } else {
      numberStr = addThousandSeparators(String(abs));
    }
    const localized = localizeDigits(numberStr, numeralStyle);
    const unit = language === 'en' ? 'IQD' : 'د.ع';
    return `${signPrefix}${localized} ${unit}`;
  }

  // USD
  const dollars = Math.floor(abs / 100);
  const cents = abs % 100;
  let numberStr: string;
  if (compact && dollars >= 1_000_000) {
    const mWhole = Math.floor(dollars / 1_000_000);
    const mTenth = Math.floor((dollars % 1_000_000) / 100_000);
    numberStr = mTenth > 0 ? `${mWhole}.${mTenth}M` : `${mWhole}M`;
  } else if (compact && dollars >= 10_000) {
    const kWhole = Math.floor(dollars / 1000);
    numberStr = `${kWhole}K`;
  } else if (cents === 0) {
    numberStr = addThousandSeparators(String(dollars));
  } else {
    numberStr = `${addThousandSeparators(String(dollars))}.${String(cents).padStart(2, '0')}`;
  }

  const localized = localizeDigits(numberStr, numeralStyle);
  return `${signPrefix}$${localized}`;
}

/**
 * Format the market exchange rate according to Kurdistan/Iraq convention:
 * `$100 = 150,000 د.ع` or `$100 = 150,000 IQD`
 */
export function formatExchangeRate(
  iqdPer100Usd: number,
  language: Language = 'ckb',
  numeralStyle: NumeralStyle = 'WESTERN'
): string {
  const rateDigits = localizeDigits(
    addThousandSeparators(String(Math.trunc(iqdPer100Usd))),
    numeralStyle
  );
  const hundred = localizeDigits('100', numeralStyle);
  const unit = language === 'en' ? 'IQD' : 'د.ع';
  return `$${hundred} = ${rateDigits} ${unit}`;
}

/**
 * Safe recursive-descent arithmetic evaluator for the built-in mini calculator keypad.
 * Supports +, -, *, /, parentheses, decimals, and Eastern Arabic/Kurdish numerals.
 * Returns null if expression is incomplete or invalid. No eval() used!
 */
export function evaluateCalculatorExpression(rawExpr: string): number | null {
  const cleaned = normalizeNumerals(rawExpr).replace(/,/g, '').replace(/\s+/g, '');
  if (!cleaned) return null;
  if (!/^[0-9+\-*/().]+$/.test(cleaned)) return null;

  let pos = 0;

  function peek(): string {
    return cleaned[pos] ?? '';
  }

  function parseExpression(): number | null {
    let left = parseTerm();
    if (left === null) return null;
    while (peek() === '+' || peek() === '-') {
      const op = cleaned[pos++];
      const right = parseTerm();
      if (right === null) return null;
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number | null {
    let left = parseFactor();
    if (left === null) return null;
    while (peek() === '*' || peek() === '/') {
      const op = cleaned[pos++];
      const right = parseFactor();
      if (right === null) return null;
      if (op === '/') {
        if (right === 0) return null;
        left = left / right;
      } else {
        left = left * right;
      }
    }
    return left;
  }

  function parseFactor(): number | null {
    if (peek() === '+') {
      pos++;
      return parseFactor();
    }
    if (peek() === '-') {
      pos++;
      const val = parseFactor();
      return val === null ? null : -val;
    }
    if (peek() === '(') {
      pos++;
      const val = parseExpression();
      if (val === null || peek() !== ')') return null;
      pos++;
      return val;
    }
    const start = pos;
    let hasDot = false;
    while (pos < cleaned.length) {
      const ch = cleaned[pos];
      if (ch >= '0' && ch <= '9') {
        pos++;
      } else if (ch === '.' && !hasDot) {
        hasDot = true;
        pos++;
      } else {
        break;
      }
    }
    if (pos === start) return null;
    const numStr = cleaned.slice(start, pos);
    if (numStr === '.') return null;
    const num = Number(numStr);
    return Number.isFinite(num) ? num : null;
  }

  const result = parseExpression();
  if (result === null || pos !== cleaned.length || !Number.isFinite(result)) {
    return null;
  }
  return result;
}

/**
 * Evaluate a calculator expression directly into the stored integer unit (IQD or USD cents).
 */
export function evaluateCalculatorToStored(rawExpr: string, currency: Currency): number | null {
  const num = evaluateCalculatorExpression(rawExpr);
  if (num === null || num <= 0) return null;
  if (currency === 'IQD') {
    const rounded = Math.round(num);
    return Number.isSafeInteger(rounded) && rounded > 0 ? rounded : null;
  }
  // USD cents: convert cleanly avoiding 19.99 * 100 = 1998.9999999999998 issues
  const fixedStr = num.toFixed(2);
  const parsed = parseAmountToStored(fixedStr, 'USD');
  return parsed !== null && parsed > 0 ? parsed : null;
}
