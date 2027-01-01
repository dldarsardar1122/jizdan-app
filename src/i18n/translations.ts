import type { Language } from '../domain/types';

export interface Translations {
  appName: string;
  tagline: string;

  // Navigation
  navHome: string;
  navAnalytics: string;
  navPlan: string;
  navSettings: string;
  addTransaction: string;

  // Onboarding
  onboardingTitle: string;
  onboardingSubtitle: string;
  stepOf: string;
  chooseLanguageTitle: string;
  chooseLanguageDesc: string;
  setRateTitle: string;
  setRateDesc: string;
  rateLabel: string;
  startingCashTitle: string;
  startingCashDesc: string;
  cashIqdBalance: string;
  cashUsdBalance: string;
  fibBalance: string;
  next: string;
  back: string;
  startFresh: string;
  loadSampleData: string;

  // Common
  save: string;
  cancel: string;
  delete: string;
  edit: string;
  close: string;
  confirm: string;
  done: string;
  add: string;
  search: string;
  all: string;
  none: string;
  optional: string;
  date: string;
  note: string;
  amount: string;
  currency: string;
  wallet: string;
  category: string;
  status: string;
  today: string;
  yesterday: string;
  loading: string;
  noData: string;
  reset: string;
  apply: string;
  viewAll: string;
  archive: string;
  unarchive: string;
  archived: string;

  // Home Dashboard
  netWorth: string;
  splitView: string;
  allInIqd: string;
  allInUsd: string;
  hideBalances: string;
  showBalances: string;
  privacyModeDesc: string;
  walletsTitle: string;
  marketRateLabel: string;
  tapToEditRate: string;
  thisMonthIncome: string;
  thisMonthExpense: string;
  netCashFlow: string;
  recentTransactions: string;
  noTransactionsYet: string;
  noTransactionsDesc: string;
  logFirstTransaction: string;
  exchangeLabel: string;
  fromWallet: string;
  toWallet: string;
  receivedAmount: string;
  receiptAttached: string;
  confirmDeleteTx: string;
  confirmDeleteTxDesc: string;

  // Transaction Entry Modal
  newTransaction: string;
  editTransaction: string;
  typeExpense: string;
  typeIncome: string;
  typeTransfer: string;
  calculatorHint: string;
  selectCategory: string;
  selectWallet: string;
  selectDestinationWallet: string;
  notePlaceholder: string;
  uploadReceipt: string;
  removeReceipt: string;
  invalidAmountError: string;
  sameWalletError: string;
  missingCategoryError: string;
  missingWalletError: string;
  exchangeRateSnapshot: string;
  saveTransaction: string;
  updateTransaction: string;
  autoConverted: string;
  quickAmounts: string;
  nowLabel: string;

  // Analytics
  analyticsTitle: string;
  timeframeToday: string;
  timeframeWeek: string;
  timeframeMonth: string;
  timeframeYear: string;
  timeframeCustom: string;
  allWallets: string;
  allCurrencies: string;
  recalculateCurrentRate: string;
  historicalRateActive: string;
  currentRateActive: string;
  categoryBreakdown: string;
  incomeVsExpense6M: string;
  topCategories: string;
  avgDailySpend: string;
  momInsightLess: string;
  momInsightMore: string;
  momInsightSame: string;
  momNoPrior: string;
  exportCsv: string;
  exportExcel: string;
  printPdf: string;
  statementTitle: string;
  statementPeriod: string;
  totalIncome: string;
  totalExpense: string;
  txCount: string;
  fromDate: string;
  toDate: string;

  // Plan: Budgets & Debts
  planTitle: string;
  tabBudgets: string;
  tabDebts: string;
  monthlyBudgets: string;
  addBudget: string;
  editBudget: string;
  globalBudgetLabel: string;
  budgetLimit: string;
  spentLabel: string;
  remainingLabel: string;
  overBudgetLabel: string;
  budgetSafe: string;
  budgetWarning: string;
  budgetExceeded: string;
  noBudgetsYet: string;
  noBudgetsDesc: string;
  alertAtPct: string;

  iOweTab: string;
  owedToMeTab: string;
  addDebt: string;
  editDebt: string;
  personName: string;
  phoneNumber: string;
  totalAmount: string;
  paidAmount: string;
  remainingAmount: string;
  dueDate: string;
  isInstallment: string;
  installmentMonths: string;
  recordPayment: string;
  repaymentAmount: string;
  payFull: string;
  debtOpen: string;
  debtPaid: string;
  dueSoon: string;
  overdue: string;
  dueToday: string;
  noDebtsYet: string;
  noDebtsDesc: string;
  repaymentExceedsError: string;
  repaymentLinkedNote: string;

