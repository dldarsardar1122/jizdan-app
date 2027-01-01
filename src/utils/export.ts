import * as XLSX from 'xlsx';
import { storedToInputString } from '../domain/currency';
import type { Category, Language, Transaction, Wallet } from '../domain/types';
import { getCategoryName, getTransactionNote, getWalletName } from '../i18n/translations';

function escapeCsvCell(val: string): string {
  if (val.includes(',') || val.includes('"') || val.includes('\n')) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

function buildRows(
  transactions: Transaction[],
  wallets: Wallet[],
  categories: Category[],
  lang: Language
) {
  const walletMap = new Map(wallets.map((w) => [w.id, getWalletName(w, lang)]));
  const catMap = new Map(categories.map((c) => [c.id, getCategoryName(c, lang)]));

  return transactions.map((tx) => ({
    Date: tx.transactionDate.slice(0, 10),
    Type: tx.type,
    Category: tx.categoryId ? catMap.get(tx.categoryId) ?? tx.categoryId : tx.type === 'TRANSFER' ? 'Transfer / Exchange' : '',
    Wallet: walletMap.get(tx.walletId) ?? tx.walletId,
    DestinationWallet: tx.toWalletId ? walletMap.get(tx.toWalletId) ?? tx.toWalletId : '',
    Amount: storedToInputString(tx.amount, tx.currency),
    Currency: tx.currency,
    RatePer100USD: tx.exchangeRatePer100,
    ReceivedAmount:
      tx.toAmount !== null && tx.toWalletId
        ? storedToInputString(
            tx.toAmount,
            wallets.find((w) => w.id === tx.toWalletId)?.currency ?? tx.currency
          )
        : '',
    Note: getTransactionNote(tx, lang),
  }));
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Download UTF-8 BOM CSV so Excel opens Kurdish Sorani & Arabic RTL text cleanly.
 */
export function exportTransactionsCsv(
  transactions: Transaction[],
  wallets: Wallet[],
  categories: Category[],
  lang: Language,
  filename = 'jizdan-statement.csv'
): void {
  const rows = buildRows(transactions, wallets, categories, lang);
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]) as Array<keyof (typeof rows)[0]>;
  const lines = [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => escapeCsvCell(String(r[h]))).join(',')),
  ];
  const bom = '\uFEFF';
  downloadTextFile(filename, bom + lines.join('\r\n'), 'text/csv;charset=utf-8');
}

/**
 * Download true Excel (.xlsx) workbook with properly structured columns.
 */
export function exportTransactionsExcel(
  transactions: Transaction[],
  wallets: Wallet[],
  categories: Category[],
  lang: Language,
  filename = 'jizdan-statement.xlsx'
): void {
  const rows = buildRows(transactions, wallets, categories, lang);
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Transactions');
  XLSX.writeFile(wb, filename);
}
