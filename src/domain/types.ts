export type Currency = 'IQD' | 'USD';

export type TransactionType = 'EXPENSE' | 'INCOME' | 'TRANSFER';

export type CategoryType = 'EXPENSE' | 'INCOME';

export type DebtDirection = 'OWED_BY_ME' | 'OWED_TO_ME';

export type DebtStatus = 'OPEN' | 'PAID';

export type Language = 'ckb' | 'ar' | 'en';

export type ThemeMode = 'system' | 'light' | 'dark';

export type DisplayCurrency = 'SPLIT' | 'IQD' | 'USD';

export type NumeralStyle = 'WESTERN' | 'EASTERN';

export type TimeframeFilter = 'TODAY' | 'WEEK' | 'MONTH' | 'YEAR' | 'CUSTOM';

export interface Wallet {
  id: string;
  name: string;
  currency: Currency;
  /** Stored as whole IQD or integer USD cents */
  initialBalance: number;
  /** Stored as whole IQD or integer USD cents */
  currentBalance: number;
  icon: string;
  colorHex: string;
  isArchived: boolean;
  createdAt: string;
}

export interface Category {
  id: string;
  nameCkb: string;
  nameAr: string;
  nameEn: string;
  type: CategoryType;
  icon: string;
  colorHex: string;
  isDefault: boolean;
  sortOrder: number;
  isArchived?: boolean;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  /** Stored as whole IQD or integer USD cents */
  amount: number;
  currency: Currency;
  /** Snapshot of market rate at entry time: IQD per 100 USD (e.g., 150000) */
  exchangeRatePer100: number;
  walletId: string;
  /** Nullable: set only for TRANSFER */
  toWalletId: string | null;
  /** Nullable: destination amount in destination wallet currency (whole IQD or USD cents) */
  toAmount: number | null;
  /** Nullable: category id (null for TRANSFER) */
  categoryId: string | null;
  /** Nullable: linked debt id for partial/full debt repayments */
  debtId: string | null;
  /** Nullable: linked trip/event id (auto-tagged while a trip is active) */
  tripId?: string | null;
  note: string;
  /** Optional base64 data URL for locally stored receipt image */
  receiptDataUrl: string | null;
  /** ISO string of transaction date/time */
  transactionDate: string;
  createdAt: string;
}

export interface Budget {
  id: string;
  /** null means global monthly spending limit */
  categoryId: string | null;
  /** Stored as whole IQD or integer USD cents */
  amountLimit: number;
  currency: Currency;
  period: 'MONTHLY';
  /** YYYY-MM */
  monthYear: string;
  alertThresholdPct: number;
}

export type RecurringFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';

export interface SavingsGoal {
  id: string;
  title: string;
  /** Stored as whole IQD or integer USD cents */
  targetAmount: number;
  /** Stored as whole IQD or integer USD cents */
  currentAmount: number;
  currency: Currency;
  targetDate?: string;
  icon: string;
  colorHex: string;
  createdAt: string;
}

export interface RecurringTransaction {
  id: string;
  title: string;
  type: 'EXPENSE' | 'INCOME';
  /** Stored as whole IQD or integer USD cents */
  amount: number;
  currency: Currency;
  walletId: string;
  categoryId: string | null;
  frequency: RecurringFrequency;
  /** YYYY-MM-DD */
  nextDueDate: string;
  isPaused: boolean;
  createdAt: string;
}

export interface Debt {
  id: string;
  personName: string;
  phone: string | null;
  direction: DebtDirection;
  /** Stored as whole IQD or integer USD cents */
  totalAmount: number;
  /** Stored as whole IQD or integer USD cents */
  paidAmount: number;
  currency: Currency;
  /** ISO date YYYY-MM-DD */
  dueDate: string;
  isInstallment: boolean;
  installmentMonths?: number | null;
  status: DebtStatus;
  note: string;
  createdAt: string;
}

export type TripStatus = 'ACTIVE' | 'COMPLETED';

export interface Trip {
  id: string;
  name: string;
  /** ISO date YYYY-MM-DD */
  startDate: string;
  /** ISO date YYYY-MM-DD; null = single-day / unspecified end */
  endDate: string | null;
  /** Stored as whole IQD or integer USD cents; null = no budget */
  budgetAmount: number | null;
  budgetCurrency: Currency;
  icon: string;
  colorHex: string;
  status: TripStatus;
  isArchived: boolean;
  createdAt: string;
}

export interface ExchangeRateRecord {
  id: string;
  /** Integer IQD per 100 USD (e.g. 150000) */
  iqdPer100Usd: number;
  effectiveDate: string;
  isCurrent: boolean;
}

export interface AppSettingRecord {
  key: string;
  value: string;
}

export interface AppSettings {
  language: Language;
  themeMode: ThemeMode;
  displayCurrency: DisplayCurrency;
  hideBalances: boolean;
  appLockEnabled: boolean;
  appLockPinHash: string;
  numeralStyle: NumeralStyle;
  onboardingComplete: boolean;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  language: 'ckb',
  themeMode: 'system',
  displayCurrency: 'SPLIT',
  hideBalances: false,
  appLockEnabled: false,
  appLockPinHash: '',
  numeralStyle: 'WESTERN',
  onboardingComplete: false,
};

export interface BackupPayload {
  schemaVersion: number;
  exportedAt: string;
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  debts: Debt[];
  savingsGoals?: SavingsGoal[];
  recurringTransactions?: RecurringTransaction[];
  trips?: Trip[];
  exchangeRates: ExchangeRateRecord[];
  appSettings: AppSettings;
}