  // Settings
  settingsTitle: string;
  sectionFinance: string;
  sectionPreferences: string;
  sectionSecurityBackup: string;
  exchangeRateManager: string;
  rateHistory: string;
  updateRate: string;
  walletsManager: string;
  addWallet: string;
  editWallet: string;
  walletName: string;
  initialBalance: string;
  colorLabel: string;
  categoriesManager: string;
  addCategory: string;
  editCategory: string;
  nameCkb: string;
  nameAr: string;
  nameEn: string;
  reassignCategoryTitle: string;
  reassignCategoryDesc: string;
  reassignTo: string;
  archiveInstead: string;
  languageLabel: string;
  numeralStyleLabel: string;
  numeralsWestern: string;
  numeralsEastern: string;
  themeLabel: string;
  themeSystem: string;
  themeLight: string;
  themeDark: string;
  appLockLabel: string;
  appLockEnabled: string;
  appLockDisabled: string;
  setPinTitle: string;
  enterPinPrompt: string;
  confirmPinPrompt: string;
  pinMismatchError: string;
  wrongPinError: string;
  unlockApp: string;
  lockNow: string;
  disableLock: string;
  backupRestoreTitle: string;
  backupPassphrase: string;
  backupPassphraseHint: string;
  exportBackup: string;
  importBackup: string;
  backupSuccess: string;
  restoreSuccess: string;
  restoreError: string;
  resetDemoData: string;
  resetDemoConfirm: string;
  offlinePrivacyNote: string;
  iconLabel: string;
  noRateHistory: string;
  deleteCategory: string;
  transactionsAffected: string;
  debtReminderBanner: string;
  budgetAlertBanner: string;
  invalidRateError: string;
  walletNameRequired: string;
  categoryNameRequired: string;
  personNameRequired: string;
  authWelcomeTitle: string;
  authWelcomeSubtitle: string;
  authSignInTab: string;
  authSignUpTab: string;
  authContinueGoogle: string;
  authOrDivider: string;
  authFullName: string;
  authFullNamePlaceholder: string;
  authEmail: string;
  authEmailPlaceholder: string;
  authPassword: string;
  authPasswordPlaceholder: string;
  authSignInBtn: string;
  authSignUpBtn: string;
  authSwitchToSignUp: string;
  authSwitchToSignIn: string;
  authGoogleModalTitle: string;
  authGoogleModalDesc: string;
  authGoogleConfirmBtn: string;
  authErrorNameRequired: string;
  authErrorEmailInvalid: string;
  authErrorPasswordShort: string;
  authErrorEmailExists: string;
  authErrorInvalidCredentials: string;
  authSignOut: string;
  authSignedInAs: string;
  authSectionAccount: string;
  authProviderGoogle: string;
  authProviderEmail: string;
  // Savings Goals
  tabGoals: string;
  newGoal: string;
  editGoal: string;
  goalTitle: string;
  goalTitlePlaceholder: string;
  goalTargetAmount: string;
  goalCurrentSaved: string;
  goalTargetDate: string;
  goalRemaining: string;
  goalCompleted: string;
  goalDepositWithdraw: string;
  goalDeposit: string;
  goalWithdraw: string;
  goalLinkWallet: string;
  goalNoWallet: string;
  goalTitleRequired: string;
  goalEmptyTitle: string;
  goalEmptyDesc: string;
  goalDepositNote: string;
  goalWithdrawNote: string;
  // Recurring Transactions
  tabRecurring: string;
  newRecurring: string;
  editRecurring: string;
  recurringTitle: string;
  recurringTitlePlaceholder: string;
  recurringFrequency: string;
  freqDaily: string;
  freqWeekly: string;
  freqMonthly: string;
  freqYearly: string;
  recurringNextDue: string;
  recurringPause: string;
  recurringResume: string;
  recurringPausedBadge: string;
  recurringDueNow: string;
  recurringLogNow: string;
  recurringLoggedSuccess: string;
  recurringDueBanner: string;
  recurringEmptyTitle: string;
  recurringEmptyDesc: string;
  recurringTitleRequired: string;
  // Trips & Events
  tabTrips: string;
  tripsTitle: string;
  newTrip: string;
  editTrip: string;
  tripName: string;
  tripNamePlaceholder: string;
  tripStartDate: string;
  tripEndDate: string;
  tripBudget: string;
  tripStatusLabel: string;
  tripStatusActive: string;
  tripStatusCompleted: string;
  tripSetActive: string;
  tripMakeCompleted: string;
  tripModeLabel: string;
  tripEmptyTitle: string;
  tripEmptyDesc: string;
  tripTotalSpent: string;
  tripSpentIqd: string;
  tripSpentUsd: string;
  tripUnifiedTotal: string;
  tripBudgetUsed: string;
  tripBudgetRemaining: string;
  tripNoBudget: string;
  tripTransactionsTitle: string;
  tripNoTransactions: string;
  tripLinkExisting: string;
  tripUnlinkTx: string;
  tripSelectLabel: string;
  noTripOption: string;
  confirmDeleteTrip: string;
  confirmDeleteTripDesc: string;
  viewDetails: string;
  // PWA Install
  installAppTitle: string;
  installAppDesc: string;
  installAppButton: string;
  installAppIosHint: string;
  installAppInstalled: string;
  restoreConfirmTitle: string;
  restoreConfirmDesc: string;
  restoreConfirmBtn: string;
  // Smart Search & Filters
  searchTransactionsPlaceholder: string;
  filterToggle: string;
  clearFilters: string;
  matchingTransactionsCount: string;
  noMatchingTransactions: string;
  noMatchingTransactionsDesc: string;
  presetAllTime: string;
  presetLastMonth: string;
  allTypes: string;
  allCategories: string;
  startDate: string;
  endDate: string;
  // Smart Notifications
  notifTitle: string;
  notifEmpty: string;
  notifMarkRead: string;
  notifDismiss: string;
  notifMarkAllRead: string;
  notifBellLabel: string;
  notifDebtOverdue: string;
  notifDebtOverdueOne: string;
  notifDebtToday: string;
  notifDebtSoon: string;
  notifDebtSoonOne: string;
  notifRecurringOverdue: string;
  notifRecurringOverdueOne: string;
  notifRecurringToday: string;
  notifRecurringSoon: string;
  notifRecurringSoonOne: string;
  notifBudgetWarning: string;
  notifBudgetDanger: string;
  notifBrowserToggle: string;
  notifBrowserToggleDesc: string;
  notifBrowserDenied: string;
  notifBrowserUnsupported: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  ckb: {
    appName: 'جزدان',
    tagline: 'بەڕێوەبردنی دارایی دوو دراوی دینار و دۆلار',

    navHome: 'سەرەکی',
    navAnalytics: 'ئامارەکان',
    navPlan: 'پلان',
    navSettings: 'ڕێکخستن',
    addTransaction: 'تۆماری نوێ',

    onboardingTitle: 'بەخێربێیت بۆ جزدان',
    onboardingSubtitle: 'تۆمارکردنی خەرجی، داهات، بودجە و قەرز بەبێ ئینتەرنێت و بە تایبەتمەندی تەواو.',
    stepOf: 'هەنگاوی {current} لە {total}',
    chooseLanguageTitle: 'زمان هەڵبژێرە',
    chooseLanguageDesc: 'دەتوانیت لە هەر کاتێکدا لە ڕێکخستنەکان زمان بگۆڕیت.',
    setRateTitle: 'نرخی دۆلاری ئەمڕۆ دیاری بکە',
    setRateDesc: 'بە شێوازی بازاڕ: ١٠٠ دۆلار بەرامبەر چەند دینارە؟',
    rateLabel: 'نرخی $100 بە دینار',
    startingCashTitle: 'باڵانسی سەرەتایی جزدانەکانت',
    startingCashDesc: 'بڕی پارەی ئێستات بنووسە یان بە داتای نموونەیی دەستپێبکە.',
    cashIqdBalance: 'پارەی نەقد (دینار)',
    cashUsdBalance: 'پارەی نەقد (دۆلار)',
    fibBalance: 'جزدان/بانکی دیجیتاڵی (دینار)',
    next: 'دواتر',
    back: 'گەڕانەوە',
    startFresh: 'دەستپێکردن بە باڵانسەکانم',
    loadSampleData: 'بینین بە داتای نموونەیی',

    save: 'پاشەکەوت',
    cancel: 'هەڵوەشاندنەوە',
    delete: 'سڕینەوە',
    edit: 'دەستکاری',
    close: 'داخستن',
    confirm: 'دڵنیاکردنەوە',
    done: 'تەواو',
    add: 'زیادکردن',
    search: 'گەڕان',
    all: 'هەمووان',
    none: 'هیچ',
    optional: 'ئارەزوومەندانە',
    date: 'بەروار',
    note: 'تێبینی',
    amount: 'بڕ',
    currency: 'دراو',
    wallet: 'جزدان',
    category: 'بەش',
    status: 'دۆخ',
    today: 'ئەمڕۆ',
    yesterday: 'دوێنێ',
    loading: 'بارکردن...',
    noData: 'هیچ داتایەک نییە',
    reset: 'سەرلەنوێ',
    apply: 'جێبەجێکردن',
    viewAll: 'بینینی هەمووان',
    archive: 'ئەرشیف',
    unarchive: 'گەڕاندنەوە',
    archived: 'ئەرشیفکراو',

    netWorth: 'کۆی سامانی گشتی',
    splitView: 'جیاکراوە',
    allInIqd: 'هەموو بە دینار',
    allInUsd: 'هەموو بە دۆلار',
    hideBalances: 'شاردنەوەی بڕەکان',
    showBalances: 'پیشاندانی بڕەکان',
    privacyModeDesc: 'شاردنەوەی هەموو بڕە داراییەکان لەسەر شاشە',
    walletsTitle: 'جزدانەکان',
    marketRateLabel: 'نرخی بازاڕ',
    tapToEditRate: 'گۆڕینی نرخ',
    thisMonthIncome: 'داهاتی ئەم مانگە',
    thisMonthExpense: 'خەرجی ئەم مانگە',
    netCashFlow: 'پوختەی مانگ',
    recentTransactions: 'دوایین مامەڵەکان',
    noTransactionsYet: 'هێشتا هیچ مامەڵەیەک نییە',
    noTransactionsDesc: 'بۆ دەستپێکردن دوگمەی (+) دابگرە و لە ٥ چرکەدا یەکەم خەرجی یان داهات تۆمار بکە.',
    logFirstTransaction: 'یەکەم مامەڵە تۆمار بکە',
    exchangeLabel: 'گۆڕینەوە و گواستنەوە',
    fromWallet: 'لە جزدانی',
    toWallet: 'بۆ جزدانی',
    receivedAmount: 'بڕی وەرگیراو',
    receiptAttached: 'وەسڵ هاوپێچکراوە',
    confirmDeleteTx: 'سڕینەوەی ئەم مامەڵەیە؟',
    confirmDeleteTxDesc: 'کاریگەری ئەم مامەڵەیە لەسەر باڵانسی جزدان (و قەرزی پەیوەستکراو) بە تەواوی پێچەوانە دەبێتەوە.',

    newTransaction: 'تۆماری مامەڵەی نوێ',
    editTransaction: 'دەستکاریکردنی مامەڵە',
    typeExpense: 'خەرجی',
    typeIncome: 'داهات',
    typeTransfer: 'گواستنەوە و گۆڕینەوە',
    calculatorHint: 'دەتوانیت حسابات بکەیت (نموونە: 12500 + 7500)',
    selectCategory: 'بەش هەڵبژێرە',
    selectWallet: 'جزدان هەڵبژێرە',
    selectDestinationWallet: 'جزدانی مەبەست',
    notePlaceholder: 'تێبینییەکی کورت بنووسە...',
    uploadReceipt: 'زیادکردنی وێنەی وەسڵ',
    removeReceipt: 'لابردنی وێنە',
    invalidAmountError: 'تکایە بڕێکی دروستی گەورەتر لە سفر بنووسە.',
    sameWalletError: 'نابێت جزدانی سەرچاوە و مەبەست یەک بن.',
    missingCategoryError: 'تکایە بەشێک هەڵبژێرە.',
    missingWalletError: 'تکایە جزدانێک هەڵبژێرە.',
    exchangeRateSnapshot: 'نرخی تۆمارکراو',
    saveTransaction: 'تۆمارکردن',
    updateTransaction: 'نوێکردنەوە',
    autoConverted: 'هاوتای خۆکار',
    quickAmounts: 'بڕی خێرا',
    nowLabel: 'ئێستا',

    analyticsTitle: 'ئامار و گرافیک',
    timeframeToday: 'ئەمڕۆ',
    timeframeWeek: 'ئەم هەفتەیە',
    timeframeMonth: 'ئەم مانگە',
    timeframeYear: 'ئەم ساڵە',
    timeframeCustom: 'دیاریکراو',
    allWallets: 'هەموو جزدانەکان',
    allCurrencies: 'هەموو دراوەکان',
    recalculateCurrentRate: 'دووبارە هەژمارکردن بە نرخی ئێستا',
    historicalRateActive: 'بە نرخی مێژوویی کاتی تۆمارکردن پیشاندراوە',
    currentRateActive: 'هەمووان بە نرخی ئێستا هەژمارکراون',
    categoryBreakdown: 'دابەشبوونی خەرجی بەپێی بەش',
    incomeVsExpense6M: 'داهات بەرامبەر خەرجی (٦ مانگی ڕابردوو)',
    topCategories: '٣ زۆرترین خەرجییەکان',
    avgDailySpend: 'تێکڕای خەرجی ڕۆژانە',
    momInsightLess: 'لە چاو مانگی پێشوو {pct}% کەمتر خەرجت کردووە',
    momInsightMore: 'لە چاو مانگی پێشوو {pct}% زیاتر خەرجت کردووە',
    momInsightSame: 'خەرجییەکانت هاوتای مانگی پێشوون',
    momNoPrior: 'داتای پێویست بۆ بەراوردی مانگی پێشوو نییە',
    exportCsv: 'داگرتنی CSV',
    exportExcel: 'داگرتنی Excel',
    printPdf: 'چاپ / PDF',
    statementTitle: 'ڕاپۆرتی دارایی',
    statementPeriod: 'ماوە',
    totalIncome: 'کۆی داهات',
    totalExpense: 'کۆی خەرجی',
    txCount: 'ژمارەی مامەڵە',
    fromDate: 'لە بەرواری',
    toDate: 'تا بەرواری',

    planTitle: 'بودجە و قەرز',
    tabBudgets: 'بودجەکان',
    tabDebts: 'قەرز و قیست',
    monthlyBudgets: 'سنووری خەرجی مانگانە',
    addBudget: 'بودجەی نوێ',
    editBudget: 'دەستکاری بودجە',
    globalBudgetLabel: 'بودجەی گشتی مانگانە',
    budgetLimit: 'سنووری بودجە',
    spentLabel: 'خەرجکراو',
    remainingLabel: 'ماوە',
    overBudgetLabel: 'زیادەڕۆیی',
    budgetSafe: 'لە سنووردا',
    budgetWarning: 'نزیکە لە سنوور',
    budgetExceeded: 'سنوور تێپەڕێنرا',
    noBudgetsYet: 'هیچ بودجەیەک دانەنراوە',
    noBudgetsDesc: 'بودجەی مانگانە دابنێ بۆ کۆنترۆڵکردنی خەرجییەکانت.',
    alertAtPct: 'ئاگادارکردنەوە لە ڕێژەی %',

    iOweTab: 'قەرزی لەسەرمە',
    owedToMeTab: 'قەرزی لامە لای خەڵک',
    addDebt: 'قەرزی نوێ',
    editDebt: 'دەستکاری قەرز',
    personName: 'ناوی کەس / شوێن',
    phoneNumber: 'ژمارەی مۆبایل',
    totalAmount: 'بڕی گشتی',
    paidAmount: 'بڕی دراو',
    remainingAmount: 'بڕی ماوە',
    dueDate: 'کاتی دانەوە',
    isInstallment: 'بە شێوەی قیستە',
    installmentMonths: 'ژمارەی مانگەکان',
    recordPayment: 'تۆماری پارەدان',
    repaymentAmount: 'بڕی دانەوە',
    payFull: 'دانەوەی هەمووی',
    debtOpen: 'کراوە',
    debtPaid: 'دراوەتەوە',
    dueSoon: 'نزیکە لە کاتی دانەوە',
    overdue: 'دواکەوتووە',
    dueToday: 'ئەمڕۆ کاتی دانەوەیە',
    noDebtsYet: 'هیچ قەرزێک تۆمار نەکراوە',
    noDebtsDesc: 'قەرز و قیستەکانت تۆمار بکە و بەشێوەی بەش بەش بیاندەرەوە.',
    repaymentExceedsError: 'بڕی دانەوە نابێت لە بڕی ماوە زیاتر بێت.',
    repaymentLinkedNote: 'دانەوەی قەرز',

    settingsTitle: 'ڕێکخستنەکان',
    sectionFinance: 'دارایی و داتا',
    sectionPreferences: 'زمان و ڕووکار',
    sectionSecurityBackup: 'ئاسایش و پاشەکەوت',
    exchangeRateManager: 'بەڕێوەبردنی نرخی دۆلار',
    rateHistory: 'مێژووی نرخەکان',
    updateRate: 'نوێکردنەوەی نرخ',
    walletsManager: 'بەڕێوەبردنی جزدانەکان',
    addWallet: 'جزدانی نوێ',
    editWallet: 'دەستکاری جزدان',
    walletName: 'ناوی جزدان',
    initialBalance: 'باڵانسی سەرەتایی',
    colorLabel: 'ڕەنگ',
    categoriesManager: 'بەڕێوەبردنی بەشەکان',
    addCategory: 'بەشی نوێ',
    editCategory: 'دەستکاری بەش',
    nameCkb: 'ناو بە کوردی',
    nameAr: 'ناو بە عەرەبی',
    nameEn: 'ناو بە ئینگلیزی',
    reassignCategoryTitle: 'گواستنەوەی مامەڵەکان',
    reassignCategoryDesc: 'ئەم بەشە مامەڵەی پەیوەستکراوی هەیە. بەشێکی تر هەڵبژێرە بۆ گواستنەوەیان یان ئەرشیفی بکە.',
    reassignTo: 'گواستنەوە بۆ بەشی',
    archiveInstead: 'تەنها ئەرشیف بکرێت',
    languageLabel: 'زمان',
    numeralStyleLabel: 'شێوازی ژمارەکان',
    numeralsWestern: 'ژمارەی ستاندارد (0-9)',
    numeralsEastern: 'ژمارەی ڕۆژهەڵاتی (٠-٩)',
    themeLabel: 'ڕووکار (Theme)',
    themeSystem: 'سیستەم',
    themeLight: 'ڕووناک',
    themeDark: 'تاریک',
    appLockLabel: 'قفڵی بەرنامە (PIN)',
    appLockEnabled: 'چالاکە',
    appLockDisabled: 'ناچالاکە',
    setPinTitle: 'کۆدی ٤ ژمارەیی دابنێ',
    enterPinPrompt: 'کۆدی چوار ژمارەیی بنووسە',
    confirmPinPrompt: 'کۆدەکە دووبارە بکەرەوە',
    pinMismatchError: 'کۆدەکان یەکسان نین.',
    wrongPinError: 'کۆد هەڵەیە، دووبارە هەوڵبدەرەوە.',
    unlockApp: 'کردنەوە',
    lockNow: 'قفڵکردن ئێستا',
    disableLock: 'لادانی قفڵ',
    backupRestoreTitle: 'پاشەکەوت و گەڕاندنەوە (JSON)',
    backupPassphrase: 'وشەی نهێنی پاشەکەوت',
    backupPassphraseHint: 'بۆ پاراستنی فایلەکە وشەی نهێنی بنووسە (ئارەزوومەندانە)',
    exportBackup: 'داگرتنی فایلی پاشەکەوت',
    importBackup: 'گەڕاندنەوە لە فایل',
    backupSuccess: 'فایلی پاشەکەوت بە سەرکەوتوویی دروستکرا.',
    restoreSuccess: 'هەموو داتاکان بە سەرکەوتوویی گەڕێندرانەوە.',
    restoreError: 'فایلەکە نادروستە یان وشەی نهێنی هەڵەیە.',
    resetDemoData: 'گەڕانەوە بۆ داتای نموونەیی',
    resetDemoConfirm: 'ئایا دڵنیایت؟ هەموو داتاکانی ئێستا بە داتای نموونەیی دەگۆڕدرێن.',
    offlinePrivacyNote: 'هەموو زانیارییە داراییەکانت تەنها لەسەر ئەم ئامێرە پاشەکەوت دەکرێن.',
    iconLabel: 'ئایکۆن',
    noRateHistory: 'هیچ مێژوویەک نییە',
    deleteCategory: 'سڕینەوەی بەش',
    transactionsAffected: '{count} مامەڵە کاریگەریان دەبێت',
    debtReminderBanner: '{count} قەرز نزیکە لە کاتی دانەوە یان دواکەوتووە',
    budgetAlertBanner: '{count} بودجە گەیشتوونەتە ئاستی ئاگادارکردنەوە',
    invalidRateError: 'تکایە نرخێکی دروستی گەورەتر لە سفر بنووسە.',
    walletNameRequired: 'ناوی جزدان پێویستە.',
    categoryNameRequired: 'ناوی بەش پێویستە.',
    personNameRequired: 'ناوی کەس یان شوێن پێویستە.',
    authWelcomeTitle: 'بەخێربێیت بۆ جزدان',
    authWelcomeSubtitle: 'بەڕێوەبردنی دارایی دوو دراو (دینار و دۆلار) بە سادەیی و پارێزراوی',
    authSignInTab: 'چوونەژوورەوە',
    authSignUpTab: 'دروستکردنی هەژمار',
    authContinueGoogle: 'بەردەوامبوون لەگەڵ گووگڵ',
    authOrDivider: 'یان بە ئیمەیڵ',
    authFullName: 'ناوی تەواو',
    authFullNamePlaceholder: 'نموونە: کاروان ئەحمەد',
    authEmail: 'ئیمەیڵ',
    authEmailPlaceholder: 'name@example.com',
    authPassword: 'وشەی نهێنی',
    authPasswordPlaceholder: 'لایەنی کەم ٦ پیت یان ژمارە',
    authSignInBtn: 'چوونەژوورەوە',
    authSignUpBtn: 'دروستکردنی هەژمار',
    authSwitchToSignUp: 'هەژمارت نییە؟ هەژمارێک دروست بکە',
    authSwitchToSignIn: 'پێشتر هەژمارت هەیە؟ بچۆ ژوورەوە',
    authGoogleModalTitle: 'چوونەژوورەوە بە گووگڵ',
    authGoogleModalDesc: 'ناو و ئیمەیڵی گووگڵەکەت پشتڕاست بکەرەوە یان دەستکاری بکە بۆ تاقیکردنەوە.',
    authGoogleConfirmBtn: 'بەردەوامبوون بەم هەژمارە',
    authErrorNameRequired: 'تکایە ناوی تەواو بنووسە.',
    authErrorEmailInvalid: 'تکایە ئیمەیڵێکی دروست بنووسە.',
    authErrorPasswordShort: 'وشەی نهێنی دەبێت لایەنی کەم ٦ پیت بێت.',
    authErrorEmailExists: 'ئەم ئیمەیڵە پێشتر تۆمار کراوە. تکایە بچۆ ژوورەوە.',
    authErrorInvalidCredentials: 'ئیمەیڵ یان وشەی نهێنی هەڵەیە.',
    authSignOut: 'چوونەدەرەوە',
    authSignedInAs: 'چووەتە ژوورەوە وەک',
    authSectionAccount: 'هەژمار',
    authProviderGoogle: 'هەژماری گووگڵ',
    authProviderEmail: 'ئیمەیڵ و وشەی نهێنی',
    tabGoals: 'ئامانجەکان',
    newGoal: 'ئامانجی نوێ',
    editGoal: 'دەستکاریکردنی ئامانج',
    goalTitle: 'ناوی ئامانج',
    goalTitlePlaceholder: 'نموونە: کڕینی لاپتۆپ، گەشت...',
    goalTargetAmount: 'بڕی مەبەست',
    goalCurrentSaved: 'بڕی پاشەکەوتکراوی ئێستا',
    goalTargetDate: 'بەرواری مەبەست',
    goalRemaining: 'ماوە',
    goalCompleted: 'تەواو بوو!',
    goalDepositWithdraw: 'زیادکردن / ڕاکێشان',
    goalDeposit: 'زیادکردن',
    goalWithdraw: 'ڕاکێشان',
    goalLinkWallet: 'بەستنەوە بە جزدانەوە',
    goalNoWallet: 'بەبێ جزدان (تەنها تۆمارکردن)',
    goalTitleRequired: 'ناوی ئامانج پێویستە.',
    goalEmptyTitle: 'هیچ ئامانجێکی پاشەکەوت نییە',
    goalEmptyDesc: 'ئامانجێک دابنێ بۆ پاشەکەوتکردن و بەدواداچوونی پێشکەوتنەکەت.',
    goalDepositNote: 'پاشەکەوت بۆ ئامانج',
    goalWithdrawNote: 'ڕاکێشان لە ئامانج',
    tabRecurring: 'دووبارەبووەکان',
    newRecurring: 'مامەڵەی دووبارەبووی نوێ',
    editRecurring: 'دەستکاریکردنی مامەڵەی دووبارەبوو',
    recurringTitle: 'ناونیشان',
    recurringTitlePlaceholder: 'نموونە: مووچە، کرێ، ئینتەرنێت، مۆلیدە...',
    recurringFrequency: 'ماوەی دووبارەبوونەوە',
    freqDaily: 'ڕۆژانە',
    freqWeekly: 'هەفتانە',
    freqMonthly: 'مانگانە',
    freqYearly: 'ساڵانە',
    recurringNextDue: 'بەرواری داهاتوو',
    recurringPause: 'وەستاندن',
    recurringResume: 'دەستپێکردنەوە',
    recurringPausedBadge: 'وەستاوە',
    recurringDueNow: 'کاتی هاتووە',
    recurringLogNow: 'تۆمارکردن ئێستا',
    recurringLoggedSuccess: 'مامەڵە تۆمارکرا و بەرواری داهاتوو نوێکرایەوە',
    recurringDueBanner: '{count} مامەڵەی دووبارەبوو کاتی تۆمارکردنی هاتووە',
    recurringEmptyTitle: 'هیچ مامەڵەیەکی دووبارەبوو نییە',
    recurringEmptyDesc: 'مووچە، کرێ، یان پسوولە مانگانەکان دابنێ بۆ ئەوەی بە خێرایی تۆماریان بکەیت.',
    recurringTitleRequired: 'ناونیشان پێویستە.',
    tabTrips: 'سەفەر و بۆنەکان',
    tripsTitle: 'سەفەر و بۆنەکان',
    newTrip: 'سەفەر/بۆنەی نوێ',
    editTrip: 'دەستکاریکردنی سەفەر/بۆنە',
    tripName: 'ناو',
    tripNamePlaceholder: 'نموونە: سەفەری ئەستەنبول، کۆتایی هەفتەی دهۆک، جەژن...',
    tripStartDate: 'بەرواری دەستپێک',
    tripEndDate: 'بەرواری کۆتایی (ئارەزوومەندانە)',
    tripBudget: 'بودجە (ئارەزوومەندانە)',
    tripStatusLabel: 'دۆخ',
    tripStatusActive: 'چالاک',
    tripStatusCompleted: 'تەواوبوو',
    tripSetActive: 'چالاککردن وەک دۆخی سەفەر',
    tripMakeCompleted: 'نیشانەکردن وەک تەواوبوو',
    tripModeLabel: 'دۆخی سەفەر',
    tripEmptyTitle: 'هیچ سەفەر یان بۆنەیەک نییە',
    tripEmptyDesc: 'سەفەر و بۆنەکانت دروست بکە بۆ بەدواداچوونی خەرجییەکان.',
    tripTotalSpent: 'کۆی خەرجکراو',
    tripSpentIqd: 'بە دینار',
    tripSpentUsd: 'بە دۆلار',
    tripUnifiedTotal: 'هاوتای گشتی',
    tripBudgetUsed: 'لە بودجە',
    tripBudgetRemaining: 'ماوە لە بودجە',
    tripNoBudget: 'بودجە دانەنراوە',
    tripTransactionsTitle: 'مامەڵە پەیوەندیدارەکان',
    tripNoTransactions: 'هیچ مامەڵەیەک بەم سەفەرەوە نەبەستراوە',
    tripLinkExisting: 'بەستنی مامەڵەی نوێ',
    tripUnlinkTx: 'لابردن لەم سەفەرە',
    tripSelectLabel: 'سەفەر/بۆنە',
    noTripOption: 'بێ سەفەر',
    confirmDeleteTrip: 'سڕینەوەی ئەم سەفەر/بۆنەیە؟',
    confirmDeleteTripDesc: 'ئەم سەفەرە دەسڕدرێتەوە و بەستەری هەموو مامەڵە پەیوەندیدارەکان لادەبرێت.',
    viewDetails: 'بینینی وردەکارییەکان',
    installAppTitle: 'دابەزاندنی بەرنامە (PWA)',
    installAppDesc: 'بەرنامەی جزدان بخەرە سەر شاشەی سەرەکی مۆبایل یان کۆمپیوتەرەکەت بۆ کارکردنی خێرا و بێ ئینتەرنێت.',
    installAppButton: 'دابەزاندنی بەرنامە',
    installAppIosHint: 'لە ئایفۆن/ئایپاد: دوگمەی Share دابگرە و پاشان "Add to Home Screen" هەڵبژێرە.',
    installAppInstalled: 'بەرنامەکە وەک بەرنامەی سەربەخۆ دامەزراوە.',
    restoreConfirmTitle: 'گەڕاندنەوەی داتا لە یەدەگەوە؟',
    restoreConfirmDesc: 'ئاگاداربە: هەموو جزدان، مامەڵە، بودجە، قەرز، ئامانج، و ڕێکخستنەکانی ئێستا بە داتای ناو ئەم فایلە دەگۆڕدرێن.',
    restoreConfirmBtn: 'بەڵێ، بیگەڕێنەرەوە',
    searchTransactionsPlaceholder: 'گەڕان بەدوای تێبینی، بەش، یان بڕی پارە...',
    filterToggle: 'فلتەرەکان',
    clearFilters: 'پاککردنەوەی فلتەرەکان',
    matchingTransactionsCount: '{count} مامەڵە دۆزرایەوە',
    noMatchingTransactions: 'هیچ مامەڵەیەکی گونجاو نەدۆزرایەوە',
    noMatchingTransactionsDesc: 'تکایە وشەی گەڕان یان فلتەرەکان بگۆڕە.',
    presetAllTime: 'هەموو کاتەکان',
    presetLastMonth: 'مانگی ڕابردوو',
    allTypes: 'هەموو جۆرەکان',
    allCategories: 'هەموو بەشەکان',
    startDate: 'لە بەرواری',
    endDate: 'بۆ بەرواری',
    notifTitle: 'یادخەرەوە و ئاگادارکردنەوەکان',
    notifEmpty: 'هیچ ئاگادارکردنەوەیەکی نوێ نییە',
    notifMarkRead: 'وەک خوێندراو',
    notifDismiss: 'لابردن',
    notifMarkAllRead: 'هەمووی وەک خوێندراو',
    notifBellLabel: 'ئاگادارکردنەوەکان',
    notifDebtOverdue: 'قەرزی {name} دواکەوتووە — {days} ڕۆژ',
    notifDebtOverdueOne: 'قەرزی {name} دواکەوتووە — {days} ڕۆژ',
    notifDebtToday: 'قەرزی {name} ئەمڕۆ کاتی دانەوەیەتی',
    notifDebtSoon: 'قەرزی {name} دوای {days} ڕۆژ دەگاتە کاتی دانەوە',
    notifDebtSoonOne: 'قەرزی {name} دوای {days} ڕۆژ دەگاتە کاتی دانەوە',
    notifRecurringOverdue: '{title} دواکەوتووە — {days} ڕۆژ',
    notifRecurringOverdueOne: '{title} دواکەوتووە — {days} ڕۆژ',
    notifRecurringToday: '{title} ئەمڕۆ کاتیەتی',
    notifRecurringSoon: '{title} دوای {days} ڕۆژ کاتی دێت',
    notifRecurringSoonOne: '{title} دوای {days} ڕۆژ کاتی دێت',
    notifBudgetWarning: 'خەرجی {category} گەیشتووەتە {pct}٪ی بودجەی مانگانە',
    notifBudgetDanger: 'خەرجی {category} بودجەی مانگانەی تێپەڕاندووە ({pct}٪)',
    notifBrowserToggle: 'چالاککردنی ئاگادارکردنەوەی وێبگەڕ',
    notifBrowserToggleDesc: 'کاتێک بەرنامەکە دەکەیتەوە، ئاگادارکردنەوەی سیستەم وەربگرە',
    notifBrowserDenied: 'وێبگەڕ ڕێگەی ئاگادارکردنەوەی نەدا',
    notifBrowserUnsupported: 'ئەم وێبگەڕە ئاگادارکردنەوەی سیستەم پشتگیری ناکات',
  },

