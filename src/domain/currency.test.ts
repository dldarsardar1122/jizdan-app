import test from 'node:test';
import assert from 'node:assert/strict';
import {
  convertAmount,
  evaluateCalculatorExpression,
  evaluateCalculatorToStored,
  formatExchangeRate,
  formatMoney,
  iqdToUsdCents,
  normalizeNumerals,
  parseAmountToStored,
  usdCentsToIqd,
} from './currency';

test('normalizes Eastern Arabic and Kurdish/Persian numerals', () => {
  assert.equal(normalizeNumerals('١٥٠٠٠'), '15000');
  assert.equal(normalizeNumerals('۱۲۵٫۵۰'), '125.50');
  assert.equal(normalizeNumerals('١٢٥٠٠ + ٧٥٠٠'), '12500 + 7500');
  assert.equal(normalizeNumerals('١٠ × ٣ ÷ ٢'), '10 * 3 / 2');
});

test('converts USD cents to whole IQD accurately with BigInt math', () => {
  assert.equal(usdCentsToIqd(10000, 150000), 150000); // $100 -> 150,000 IQD
  assert.equal(usdCentsToIqd(100, 152500), 1525); // $1 -> 1,525 IQD
  assert.equal(usdCentsToIqd(12550, 150000), 188250); // $125.50 -> 188,250 IQD
  assert.equal(usdCentsToIqd(1, 150000), 15); // $0.01 -> 15 IQD
});

test('converts whole IQD to USD cents accurately with round-half-up', () => {
  assert.equal(iqdToUsdCents(150000, 150000), 10000); // 150,000 IQD -> $100.00
  assert.equal(iqdToUsdCents(75000, 150000), 5000); // 75,000 IQD -> $50.00
  assert.equal(iqdToUsdCents(1525, 152500), 100); // 1,525 IQD -> $1.00
  assert.equal(iqdToUsdCents(1000, 150000), 67); // 1,000 IQD -> $0.67 (66.66... -> 67)
});

test('convertAmount handles identity and cross-currency conversions', () => {
  assert.equal(convertAmount(25000, 'IQD', 'IQD', 150000), 25000);
  assert.equal(convertAmount(5000, 'USD', 'USD', 150000), 5000);
  assert.equal(convertAmount(10000, 'USD', 'IQD', 149500), 149500);
  assert.equal(convertAmount(149500, 'IQD', 'USD', 149500), 10000);
});

test('parseAmountToStored eliminates float drift on USD decimals', () => {
  assert.equal(parseAmountToStored('19.99', 'USD'), 1999);
  assert.equal(parseAmountToStored('1,234.56', 'USD'), 123456);
  assert.equal(parseAmountToStored('١٢٥٫٥', 'USD'), 12550);
  assert.equal(parseAmountToStored('150,000', 'IQD'), 150000);
  assert.equal(parseAmountToStored('١٥٠٠٠', 'IQD'), 15000);
  assert.equal(parseAmountToStored('abc', 'IQD'), null);
});

test('safe calculator evaluates math without eval', () => {
  assert.equal(evaluateCalculatorExpression('12500 + 7500'), 20000);
  assert.equal(evaluateCalculatorExpression('١٢٥٠٠ + ٧٥٠٠'), 20000);
  assert.equal(evaluateCalculatorExpression('(10 + 5) * 2'), 30);
  assert.equal(evaluateCalculatorExpression('100 / 0'), null);
  assert.equal(evaluateCalculatorToStored('12.50 + 7.49', 'USD'), 1999);
  assert.equal(evaluateCalculatorToStored('25000 - 5000', 'IQD'), 20000);
});

test('formatMoney formats IQD and USD with Western and Eastern digits', () => {
  assert.equal(formatMoney(150000, 'IQD', { language: 'ckb' }), '150,000 د.ع');
  assert.equal(formatMoney(150000, 'IQD', { language: 'en' }), '150,000 IQD');
  assert.equal(
    formatMoney(150000, 'IQD', { language: 'ckb', numeralStyle: 'EASTERN' }),
    '١٥٠,٠٠٠ د.ع'
  );
  assert.equal(formatMoney(12550, 'USD'), '$125.50');
  assert.equal(formatMoney(10000, 'USD'), '$100');
  assert.equal(formatMoney(150000, 'IQD', { hide: true }), '••••••');
  assert.equal(formatExchangeRate(150000, 'ckb'), '$100 = 150,000 د.ع');
});