  ar: {
    appName: 'جزدان',
    tagline: 'إدارة مالية شخصية بالدينار والدولار',

    navHome: 'الرئيسية',
    navAnalytics: 'التقارير',
    navPlan: 'الخطة',
    navSettings: 'الإعدادات',
    addTransaction: 'معاملة جديدة',

    onboardingTitle: 'مرحباً بك في جزدان',
    onboardingSubtitle: 'تتبع المصاريف والدخل والميزانية والديون بدون إنترنت وبخصوصية كاملة.',
    stepOf: 'الخطوة {current} من {total}',
    chooseLanguageTitle: 'اختر اللغة',
    chooseLanguageDesc: 'يمكنك تغيير اللغة في أي وقت من الإعدادات.',
    setRateTitle: 'حدد سعر صرف الدولار اليوم',
    setRateDesc: 'حسب سعر السوق: 100 دولار كم تساوي بالدينار العراقي؟',
    rateLabel: 'سعر $100 بالدينار',
    startingCashTitle: 'الأرصدة الابتدائية للمحافظ',
    startingCashDesc: 'أدخل رصيدك الحالي أو ابدأ ببيانات تجريبية.',
    cashIqdBalance: 'نقدي (دينار)',
    cashUsdBalance: 'نقدي (دولار)',
    fibBalance: 'محفظة رقمية / مصرف (دينار)',
    next: 'التالي',
    back: 'رجوع',
    startFresh: 'ابدأ بأرصدتي',
    loadSampleData: 'استكشاف ببيانات تجريبية',

    save: 'حفظ',
    cancel: 'إلغاء',
    delete: 'حذف',
    edit: 'تعديل',
    close: 'إغلاق',
    confirm: 'تأكيد',
    done: 'تم',
    add: 'إضافة',
    search: 'بحث',
    all: 'الكل',
    none: 'لا يوجد',
    optional: 'اختياري',
    date: 'التاريخ',
    note: 'ملاحظة',
    amount: 'المبلغ',
    currency: 'العملة',
    wallet: 'المحفظة',
    category: 'الفئة',
    status: 'الحالة',
    today: 'اليوم',
    yesterday: 'أمس',
    loading: 'جاري التحميل...',
    noData: 'لا توجد بيانات',
    reset: 'إعادة ضبط',
    apply: 'تطبيق',
    viewAll: 'عرض الكل',
    archive: 'أرشفة',
    unarchive: 'استعادة',
    archived: 'مؤرشف',

    netWorth: 'صافي الرصيد الكلي',
    splitView: 'منفصل',
    allInIqd: 'الكل بالدينار',
    allInUsd: 'الكل بالدولار',
    hideBalances: 'إخفاء الأرصدة',
    showBalances: 'إظهار الأرصدة',
    privacyModeDesc: 'إخفاء جميع المبالغ المالية على الشاشة',
    walletsTitle: 'المحافظ',
    marketRateLabel: 'سعر السوق',
    tapToEditRate: 'تعديل السعر',
    thisMonthIncome: 'دخل هذا الشهر',
    thisMonthExpense: 'مصاريف هذا الشهر',
    netCashFlow: 'الصافي الشهري',
    recentTransactions: 'أحدث المعاملات',
    noTransactionsYet: 'لا توجد معاملات بعد',
    noTransactionsDesc: 'اضغط زر (+) لتسجيل أول مصروف أو دخل خلال 5 ثوانٍ.',
    logFirstTransaction: 'سجل أول معاملة',
    exchangeLabel: 'تحويل وصرف عملة',
    fromWallet: 'من محفظة',
    toWallet: 'إلى محفظة',
    receivedAmount: 'المبلغ المستلم',
    receiptAttached: 'إيصال مرفق',
    confirmDeleteTx: 'حذف هذه المعاملة؟',
    confirmDeleteTxDesc: 'سيتم عكس أثر هذه المعاملة على رصيد المحفظة (والدين المرتبط بها إن وجد).',

    newTransaction: 'إضافة معاملة جديدة',
    editTransaction: 'تعديل المعاملة',
    typeExpense: 'مصروف',
    typeIncome: 'دخل',
    typeTransfer: 'تحويل وصرف',
    calculatorHint: 'يمكنك إجراء الحسابات (مثال: 12500 + 7500)',
    selectCategory: 'اختر الفئة',
    selectWallet: 'اختر المحفظة',
    selectDestinationWallet: 'المحفظة المستلمة',
    notePlaceholder: 'اكتب ملاحظة مختصرة...',
    uploadReceipt: 'إرفاق صورة الإيصال',
    removeReceipt: 'إزالة الصورة',
    invalidAmountError: 'يرجى إدخال مبلغ صحيح أكبر من صفر.',
    sameWalletError: 'لا يمكن التحويل إلى نفس المحفظة.',
    missingCategoryError: 'يرجى اختيار فئة.',
    missingWalletError: 'يرجى اختيار محفظة.',
    exchangeRateSnapshot: 'سعر الصرف المسجل',
    saveTransaction: 'حفظ المعاملة',
    updateTransaction: 'تحديث',
    autoConverted: 'القيمة المحولة تلقائياً',
    quickAmounts: 'مبالغ سريعة',
    nowLabel: 'الآن',

    analyticsTitle: 'التقارير والتحليلات',
    timeframeToday: 'اليوم',
    timeframeWeek: 'هذا الأسبوع',
    timeframeMonth: 'هذا الشهر',
    timeframeYear: 'هذه السنة',
    timeframeCustom: 'مخصص',
    allWallets: 'كل المحافظ',
    allCurrencies: 'كل العملات',
    recalculateCurrentRate: 'إعادة الحساب بالسعر الحالي',
    historicalRateActive: 'محسوب بالسعر التاريخي وقت الإدخال',
    currentRateActive: 'الكل معاد حسابه بسعر السوق الحالي',
    categoryBreakdown: 'توزيع المصاريف حسب الفئة',
    incomeVsExpense6M: 'الدخل مقابل المصاريف (آخر 6 أشهر)',
    topCategories: 'أعلى 3 فئات إنفاقاً',
    avgDailySpend: 'متوسط الإنفاق اليومي',
    momInsightLess: 'أنفقت أقل بنسبة {pct}% مقارنة بالشهر الماضي',
    momInsightMore: 'أنفقت أكثر بنسبة {pct}% مقارنة بالشهر الماضي',
    momInsightSame: 'إنفاقك مماثل للشهر الماضي',
    momNoPrior: 'لا توجد بيانات كافية لمقارنة الشهر الماضي',
    exportCsv: 'تصدير CSV',
    exportExcel: 'تصدير Excel',
    printPdf: 'طباعة / PDF',
    statementTitle: 'كشف حساب مالي',
    statementPeriod: 'الفترة',
    totalIncome: 'إجمالي الدخل',
    totalExpense: 'إجمالي المصاريف',
    txCount: 'عدد المعاملات',
    fromDate: 'من تاريخ',
    toDate: 'إلى تاريخ',

    planTitle: 'الميزانية والديون',
    tabBudgets: 'الميزانيات',
    tabDebts: 'الديون والأقساط',
    monthlyBudgets: 'حدود الإنفاق الشهرية',
    addBudget: 'ميزانية جديدة',
    editBudget: 'تعديل الميزانية',
    globalBudgetLabel: 'الميزانية الشهرية العامة',
    budgetLimit: 'حد الميزانية',
    spentLabel: 'المصروف',
    remainingLabel: 'المتبقي',
    overBudgetLabel: 'تجاوز الحد',
    budgetSafe: 'ضمن الحد',
    budgetWarning: 'قريب من الحد',
    budgetExceeded: 'تجاوز الميزانية',
    noBudgetsYet: 'لا توجد ميزانيات محددة',
    noBudgetsDesc: 'حدد ميزانية شهرية لمراقبة إنفاقك بسهولة.',
    alertAtPct: 'تنبيه عند نسبة %',

    iOweTab: 'ديون عليّ',
    owedToMeTab: 'ديون لي عند الناس',
    addDebt: 'دين جديد',
    editDebt: 'تعديل الدين',
    personName: 'اسم الشخص / الجهة',
    phoneNumber: 'رقم الهاتف',
    totalAmount: 'المبلغ الكلي',
    paidAmount: 'المبلغ المدفوع',
    remainingAmount: 'المتبقي',
    dueDate: 'تاريخ الاستحقاق',
    isInstallment: 'نظام أقساط',
    installmentMonths: 'عدد الأشهر',
    recordPayment: 'تسجيل دفعة',
    repaymentAmount: 'مبلغ الدفعة',
    payFull: 'سداد الكامل',
    debtOpen: 'مفتوح',
    debtPaid: 'مسدد',
    dueSoon: 'قريب الاستحقاق',
    overdue: 'متأخر',
    dueToday: 'مستحق اليوم',
    noDebtsYet: 'لا توجد ديون مسجلة',
    noDebtsDesc: 'سجل ديونك وأقساطك وتابع الدفعات الجزئية بسهولة.',
    repaymentExceedsError: 'مبلغ الدفعة لا يمكن أن يتجاوز المبلغ المتبقي.',
    repaymentLinkedNote: 'دفعة سداد دين',

    settingsTitle: 'الإعدادات',
    sectionFinance: 'المالية والبيانات',
    sectionPreferences: 'اللغة والمظهر',
    sectionSecurityBackup: 'الأمان والنسخ الاحتياطي',
    exchangeRateManager: 'إدارة سعر صرف الدولار',
    rateHistory: 'سجل الأسعار',
    updateRate: 'تحديث السعر',
    walletsManager: 'إدارة المحافظ',
    addWallet: 'محفظة جديدة',
    editWallet: 'تعديل المحفظة',
    walletName: 'اسم المحفظة',
    initialBalance: 'الرصيد الافتتاحي',
    colorLabel: 'اللون',
    categoriesManager: 'إدارة الفئات',
    addCategory: 'فئة جديدة',
    editCategory: 'تعديل الفئة',
    nameCkb: 'الاسم بالكردية',
    nameAr: 'الاسم بالعربية',
    nameEn: 'الاسم بالإنجليزية',
    reassignCategoryTitle: 'نقل المعاملات',
    reassignCategoryDesc: 'تحتوي هذه الفئة على معاملات مرتبطة. اختر فئة بديلة لنقلها أو قم بأرشفتها.',
    reassignTo: 'نقل إلى فئة',
    archiveInstead: 'أرشفة الفئة فقط',
    languageLabel: 'اللغة',
    numeralStyleLabel: 'شكل الأرقام',
    numeralsWestern: 'أرقام قياسية (0-9)',
    numeralsEastern: 'أرقام شرقية (٠-٩)',
    themeLabel: 'المظهر',
    themeSystem: 'النظام',
    themeLight: 'فاتح',
    themeDark: 'داكن',
    appLockLabel: 'قفل التطبيق (PIN)',
    appLockEnabled: 'مفعّل',
    appLockDisabled: 'غير مفعّل',
    setPinTitle: 'تعيين رمز من 4 أرقام',
    enterPinPrompt: 'أدخل رمزاً من 4 أرقام',
    confirmPinPrompt: 'أعد إدخال الرمز للتأكيد',
    pinMismatchError: 'الرمزان غير متطابقين.',
    wrongPinError: 'الرمز غير صحيح، حاول مرة أخرى.',
    unlockApp: 'فتح التطبيق',
    lockNow: 'قفل الآن',
    disableLock: 'إلغاء القفل',
    backupRestoreTitle: 'النسخ الاحتياطي والاستعادة (JSON)',
    backupPassphrase: 'كلمة مرور التشفير',
    backupPassphraseHint: 'أدخل كلمة مرور لتشفير النسخة (اختياري)',
    exportBackup: 'تنزيل النسخة الاحتياطية',
    importBackup: 'استعادة من ملف',
    backupSuccess: 'تم إنشاء النسخة الاحتياطية بنجاح.',
    restoreSuccess: 'تمت استعادة البيانات بنجاح.',
    restoreError: 'الملف غير صالح أو كلمة المرور غير صحيحة.',
    resetDemoData: 'إعادة تحميل البيانات التجريبية',
    resetDemoConfirm: 'هل أنت متأكد؟ سيتم استبدال البيانات الحالية ببيانات تجريبية.',
    offlinePrivacyNote: 'جميع بياناتك المالية محفوظة محلياً على هذا الجهاز فقط.',
    iconLabel: 'الأيقونة',
    noRateHistory: 'لا يوجد سجل أسعار',
    deleteCategory: 'حذف الفئة',
    transactionsAffected: '{count} معاملة ستتأثر',
    debtReminderBanner: '{count} دين قريب الاستحقاق أو متأخر',
    budgetAlertBanner: '{count} ميزانية وصلت لحد التنبيه',
    invalidRateError: 'يرجى إدخال سعر صحيح أكبر من صفر.',
    walletNameRequired: 'اسم المحفظة مطلوب.',
    categoryNameRequired: 'اسم الفئة مطلوب.',
    personNameRequired: 'اسم الشخص أو الجهة مطلوب.',
    authWelcomeTitle: 'مرحباً بك في جزدان',
    authWelcomeSubtitle: 'إدارة مالية ثنائية العملة (الدينار والدولار) ببساطة وأمان',
    authSignInTab: 'تسجيل الدخول',
    authSignUpTab: 'إنشاء حساب',
    authContinueGoogle: 'المتابعة باستخدام Google',
    authOrDivider: 'أو بالبريد الإلكتروني',
    authFullName: 'الاسم الكامل',
    authFullNamePlaceholder: 'مثال: كاروان أحمد',
    authEmail: 'البريد الإلكتروني',
    authEmailPlaceholder: 'name@example.com',
    authPassword: 'كلمة المرور',
    authPasswordPlaceholder: '٦ أحرف على الأقل',
    authSignInBtn: 'تسجيل الدخول',
    authSignUpBtn: 'إنشاء حساب',
    authSwitchToSignUp: 'ليس لديك حساب؟ أنشئ حساباً جديداً',
    authSwitchToSignIn: 'لديك حساب بالفعل؟ سجل الدخول',
    authGoogleModalTitle: 'تسجيل الدخول بحساب Google',
    authGoogleModalDesc: 'أكد أو عدّل اسمك وبريدك الإلكتروني للمتابعة.',
    authGoogleConfirmBtn: 'المتابعة بهذا الحساب',
    authErrorNameRequired: 'يرجى إدخال الاسم الكامل.',
    authErrorEmailInvalid: 'يرجى إدخال بريد إلكتروني صحيح.',
    authErrorPasswordShort: 'يجب أن تتكون كلمة المرور من ٦ أحرف على الأقل.',
    authErrorEmailExists: 'هذا البريد الإلكتروني مسجل مسبقاً. يرجى تسجيل الدخول.',
    authErrorInvalidCredentials: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
    authSignOut: 'تسجيل الخروج',
    authSignedInAs: 'تم تسجيل الدخول باسم',
    authSectionAccount: 'الحساب',
    authProviderGoogle: 'حساب Google',
    authProviderEmail: 'البريد الإلكتروني وكلمة المرور',
    tabGoals: 'الأهداف',
    newGoal: 'هدف ادخار جديد',
    editGoal: 'تعديل الهدف',
    goalTitle: 'عنوان الهدف',
    goalTitlePlaceholder: 'مثال: شراء لابتوب، صندوق طوارئ، سفر...',
    goalTargetAmount: 'المبلغ المستهدف',
    goalCurrentSaved: 'المبلغ المدخر حالياً',
    goalTargetDate: 'التاريخ المستهدف',
    goalRemaining: 'المتبقي',
    goalCompleted: 'مكتمل!',
    goalDepositWithdraw: 'إيداع / سحب',
    goalDeposit: 'إيداع',
    goalWithdraw: 'سحب',
    goalLinkWallet: 'ربط بمحفظة',
    goalNoWallet: 'بدون محفظة (تتبع فقط)',
    goalTitleRequired: 'عنوان الهدف مطلوب.',
    goalEmptyTitle: 'لا توجد أهداف ادخار بعد',
    goalEmptyDesc: 'أنشئ هدفاً للادخار وتابع تقدمك خطوة بخطوة.',
    goalDepositNote: 'إيداع في الهدف',
    goalWithdrawNote: 'سحب من الهدف',
    tabRecurring: 'المتكررة',
    newRecurring: 'معاملة متكررة جديدة',
    editRecurring: 'تعديل المعاملة المتكررة',
    recurringTitle: 'العنوان',
    recurringTitlePlaceholder: 'مثال: الراتب، الإيجار، الإنترنت، المولدة...',
    recurringFrequency: 'التكرار',
    freqDaily: 'يومي',
    freqWeekly: 'أسبوعي',
    freqMonthly: 'شهري',
    freqYearly: 'سنوي',
    recurringNextDue: 'الاستحقاق القادم',
    recurringPause: 'إيقاف مؤقت',
    recurringResume: 'استئناف',
    recurringPausedBadge: 'متوقف',
    recurringDueNow: 'مستحق الآن',
    recurringLogNow: 'تسجيل الآن',
    recurringLoggedSuccess: 'تم تسجيل المعاملة وتحديث الموعد القادم',
    recurringDueBanner: '{count} معاملة متكررة مستحقة للتسجيل',
    recurringEmptyTitle: 'لا توجد معاملات متكررة بعد',
    recurringEmptyDesc: 'جدول الراتب أو الإيجار أو الفواتير الشهرية لتسجيلها بنقرة واحدة.',
    recurringTitleRequired: 'العنوان مطلوب.',
    tabTrips: 'الرحلات والمناسبات',
    tripsTitle: 'الرحلات والمناسبات',
    newTrip: 'رحلة/مناسبة جديدة',
    editTrip: 'تعديل الرحلة/المناسبة',
    tripName: 'الاسم',
    tripNamePlaceholder: 'مثال: رحلة إسطنبول، عطلة دهوك، العيد...',
    tripStartDate: 'تاريخ البدء',
    tripEndDate: 'تاريخ الانتهاء (اختياري)',
    tripBudget: 'الميزانية (اختياري)',
    tripStatusLabel: 'الحالة',
    tripStatusActive: 'نشطة',
    tripStatusCompleted: 'مكتملة',
    tripSetActive: 'تفعيل كوضع الرحلة',
    tripMakeCompleted: 'وضع علامة كمكتملة',
    tripModeLabel: 'وضع الرحلة',
    tripEmptyTitle: 'لا توجد رحلات أو مناسبات بعد',
    tripEmptyDesc: 'أنشئ رحلاتك ومناسباتك لتتبع مصاريفها.',
    tripTotalSpent: 'إجمالي المصروف',
    tripSpentIqd: 'بالدينار',
    tripSpentUsd: 'بالدولار',
    tripUnifiedTotal: 'الإجمالي الموحد',
    tripBudgetUsed: 'من الميزانية',
    tripBudgetRemaining: 'المتبقي من الميزانية',
    tripNoBudget: 'لم تُحدد ميزانية',
    tripTransactionsTitle: 'المعاملات المرتبطة',
    tripNoTransactions: 'لا توجد معاملات مرتبطة بهذه الرحلة',
    tripLinkExisting: 'ربط معاملة موجودة',
    tripUnlinkTx: 'إزالة من هذه الرحلة',
    tripSelectLabel: 'رحلة/مناسبة',
    noTripOption: 'بدون رحلة',
    confirmDeleteTrip: 'حذف هذه الرحلة/المناسبة؟',
    confirmDeleteTripDesc: 'سيتم حذفها وفك ارتباط جميع المعاملات المرتبطة بها.',
    viewDetails: 'عرض التفاصيل',
    installAppTitle: 'تثبيت التطبيق (PWA)',
    installAppDesc: 'أضف جزدان إلى شاشتك الرئيسية للوصول السريع والعمل دون اتصال بالإنترنت.',
    installAppButton: 'تثبيت التطبيق',
    installAppIosHint: 'على iPhone/iPad: اضغط على زر المشاركة ثم اختر "إضافة إلى الشاشة الرئيسية".',
    installAppInstalled: 'التطبيق مثبت ويعمل في الوضع المستقل.',
    restoreConfirmTitle: 'استعادة البيانات من النسخة الاحتياطية؟',
    restoreConfirmDesc: 'تنبيه: سيتم استبدال جميع المحافظ والمعاملات والميزانيات والديون والأهداف والإعدادات الحالية بمحتوى هذا الملف.',
    restoreConfirmBtn: 'نعم، استعادة البيانات',
    searchTransactionsPlaceholder: 'ابحث في الملاحظات أو الفئة أو المبلغ...',
    filterToggle: 'الفلاتر',
    clearFilters: 'مسح الفلاتر',
    matchingTransactionsCount: 'تم العثور على {count} معاملة',
    noMatchingTransactions: 'لم يتم العثور على معاملات مطابقة',
    noMatchingTransactionsDesc: 'جرب تغيير كلمات البحث أو معايير التصفية.',
    presetAllTime: 'كل الأوقات',
    presetLastMonth: 'الشهر الماضي',
    allTypes: 'كل الأنواع',
    allCategories: 'كل الفئات',
    startDate: 'من تاريخ',
    endDate: 'إلى تاريخ',
    notifTitle: 'التنبيهات والتذكيرات الذكية',
    notifEmpty: 'لا توجد إشعارات جديدة',
    notifMarkRead: 'تعليم كمقروء',
    notifDismiss: 'تجاهل',
    notifMarkAllRead: 'تعليم الكل كمقروء',
    notifBellLabel: 'الإشعارات',
    notifDebtOverdue: 'دين {name} متأخر منذ {days} أيام',
    notifDebtOverdueOne: 'دين {name} متأخر منذ {days} يوم',
    notifDebtToday: 'دين {name} مستحق اليوم',
    notifDebtSoon: 'دين {name} يستحق خلال {days} أيام',
    notifDebtSoonOne: 'دين {name} يستحق خلال {days} يوم',
    notifRecurringOverdue: '{title} متأخر منذ {days} أيام',
    notifRecurringOverdueOne: '{title} متأخر منذ {days} يوم',
    notifRecurringToday: '{title} مستحق اليوم',
    notifRecurringSoon: '{title} يستحق خلال {days} أيام',
    notifRecurringSoonOne: '{title} يستحق خلال {days} يوم',
    notifBudgetWarning: 'إنفاق {category} وصل إلى {pct}% من الميزانية الشهرية',
    notifBudgetDanger: 'إنفاق {category} تجاوز الميزانية الشهرية ({pct}%)',
    notifBrowserToggle: 'تفعيل إشعارات المتصفح',
    notifBrowserToggleDesc: 'استلم تنبيهات النظام عند فتح التطبيق',
    notifBrowserDenied: 'تم رفض إذن إشعارات المتصفح',
    notifBrowserUnsupported: 'هذا المتصفح لا يدعم إشعارات النظام',
  },

  en: {
    appName: 'Jizdan',
    tagline: 'Dual-currency personal finance for IQD & USD',

    navHome: 'Home',
    navAnalytics: 'Analytics',
    navPlan: 'Plan',
    navSettings: 'Settings',
    addTransaction: 'Add Entry',

    onboardingTitle: 'Welcome to Jizdan',
    onboardingSubtitle: 'Track expenses, income, budgets, and debts completely offline with total privacy.',
    stepOf: 'Step {current} of {total}',
    chooseLanguageTitle: 'Choose your language',
    chooseLanguageDesc: 'You can switch between Kurdish Sorani, Arabic, and English anytime.',
    setRateTitle: "Set today's dollar rate",
    setRateDesc: 'Local market convention: 100 USD equals how many IQD?',
    rateLabel: '$100 rate in IQD',
    startingCashTitle: 'Starting wallet balances',
    startingCashDesc: 'Enter your current cash balances or explore with sample data.',
    cashIqdBalance: 'Cash IQD Balance',
    cashUsdBalance: 'Cash USD Balance',
    fibBalance: 'Digital / Bank Wallet (IQD)',
    next: 'Next',
    back: 'Back',
    startFresh: 'Start with my balances',
    loadSampleData: 'Explore sample data',

    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    close: 'Close',
    confirm: 'Confirm',
    done: 'Done',
    add: 'Add',
    search: 'Search',
    all: 'All',
    none: 'None',
    optional: 'Optional',
    date: 'Date',
    note: 'Note',
    amount: 'Amount',
    currency: 'Currency',
    wallet: 'Wallet',
    category: 'Category',
    status: 'Status',
    today: 'Today',
    yesterday: 'Yesterday',
    loading: 'Loading...',
    noData: 'No data available',
    reset: 'Reset',
    apply: 'Apply',
    viewAll: 'View All',
    archive: 'Archive',
    unarchive: 'Restore',
    archived: 'Archived',

    netWorth: 'Total Net Worth',
    splitView: 'Split',
    allInIqd: 'All in IQD',
    allInUsd: 'All in USD',
    hideBalances: 'Hide balances',
    showBalances: 'Show balances',
    privacyModeDesc: 'Hide all financial amounts on screen',
    walletsTitle: 'Wallets',
    marketRateLabel: 'Market Rate',
    tapToEditRate: 'Edit rate',
    thisMonthIncome: 'Monthly Income',
    thisMonthExpense: 'Monthly Expense',
    netCashFlow: 'Net Flow',
    recentTransactions: 'Recent Transactions',
    noTransactionsYet: 'No transactions yet',
    noTransactionsDesc: 'Tap the (+) button to log your first expense, income, or exchange in 5 seconds.',
    logFirstTransaction: 'Log first entry',
    exchangeLabel: 'Transfer & Exchange',
    fromWallet: 'From wallet',
    toWallet: 'To wallet',
    receivedAmount: 'Received amount',
    receiptAttached: 'Receipt attached',
    confirmDeleteTx: 'Delete this transaction?',
    confirmDeleteTxDesc: 'Its effect on wallet balances and any linked debt will be accurately reversed.',

    newTransaction: 'New Transaction',
    editTransaction: 'Edit Transaction',
    typeExpense: 'Expense',
    typeIncome: 'Income',
    typeTransfer: 'Transfer / Exchange',
    calculatorHint: 'Supports quick math (e.g. 12500 + 7500)',
    selectCategory: 'Select category',
    selectWallet: 'Select wallet',
    selectDestinationWallet: 'Destination wallet',
    notePlaceholder: 'Add a short note...',
    uploadReceipt: 'Attach receipt photo',
    removeReceipt: 'Remove photo',
    invalidAmountError: 'Please enter a valid amount greater than zero.',
    sameWalletError: 'Source and destination wallets must be different.',
    missingCategoryError: 'Please choose a category.',
    missingWalletError: 'Please choose a wallet.',
    exchangeRateSnapshot: 'Rate snapshot',
    saveTransaction: 'Save Entry',
    updateTransaction: 'Update Entry',
    autoConverted: 'Auto-converted',
    quickAmounts: 'Quick amounts',
    nowLabel: 'Now',

    analyticsTitle: 'Analytics & Insights',
    timeframeToday: 'Today',
    timeframeWeek: 'This Week',
    timeframeMonth: 'This Month',
    timeframeYear: 'This Year',
    timeframeCustom: 'Custom',
    allWallets: 'All Wallets',
    allCurrencies: 'All Currencies',
    recalculateCurrentRate: 'Recalculate at current rate',
    historicalRateActive: 'Using immutable entry-time exchange rates',
    currentRateActive: 'Recalculated at current market rate',
    categoryBreakdown: 'Spending by Category',
    incomeVsExpense6M: 'Income vs Expense (Last 6 Months)',
    topCategories: 'Top 3 Spending Categories',
    avgDailySpend: 'Average Daily Spend',
    momInsightLess: 'You spent {pct}% less compared to last month',
    momInsightMore: 'You spent {pct}% more compared to last month',
    momInsightSame: 'Your spending matches last month',
    momNoPrior: 'Not enough prior-month data for comparison yet',
    exportCsv: 'Export CSV',
    exportExcel: 'Export Excel',
    printPdf: 'Print / PDF',
    statementTitle: 'Financial Statement',
    statementPeriod: 'Period',
    totalIncome: 'Total Income',
    totalExpense: 'Total Expense',
    txCount: 'Transactions',
    fromDate: 'From date',
    toDate: 'To date',

    planTitle: 'Budgets & Debts',
    tabBudgets: 'Budgets',
    tabDebts: 'Debts & Installments',
    monthlyBudgets: 'Monthly Spending Limits',
    addBudget: 'New Budget',
    editBudget: 'Edit Budget',
    globalBudgetLabel: 'Global Monthly Budget',
    budgetLimit: 'Limit',
    spentLabel: 'Spent',
    remainingLabel: 'Remaining',
    overBudgetLabel: 'Over budget',
    budgetSafe: 'On track',
    budgetWarning: 'Near limit',
    budgetExceeded: 'Exceeded',
    noBudgetsYet: 'No budgets set yet',
    noBudgetsDesc: 'Set global or per-category limits to stay on top of your monthly spending.',
    alertAtPct: 'Alert threshold %',

    iOweTab: 'I Owe',
    owedToMeTab: 'Owed to Me',
    addDebt: 'New Debt',
    editDebt: 'Edit Debt',
    personName: 'Person / Business',
    phoneNumber: 'Phone number',
    totalAmount: 'Total amount',
    paidAmount: 'Paid amount',
    remainingAmount: 'Remaining',
    dueDate: 'Due date',
    isInstallment: 'Monthly installment',
    installmentMonths: 'Installment months',
    recordPayment: 'Log Payment',
    repaymentAmount: 'Payment amount',
    payFull: 'Pay Remaining',
    debtOpen: 'Open',
    debtPaid: 'Paid',
    dueSoon: 'Due soon',
    overdue: 'Overdue',
    dueToday: 'Due today',
    noDebtsYet: 'No debts recorded',
    noDebtsDesc: 'Track personal debts and installments with partial repayment history.',
    repaymentExceedsError: 'Payment cannot exceed the remaining balance.',
    repaymentLinkedNote: 'Debt repayment',

    settingsTitle: 'Settings',
    sectionFinance: 'Finance & Data',
    sectionPreferences: 'Language & Appearance',
    sectionSecurityBackup: 'Security & Backup',
    exchangeRateManager: 'Market Exchange Rate',
    rateHistory: 'Rate History',
    updateRate: 'Update Rate',
    walletsManager: 'Wallets Manager',
    addWallet: 'New Wallet',
    editWallet: 'Edit Wallet',
    walletName: 'Wallet name',
    initialBalance: 'Initial balance',
    colorLabel: 'Color',
    categoriesManager: 'Categories Manager',
    addCategory: 'New Category',
    editCategory: 'Edit Category',
    nameCkb: 'Kurdish name',
    nameAr: 'Arabic name',
    nameEn: 'English name',
    reassignCategoryTitle: 'Reassign Transactions',
    reassignCategoryDesc: 'This category is used by existing transactions. Choose another category or archive it instead.',
    reassignTo: 'Reassign to',
    archiveInstead: 'Archive instead',
    languageLabel: 'Language',
    numeralStyleLabel: 'Numeral style',
    numeralsWestern: 'Western (0-9)',
    numeralsEastern: 'Eastern Arabic (٠-٩)',
    themeLabel: 'Theme',
    themeSystem: 'System',
    themeLight: 'Light',
    themeDark: 'Dark',
    appLockLabel: 'App Lock (PIN)',
    appLockEnabled: 'Enabled',
    appLockDisabled: 'Disabled',
    setPinTitle: 'Set 4-Digit PIN',
    enterPinPrompt: 'Enter 4-digit PIN',
    confirmPinPrompt: 'Confirm your PIN',
    pinMismatchError: 'PINs do not match.',
    wrongPinError: 'Incorrect PIN. Try again.',
    unlockApp: 'Unlock',
    lockNow: 'Lock Now',
    disableLock: 'Remove Lock',
    backupRestoreTitle: 'Backup & Restore (JSON)',
    backupPassphrase: 'Encryption passphrase',
    backupPassphraseHint: 'Optional passphrase to encrypt your backup file',
    exportBackup: 'Download Backup',
    importBackup: 'Restore from File',
    backupSuccess: 'Encrypted backup file downloaded.',
    restoreSuccess: 'All records restored successfully.',
    restoreError: 'Invalid backup file or wrong passphrase.',
    resetDemoData: 'Load Sample Data',
    resetDemoConfirm: 'Replace current records with fresh sample Kurdistan/Iraq data?',
    offlinePrivacyNote: 'All financial data stays strictly on this device.',
    iconLabel: 'Icon',
    noRateHistory: 'No rate history yet',
    deleteCategory: 'Delete Category',
    transactionsAffected: '{count} transactions linked',
    debtReminderBanner: '{count} debt(s) due soon or overdue',
    budgetAlertBanner: '{count} budget(s) near or over limit',
    invalidRateError: 'Please enter a valid rate greater than zero.',
    walletNameRequired: 'Wallet name is required.',
    categoryNameRequired: 'Category name is required.',
    personNameRequired: 'Person or business name is required.',
    authWelcomeTitle: 'Welcome to Jizdan',
    authWelcomeSubtitle: 'Simple, secure dual-currency finance (IQD & USD)',
    authSignInTab: 'Sign In',
    authSignUpTab: 'Sign Up',
    authContinueGoogle: 'Continue with Google',
    authOrDivider: 'or with email',
    authFullName: 'Full Name',
    authFullNamePlaceholder: 'e.g. Karwan Ahmad',
    authEmail: 'Email',
    authEmailPlaceholder: 'name@example.com',
    authPassword: 'Password',
    authPasswordPlaceholder: 'At least 6 characters',
    authSignInBtn: 'Sign In',
    authSignUpBtn: 'Create Account',
    authSwitchToSignUp: "Don't have an account? Sign up",
    authSwitchToSignIn: 'Already have an account? Sign in',
    authGoogleModalTitle: 'Continue with Google',
    authGoogleModalDesc: 'Confirm or customize your Google name and email for local testing.',
    authGoogleConfirmBtn: 'Continue with this account',
    authErrorNameRequired: 'Please enter your full name.',
    authErrorEmailInvalid: 'Please enter a valid email address.',
    authErrorPasswordShort: 'Password must be at least 6 characters.',
    authErrorEmailExists: 'An account with this email already exists. Please sign in.',
    authErrorInvalidCredentials: 'Invalid email or password.',
    authSignOut: 'Sign Out',
    authSignedInAs: 'Signed in as',
    authSectionAccount: 'Account',
    authProviderGoogle: 'Google Account',
    authProviderEmail: 'Email & Password',
    tabGoals: 'Goals',
    newGoal: 'New Goal',
    editGoal: 'Edit Goal',
    goalTitle: 'Goal Title',
    goalTitlePlaceholder: 'e.g. Buy a Laptop, Emergency Fund, Travel...',
    goalTargetAmount: 'Target Amount',
    goalCurrentSaved: 'Current Saved',
    goalTargetDate: 'Target Date',
    goalRemaining: 'Remaining',
    goalCompleted: 'Completed!',
    goalDepositWithdraw: 'Deposit / Withdraw',
    goalDeposit: 'Deposit',
    goalWithdraw: 'Withdraw',
    goalLinkWallet: 'Link to Wallet',
    goalNoWallet: 'No wallet (track only)',
    goalTitleRequired: 'Goal title is required.',
    goalEmptyTitle: 'No savings goals yet',
    goalEmptyDesc: 'Create a savings goal and track your progress toward it.',
    goalDepositNote: 'Savings deposit',
    goalWithdrawNote: 'Savings withdrawal',
    tabRecurring: 'Recurring',
    newRecurring: 'New Recurring',
    editRecurring: 'Edit Recurring',
    recurringTitle: 'Title',
    recurringTitlePlaceholder: 'e.g. Monthly Salary, Rent, Internet, Generator...',
    recurringFrequency: 'Frequency',
    freqDaily: 'Daily',
    freqWeekly: 'Weekly',
    freqMonthly: 'Monthly',
    freqYearly: 'Yearly',
    recurringNextDue: 'Next Due',
    recurringPause: 'Pause',
    recurringResume: 'Resume',
    recurringPausedBadge: 'Paused',
    recurringDueNow: 'Due now',
    recurringLogNow: 'Log Now',
    recurringLoggedSuccess: 'Transaction logged and next due date updated',
    recurringDueBanner: '{count} recurring transaction(s) due to log',
    recurringEmptyTitle: 'No recurring transactions yet',
    recurringEmptyDesc: 'Schedule salary, rent, or monthly bills and log them in one click when due.',
    recurringTitleRequired: 'Title is required.',
    tabTrips: 'Trips & Events',
    tripsTitle: 'Trips & Events',
    newTrip: 'New Trip/Event',
    editTrip: 'Edit Trip/Event',
    tripName: 'Name',
    tripNamePlaceholder: 'e.g. Istanbul Trip, Duhok Weekend, Eid...',
    tripStartDate: 'Start date',
    tripEndDate: 'End date (optional)',
    tripBudget: 'Budget (optional)',
    tripStatusLabel: 'Status',
    tripStatusActive: 'Active',
    tripStatusCompleted: 'Completed',
    tripSetActive: 'Set as active trip',
    tripMakeCompleted: 'Mark as completed',
    tripModeLabel: 'Trip Mode',
    tripEmptyTitle: 'No trips or events yet',
    tripEmptyDesc: 'Create trips and events (like Istanbul or Eid) to track their spending.',
    tripTotalSpent: 'Total spent',
    tripSpentIqd: 'in IQD',
    tripSpentUsd: 'in USD',
    tripUnifiedTotal: 'Unified total',
    tripBudgetUsed: 'of budget',
    tripBudgetRemaining: 'budget remaining',
    tripNoBudget: 'No budget set',
    tripTransactionsTitle: 'Linked transactions',
    tripNoTransactions: 'No transactions linked to this trip yet',
    tripLinkExisting: 'Link existing transaction',
    tripUnlinkTx: 'Remove from trip',
    tripSelectLabel: 'Trip/Event',
    noTripOption: 'No trip',
    confirmDeleteTrip: 'Delete this trip/event?',
    confirmDeleteTripDesc: 'The trip will be deleted and all linked transactions will be unlinked.',
    viewDetails: 'View details',
    installAppTitle: 'Install App (PWA)',
    installAppDesc: 'Add Jizdan to your home screen for instant launch and full offline access.',
    installAppButton: 'Install App',
    installAppIosHint: 'On iPhone/iPad: tap Share, then select "Add to Home Screen".',
    installAppInstalled: 'App is already installed in standalone mode.',
    restoreConfirmTitle: 'Restore Data from Backup?',
    restoreConfirmDesc: 'Warning: This will replace all current wallets, transactions, budgets, debts, savings goals, recurring items, and settings with the contents of this backup file.',
    restoreConfirmBtn: 'Yes, Restore Data',
    searchTransactionsPlaceholder: 'Search by note, category, or amount...',
    filterToggle: 'Filters',
    clearFilters: 'Clear Filters',
    matchingTransactionsCount: '{count} matching',
    noMatchingTransactions: 'No matching transactions found',
    noMatchingTransactionsDesc: 'Try adjusting your search term or filter criteria.',
    presetAllTime: 'All Time',
    presetLastMonth: 'Last Month',
    allTypes: 'All Types',
    allCategories: 'All Categories',
    startDate: 'From',
    endDate: 'To',
    notifTitle: 'Smart Notifications & Reminders',
    notifEmpty: 'No new notifications',
    notifMarkRead: 'Mark as read',
    notifDismiss: 'Dismiss',
    notifMarkAllRead: 'Mark all as read',
    notifBellLabel: 'Notifications',
    notifDebtOverdue: '{name} is overdue by {days} days',
    notifDebtOverdueOne: '{name} is overdue by {days} day',
    notifDebtToday: '{name} is due today',
    notifDebtSoon: '{name} is due in {days} days',
    notifDebtSoonOne: '{name} is due in {days} day',
    notifRecurringOverdue: '{title} is overdue by {days} days',
    notifRecurringOverdueOne: '{title} is overdue by {days} day',
    notifRecurringToday: '{title} is due today',
    notifRecurringSoon: '{title} is due in {days} days',
    notifRecurringSoonOne: '{title} is due in {days} day',
    notifBudgetWarning: '{category} spending reached {pct}% of its monthly budget',
    notifBudgetDanger: '{category} spending exceeded its monthly budget ({pct}%)',
    notifBrowserToggle: 'Enable Browser Notifications',
    notifBrowserToggleDesc: 'Receive system alerts when you open the app',
    notifBrowserDenied: 'Browser notification permission was denied',
    notifBrowserUnsupported: 'This browser does not support system notifications',
  },
};

export function isRtlLanguage(lang: Language): boolean {
  return lang === 'ckb' || lang === 'ar';
}

export function interpolate(
  template: string,
  params: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (_, key) => String(params[key] ?? ''));
}

export function getCategoryName(
  category: { nameCkb: string; nameAr: string; nameEn: string } | undefined | null,
  lang: Language
): string {
  if (!category) return '';
  if (lang === 'ckb') return category.nameCkb || category.nameEn;
  if (lang === 'ar') return category.nameAr || category.nameEn;
  return category.nameEn;
}

type LocalizedTriple = { ckb: string; ar: string; en: string };

const DEFAULT_WALLET_LABELS: LocalizedTriple[] = [
  { ckb: 'پارەی نەقد - دینار', ar: 'نقدي - دينار', en: 'Cash IQD' },
  { ckb: 'پارەی نەقد - دۆلار', ar: 'نقدي - دولار', en: 'Cash USD' },
  { ckb: 'FIB بانکی دیجیتاڵی', ar: 'FIB محفظة رقمية', en: 'FIB Digital Wallet' },
];

const SAMPLE_TRANSACTION_NOTES: LocalizedTriple[] = [
  { ckb: 'مووچەی مانگانە', ar: 'الراتب الشهري', en: 'Monthly Salary' },
  { ckb: 'پرۆژەی دیزاین', ar: 'مشروع تصميم', en: 'UI Design project' },
  { ckb: 'گۆڕینەوەی ١٠٠ دۆلار بۆ دینار', ar: 'تصريف 100 دولار إلى دينار', en: 'Exchange $100 to IQD' },
  { ckb: 'کرێی شوقە', ar: 'إيجار الشقة', en: 'Apartment rent' },
  { ckb: 'پێداویستی ماڵەوە', ar: 'مسواگ العائلة', en: 'Family Market groceries' },
  { ckb: 'مۆلیدەی گەڕەک (٤ ئەمپێر)', ar: 'اشتراك المولدة الأهلية', en: 'Neighborhood generator (4A)' },
  { ckb: 'بەنزین بۆ ئۆتۆمبێل', ar: 'تعبئة بنزين', en: 'Fuel refill' },
  { ckb: 'قاوە و نانی بەیانی', ar: 'قهوة وفطور', en: 'Coffee & breakfast' },
  { ckb: 'ئینتەرنێتی مانگانە', ar: 'اشتراك الإنترنت الشهري', en: 'Fiber internet monthly' },
  { ckb: 'مووچە', ar: 'الراتب', en: 'Salary' },
  { ckb: 'کرێی شوقە', ar: 'الإيجار', en: 'Rent' },
  { ckb: 'مارکێت', ar: 'مسواگ', en: 'Groceries' },
  { ckb: 'چێشتخانە', ar: 'مطاعم', en: 'Restaurants' },
  { ckb: 'کرێ و پسوولەکان', ar: 'الإيجار والفواتير', en: 'Rent & bills' },
  { ckb: 'داهاتی دوکان', ar: 'دخل المتجر', en: 'Business income' },
  { ckb: 'بازاڕکردنی وەرزی', ar: 'تسوق موسمي', en: 'Seasonal shopping' },
  { ckb: 'پێداویستی ماڵ', ar: 'مشتريات المنزل', en: 'Household supplies' },
  { ckb: 'خەرجی خێزان', ar: 'مصاريف العائلة', en: 'Family expenses' },
];

const SAMPLE_DEBT_NAMES: LocalizedTriple[] = [
  { ckb: 'پێشانگای سەردار (قیست)', ar: 'معرض سردار (قسط)', en: 'Sardar Motors (Installment)' },
  { ckb: 'دەرمانخانەی هێمن', ar: 'صيدلية هێمن', en: 'Hemn Pharmacy' },
  { ckb: 'کاروان ئازاد', ar: 'كاروان آزاد', en: 'Karwan Azad' },
];

const SAMPLE_DEBT_NOTES: LocalizedTriple[] = [
  { ckb: 'قیستی مانگانەی ٢٠٠ دۆلار', ar: 'قسط شهري 200 دولار', en: 'Monthly $200 installment' },
  { ckb: 'قەرزی کاتی', ar: 'سلفة قصيرة', en: 'Short-term loan' },
];

function resolveLocalizedText(
  raw: string | undefined | null,
  table: LocalizedTriple[],
  lang: Language
): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  const match = table.find(
    (entry) => entry.ckb === trimmed || entry.ar === trimmed || entry.en === trimmed
  );
  return match ? match[lang] : raw;
}

export function getWalletName(
  wallet: { name: string } | undefined | null,
  lang: Language
): string {
  return resolveLocalizedText(wallet?.name, DEFAULT_WALLET_LABELS, lang);
}

export function getDebtPersonName(
  debt: { personName: string } | undefined | null,
  lang: Language
): string {
  return resolveLocalizedText(debt?.personName, SAMPLE_DEBT_NAMES, lang);
}

export function getDebtNote(
  debt: { note: string } | undefined | null,
  lang: Language
): string {
  return resolveLocalizedText(debt?.note, SAMPLE_DEBT_NOTES, lang);
}

export function getTransactionNote(
  tx: { note: string } | undefined | null,
  lang: Language
): string {
  if (!tx?.note) return '';
  const direct = resolveLocalizedText(tx.note, SAMPLE_TRANSACTION_NOTES, lang);
  if (direct !== tx.note) return direct;

  // Also translate auto-generated debt repayment notes: "<repaymentLinkedNote>: <personName>"
  const prefixes = [
    TRANSLATIONS.ckb.repaymentLinkedNote,
    TRANSLATIONS.ar.repaymentLinkedNote,
    TRANSLATIONS.en.repaymentLinkedNote,
  ];
  for (const prefix of prefixes) {
    const token = `${prefix}: `;
    if (tx.note.startsWith(token)) {
      const person = tx.note.slice(token.length);
      return `${TRANSLATIONS[lang].repaymentLinkedNote}: ${resolveLocalizedText(person, SAMPLE_DEBT_NAMES, lang)}`;
    }
  }
  return tx.note;
}
