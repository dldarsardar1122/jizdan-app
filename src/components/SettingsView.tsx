import { useRef, useState } from 'react';
import {
  Archive,
  Bell,
  Download,
  Eye,
  Lock,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Smartphone,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  buildBackupPayload,
  createId,
  restoreBackupPayload,
  validateBackupPayload,
} from '../data/db';
import {
  formatExchangeRate,
  formatMoney,
  parseAmountToStored,
  storedToInputString,
} from '../domain/currency';
import type {
  BackupPayload,
  Category,
  CategoryType,
  Currency,
  Language,
  NumeralStyle,
  ThemeMode,
  Wallet,
} from '../domain/types';
import { getCategoryName, getWalletName, interpolate } from '../i18n/translations';
import { decryptBackupJson, encryptBackupJson, hashPin } from '../utils/crypto';
import { downloadTextFile } from '../utils/export';
import {
  requestBrowserNotificationPermission,
  setBrowserNotificationsEnabled,
  useNotificationState,
} from '../utils/notificationStore';
import { usePwaInstall } from '../utils/pwa';
import {
  CATEGORY_ICON_CHOICES,
  COLOR_SWATCHES,
  DynamicIcon,
  WALLET_ICON_CHOICES,
} from '../utils/icons';

interface SettingsViewProps {
  onOpenRateModal: () => void;
}

export function SettingsView({ onOpenRateModal }: SettingsViewProps) {
  const {
    wallets,
    categories,
    transactions,
    currentRatePer100,
    settings,
    authUser,
    updateSetting,
    lockNow,
    signOut,
    saveWallet,
    saveCategory,
    reassignAndDeleteCategory,
    loadDemoDataset,
    refresh,
    notify,
    t,
  } = useApp();

  const { canPromptInstall, isInstalled, isIos, promptInstall } = usePwaInstall();
  const browserNotificationsEnabled = useNotificationState().browserEnabled;
  const [browserNote, setBrowserNote] = useState('');

  // Wallet Modal
  const [walletModal, setWalletModal] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  const [wName, setWName] = useState('');
  const [wCurrency, setWCurrency] = useState<Currency>('IQD');
  const [wInitBalance, setWInitBalance] = useState('0');
  const [wIcon, setWIcon] = useState('Banknote');
  const [wColor, setWColor] = useState('#0F9D7A');
  const [wError, setWError] = useState('');

  // Category Modal
  const [catModal, setCatModal] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catType, setCatType] = useState<CategoryType>('EXPENSE');
  const [cNameCkb, setCNameCkb] = useState('');
  const [cNameAr, setCNameAr] = useState('');
  const [cNameEn, setCNameEn] = useState('');
  const [cIcon, setCIcon] = useState('ShoppingCart');
  const [cColor, setCColor] = useState('#10B981');
  const [cError, setCError] = useState('');

  // Safe Category Reassignment Dialog
  const [deletingCat, setDeletingCat] = useState<{ cat: Category; count: number } | null>(null);
  const [reassignTargetId, setReassignTargetId] = useState('');

  // PIN Setup Dialog
  const [pinModal, setPinModal] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [pinError, setPinError] = useState('');

  // Backup passphrase
  const [passphrase, setPassphrase] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset & restore confirmations
  const [confirmDemoReset, setConfirmDemoReset] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<BackupPayload | null>(null);

  const openAddWallet = () => {
    setEditingWallet(null);
    setWName('');
    setWCurrency('IQD');
    setWInitBalance('0');
    setWIcon('Wallet');
    setWColor('#0F9D7A');
    setWError('');
    setWalletModal(true);
  };

  const openEditWallet = (w: Wallet) => {
    setEditingWallet(w);
    setWName(getWalletName(w, settings.language));
    setWCurrency(w.currency);
    setWInitBalance(storedToInputString(w.initialBalance, w.currency));
    setWIcon(w.icon);
    setWColor(w.colorHex);
    setWError('');
    setWalletModal(true);
  };

  const submitWallet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wName.trim()) {
      setWError(t.walletNameRequired);
      return;
    }
    const initBal = parseAmountToStored(wInitBalance || '0', wCurrency) ?? 0;
    const diff = editingWallet ? initBal - editingWallet.initialBalance : initBal;
    await saveWallet({
      id: editingWallet?.id ?? createId('w'),
      name: wName.trim(),
      currency: wCurrency,
      initialBalance: initBal,
      currentBalance: editingWallet ? editingWallet.currentBalance + diff : initBal,
      icon: wIcon,
      colorHex: wColor,
      isArchived: editingWallet?.isArchived ?? false,
      createdAt: editingWallet?.createdAt ?? new Date().toISOString(),
    });
    notify(t.save);
    setWalletModal(false);
  };

  const openAddCategory = (type: CategoryType) => {
    setEditingCat(null);
    setCatType(type);
    setCNameCkb('');
    setCNameAr('');
    setCNameEn('');
    setCIcon('ShoppingCart');
    setCColor('#10B981');
    setCError('');
    setCatModal(true);
  };

  const openEditCategory = (cat: Category) => {
    setEditingCat(cat);
    setCatType(cat.type);
    setCNameCkb(cat.nameCkb);
    setCNameAr(cat.nameAr);
    setCNameEn(cat.nameEn);
    setCIcon(cat.icon);
    setCColor(cat.colorHex);
    setCError('');
    setCatModal(true);
  };

  const submitCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cNameCkb.trim() && !cNameEn.trim() && !cNameAr.trim()) {
      setCError(t.categoryNameRequired);
      return;
    }
    await saveCategory({
      id: editingCat?.id ?? createId('cat'),
      nameCkb: cNameCkb.trim() || cNameEn.trim() || cNameAr.trim(),
      nameAr: cNameAr.trim() || cNameCkb.trim() || cNameEn.trim(),
      nameEn: cNameEn.trim() || cNameCkb.trim() || cNameAr.trim(),
      type: catType,
      icon: cIcon,
      colorHex: cColor,
      isDefault: editingCat?.isDefault ?? false,
      sortOrder: editingCat?.sortOrder ?? categories.length + 1,
      isArchived: editingCat?.isArchived ?? false,
    });
    notify(t.save);
    setCatModal(false);
  };

  const handleRequestDeleteCategory = (cat: Category) => {
    const count = transactions.filter((tx) => tx.categoryId === cat.id).length;
    const fallback = categories.find((c) => c.type === cat.type && c.id !== cat.id && !c.isArchived);
    setReassignTargetId(fallback?.id ?? '');
    setDeletingCat({ cat, count });
  };

  const confirmReassignDelete = async () => {
    if (!deletingCat) return;
    if (deletingCat.count > 0 && reassignTargetId) {
      await reassignAndDeleteCategory(deletingCat.cat.id, reassignTargetId);
    } else if (reassignTargetId) {
      await reassignAndDeleteCategory(deletingCat.cat.id, reassignTargetId);
    } else {
      await saveCategory({ ...deletingCat.cat, isArchived: true });
    }
    notify(t.delete);
    setDeletingCat(null);
  };

  const submitPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(pinInput) || pinInput !== pinConfirm) {
      setPinError(t.pinMismatchError);
      return;
    }
    const hash = await hashPin(pinInput);
    await updateSetting('appLockPinHash', hash);
    await updateSetting('appLockEnabled', true);
    setPinInput('');
    setPinConfirm('');
    setPinError('');
    setPinModal(false);
    notify(t.appLockEnabled);
  };

  const disablePin = async () => {
    await updateSetting('appLockEnabled', false);
    await updateSetting('appLockPinHash', '');
    notify(t.appLockDisabled);
  };

  const handleExportBackup = async () => {
    const payload = await buildBackupPayload();
    const json = JSON.stringify(payload, null, 2);
    const out = passphrase.trim()
      ? await encryptBackupJson(json, passphrase.trim())
      : json;
    const dateTag = new Date().toISOString().slice(0, 10);
    downloadTextFile(
      passphrase.trim() ? `jizdan-backup-encrypted-${dateTag}.json` : `jizdan-backup-${dateTag}.json`,
      out,
      'application/json'
    );
    notify(t.backupSuccess);
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const decrypted = await decryptBackupJson(text, passphrase.trim());
      const parsed = JSON.parse(decrypted) as unknown;
      if (!validateBackupPayload(parsed)) {
        notify(t.restoreError, 'error');
        return;
      }
      setPendingRestore(parsed);
    } catch {
      notify(t.restoreError, 'error');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const confirmRestoreBackup = async () => {
    if (!pendingRestore) return;
    try {
      await restoreBackupPayload(pendingRestore);
      await refresh();
      setPendingRestore(null);
      notify(t.restoreSuccess);
    } catch {
      setPendingRestore(null);
      notify(t.restoreError, 'error');
    }
  };

  const handleResetDemo = async () => {
    await loadDemoDataset(settings.language, currentRatePer100);
    setConfirmDemoReset(false);
    notify(t.resetDemoData);
  };

  return (
    <div className="space-y-6 pb-8">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
        {t.settingsTitle}
      </h1>

      {/* 0. Account */}
      {authUser && (
        <section className="bg-white dark:bg-[#11151B] rounded-3xl border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-[#0F9D7A]/15 text-[#0F9D7A] flex items-center justify-center shrink-0">
                <User className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {t.authSectionAccount} ·{' '}
                  {authUser.provider === 'google' ? t.authProviderGoogle : t.authProviderEmail}
                </p>
                <p className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                  {authUser.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate" dir="ltr">
                  {authUser.email}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={signOut}
              className="min-h-[42px] px-4 rounded-xl border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 text-xs font-semibold flex items-center justify-center gap-2 transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>{t.authSignOut}</span>
            </button>
          </div>
        </section>
      )}

      {/* Install App (PWA) */}
      {(isInstalled || canPromptInstall || isIos) && (
        <section className="bg-white dark:bg-[#11151B] rounded-3xl border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-[#0F9D7A]/15 text-[#0F9D7A] flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {t.installAppTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {isInstalled
                    ? t.installAppInstalled
                    : isIos && !canPromptInstall
                      ? t.installAppIosHint
                      : t.installAppDesc}
                </p>
              </div>
            </div>
            {!isInstalled && canPromptInstall && (
              <button
                type="button"
                onClick={promptInstall}
                className="min-h-[40px] px-4 rounded-xl bg-[#0F9D7A] hover:bg-[#0C8466] text-white text-xs font-semibold flex items-center justify-center gap-2 shrink-0 transition-colors"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>{t.installAppButton}</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* 1. Preferences */}
      <section className="bg-white dark:bg-[#11151B] rounded-3xl border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 space-y-5">
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          {t.sectionPreferences}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Language */}
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              {t.languageLabel}
            </p>
            <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
              {(
                [
                  { id: 'ckb', label: 'کوردی' },
                  { id: 'ar', label: 'عربي' },
                  { id: 'en', label: 'English' },
                ] as Array<{ id: Language; label: string }>
              ).map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => updateSetting('language', lang.id)}
                  className={`flex-1 min-h-[36px] px-2.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                    settings.language === lang.id
                      ? 'bg-white dark:bg-[#11151B] text-[#0F9D7A] shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>

          {/* Numeral Style */}
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              {t.numeralStyleLabel}
            </p>
            <div className="flex gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
              {(
                [
                  { id: 'WESTERN', label: '0-9' },
                  { id: 'EASTERN', label: '٠-٩' },
                ] as Array<{ id: NumeralStyle; label: string }>
              ).map((ns) => (
                <button
                  key={ns.id}
                  type="button"
                  onClick={() => updateSetting('numeralStyle', ns.id)}
                  className={`flex-1 min-h-[36px] px-2.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                    settings.numeralStyle === ns.id
                      ? 'bg-white dark:bg-[#11151B] text-[#0F9D7A] shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {ns.label}
                </button>
              ))}
            </div>
          </div>

          {/* Theme */}
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              {t.themeLabel}
            </p>
            <div className="flex gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
              {(
                [
                  { id: 'system', label: t.themeSystem },
                  { id: 'light', label: t.themeLight },
                  { id: 'dark', label: t.themeDark },
                ] as Array<{ id: ThemeMode; label: string }>
              ).map((th) => (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => updateSetting('themeMode', th.id)}
                  className={`flex-1 min-h-[36px] px-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                    settings.themeMode === th.id
                      ? 'bg-white dark:bg-[#11151B] text-[#0F9D7A] shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {th.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300 shrink-0">
              <Bell className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.notifBrowserToggle}
              </p>
              <p className="text-xs text-slate-500">
                {browserNote || t.notifBrowserToggleDesc}
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={browserNotificationsEnabled}
            aria-label={t.notifBrowserToggle}
            onClick={async () => {
              setBrowserNote('');
              if (browserNotificationsEnabled) {
                setBrowserNotificationsEnabled(false);
                return;
              }
              const result = await requestBrowserNotificationPermission();
              if (result === 'granted') {
                setBrowserNotificationsEnabled(true);
                return;
              }
              const message =
                result === 'unsupported' ? t.notifBrowserUnsupported : t.notifBrowserDenied;
              setBrowserNote(message);
              notify(message, 'error');
            }}
            className={`relative w-11 h-6 rounded-full shrink-0 transition-colors ${
              browserNotificationsEnabled ? 'bg-[#0F9D7A]' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-all ${
                browserNotificationsEnabled ? 'start-5' : 'start-0.5'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300 shrink-0">
              <Eye className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.hideBalances}
              </p>
              <p className="text-xs text-slate-500">{t.privacyModeDesc}</p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.hideBalances}
            aria-label={settings.hideBalances ? t.showBalances : t.hideBalances}
            onClick={() => updateSetting('hideBalances', !settings.hideBalances)}
            className={`relative w-11 h-6 rounded-full shrink-0 transition-colors ${
              settings.hideBalances ? 'bg-[#0F9D7A]' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-all ${
                settings.hideBalances ? 'start-5' : 'start-0.5'
              }`}
            />
          </button>
        </div>
      </section>

      {/* 2. Exchange Rate & Wallets */}
      <section className="bg-white dark:bg-[#11151B] rounded-3xl border border-slate-200/80 dark:border-slate-800/80 overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t.exchangeRateManager}
            </h2>
            <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5" dir="ltr">
              {formatExchangeRate(currentRatePer100, settings.language, settings.numeralStyle)}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenRateModal}
            className="min-h-[38px] px-3.5 rounded-xl bg-[#0F9D7A] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.updateRate}</span>
          </button>
        </div>

        <div className="px-5 sm:px-6 py-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t.walletsManager}
            </h3>
            <button
              type="button"
              onClick={openAddWallet}
              className="text-xs font-semibold text-[#0F9D7A] hover:underline inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.addWallet}</span>
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {wallets.map((w) => (
              <div key={w.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: w.colorHex }}
                  >
                    <DynamicIcon name={w.icon} className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {getWalletName(w, settings.language)} {w.isArchived ? `(${t.archived})` : ''}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums" dir="ltr">
                      {formatMoney(w.currentBalance, w.currency, {
                        language: settings.language,
                        numeralStyle: settings.numeralStyle,
                        hide: settings.hideBalances,
                      })}{' '}
                      · {w.currency}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={`${t.edit} ${getWalletName(w, settings.language)}`}
                    onClick={() => openEditWallet(w)}
                    className="min-w-[34px] min-h-[34px] rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`${w.isArchived ? t.unarchive : t.archive} ${getWalletName(w, settings.language)}`}
                    onClick={() => saveWallet({ ...w, isArchived: !w.isArchived })}
                    className="min-w-[34px] min-h-[34px] rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {w.isArchived ? (
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Categories Manager */}
      <section className="bg-white dark:bg-[#11151B] rounded-3xl border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {t.categoriesManager}
          </h2>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => openAddCategory('EXPENSE')}
              className="text-xs font-semibold text-[#0F9D7A] hover:underline inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.typeExpense}</span>
            </button>
            <button
              type="button"
              onClick={() => openAddCategory('INCOME')}
              className="text-xs font-semibold text-emerald-600 hover:underline inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.typeIncome}</span>
            </button>
          </div>
        </div>

        {(['EXPENSE', 'INCOME'] as const).map((catGroupType) => {
          const groupCats = categories.filter((c) => c.type === catGroupType);
          return (
            <div key={catGroupType} className="space-y-2.5">
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {catGroupType === 'EXPENSE' ? t.typeExpense : t.typeIncome} ({groupCats.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {groupCats.map((cat) => (
                  <div
                    key={cat.id}
                    className={`p-3 rounded-xl border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2 ${
                      cat.isArchived ? 'opacity-50' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: cat.colorHex }}
                      >
                        <DynamicIcon name={cat.icon} className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {getCategoryName(cat, settings.language)}
                        </p>
                        {cat.isArchived && (
                          <p className="text-[11px] text-slate-400">{t.archived}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        aria-label={`${t.edit} ${getCategoryName(cat, settings.language)}`}
                        onClick={() => openEditCategory(cat)}
                        className="min-w-[30px] min-h-[30px] rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`${t.delete} ${getCategoryName(cat, settings.language)}`}
                        onClick={() => handleRequestDeleteCategory(cat)}
                        className="min-w-[30px] min-h-[30px] rounded-lg flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </section>

      {/* 4. Security & Encrypted Backup */}
      <section className="bg-white dark:bg-[#11151B] rounded-3xl border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 space-y-5">
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          {t.sectionSecurityBackup}
        </h2>

        {/* App Lock */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300">
              <Lock className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.appLockLabel}
              </p>
              <p className="text-xs text-slate-500">
                {settings.appLockEnabled ? t.appLockEnabled : t.appLockDisabled}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {settings.appLockEnabled ? (
              <>
                <button
                  type="button"
                  onClick={lockNow}
                  className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium"
                >
                  {t.lockNow}
                </button>
                <button
                  type="button"
                  onClick={disablePin}
                  className="min-h-[38px] px-3 rounded-xl bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 text-xs font-semibold"
                >
                  {t.disableLock}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setPinInput('');
                  setPinConfirm('');
                  setPinError('');
                  setPinModal(true);
                }}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#0F9D7A] text-white text-xs font-semibold"
              >
                {t.setPinTitle}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 5. Data & Backup */}
      <section className="bg-white dark:bg-[#11151B] rounded-3xl border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          {t.backupRestoreTitle}
        </h2>
        <div className="space-y-3">
          <input
            type="password"
            value={passphrase}
            onChange={(e) => setPassphrase(e.target.value)}
            placeholder={t.backupPassphraseHint}
            aria-label={t.backupPassphrase}
            className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
          />
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportBackup}
            className="hidden"
          />
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleExportBackup}
              title={t.exportBackup}
              className="min-h-[40px] px-4 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.exportBackup}</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title={t.importBackup}
              className="min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.importBackup}</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmDemoReset(true)}
              className="min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-amber-600"
            >
              {t.resetDemoData}
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.offlinePrivacyNote}</p>
        </div>
      </section>

      {/* WALLET MODAL */}
      {walletModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setWalletModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editingWallet ? t.editWallet : t.addWallet}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md bg-white dark:bg-[#11151B] rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-6 animate-sheet-up"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">{editingWallet ? t.editWallet : t.addWallet}</h2>
              <button
                type="button"
                aria-label={t.close}
                onClick={() => setWalletModal(false)}
                className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={submitWallet} className="space-y-3.5">
              <div>
                <label htmlFor="w-name" className="block text-xs font-medium text-slate-500 mb-1">
                  {t.walletName}
                </label>
                <input
                  id="w-name"
                  value={wName}
                  onChange={(e) => {
                    setWName(e.target.value);
                    setWError('');
                  }}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="w-cur" className="block text-xs font-medium text-slate-500 mb-1">
                    {t.currency}
                  </label>
                  <select
                    id="w-cur"
                    disabled={Boolean(editingWallet)}
                    value={wCurrency}
                    onChange={(e) => setWCurrency(e.target.value as Currency)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm disabled:opacity-60"
                  >
                    <option value="IQD">IQD</option>
                    <option value="USD">USD</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="w-bal" className="block text-xs font-medium text-slate-500 mb-1">
                    {t.initialBalance}
                  </label>
                  <input
                    id="w-bal"
                    dir="ltr"
                    value={wInitBalance}
                    onChange={(e) => setWInitBalance(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 mb-1.5">{t.iconLabel}</p>
                <div className="flex flex-wrap gap-2">
                  {WALLET_ICON_CHOICES.map((ic) => (
                    <button
                      key={ic}
                      type="button"
                      onClick={() => setWIcon(ic)}
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center ${
                        wIcon === ic ? 'border-[#0F9D7A] bg-[#0F9D7A]/10 text-[#0F9D7A]' : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <DynamicIcon name={ic} className="w-4 h-4" />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 mb-1.5">{t.colorLabel}</p>
                <div className="flex flex-wrap gap-2">
                  {COLOR_SWATCHES.slice(0, 8).map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={c}
                      onClick={() => setWColor(c)}
                      className={`w-7 h-7 rounded-full border-2 ${wColor === c ? 'border-slate-900 dark:border-white scale-110' : 'border-transparent'}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
              {wError && <p className="text-xs text-red-500">{wError}</p>}
              <div className="flex gap-2.5 pt-2">
                <button type="button" onClick={() => setWalletModal(false)} className="flex-1 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 text-sm">
                  {t.cancel}
                </button>
                <button type="submit" className="flex-1 min-h-[42px] rounded-xl bg-[#0F9D7A] text-white text-sm font-semibold">
                  {t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CATEGORY MODAL */}
      {catModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setCatModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editingCat ? t.editCategory : t.addCategory}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md bg-white dark:bg-[#11151B] rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-6 max-h-[90vh] overflow-y-auto animate-sheet-up"
          >
            <h2 className="text-lg font-bold mb-4">{editingCat ? t.editCategory : t.addCategory}</h2>
            <form onSubmit={submitCategory} className="space-y-3">
              <div>
                <label htmlFor="c-ckb" className="block text-xs font-medium text-slate-500 mb-1">
                  {t.nameCkb}
                </label>
                <input id="c-ckb" value={cNameCkb} onChange={(e) => setCNameCkb(e.target.value)} className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm" />
              </div>
              <div>
                <label htmlFor="c-ar" className="block text-xs font-medium text-slate-500 mb-1">
                  {t.nameAr}
                </label>
                <input id="c-ar" value={cNameAr} onChange={(e) => setCNameAr(e.target.value)} className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm" />
              </div>
              <div>
                <label htmlFor="c-en" className="block text-xs font-medium text-slate-500 mb-1">
                  {t.nameEn}
                </label>
                <input id="c-en" dir="ltr" value={cNameEn} onChange={(e) => setCNameEn(e.target.value)} className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 mb-1.5">{t.iconLabel}</p>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORY_ICON_CHOICES.map((ic) => (
                    <button
                      key={ic}
                      type="button"
                      onClick={() => setCIcon(ic)}
                      className={`w-8 h-8 rounded-lg border flex items-center justify-center ${
                        cIcon === ic ? 'border-[#0F9D7A] bg-[#0F9D7A]/10 text-[#0F9D7A]' : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <DynamicIcon name={ic} className="w-4 h-4" />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 mb-1.5">{t.colorLabel}</p>
                <div className="flex flex-wrap gap-2">
                  {COLOR_SWATCHES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={c}
                      onClick={() => setCColor(c)}
                      className={`w-6 h-6 rounded-full border-2 ${cColor === c ? 'border-slate-900 dark:border-white scale-110' : 'border-transparent'}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
              {cError && <p className="text-xs text-red-500">{cError}</p>}
              <div className="flex gap-2.5 pt-2">
                <button type="button" onClick={() => setCatModal(false)} className="flex-1 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 text-sm">
                  {t.cancel}
                </button>
                <button type="submit" className="flex-1 min-h-[42px] rounded-xl bg-[#0F9D7A] text-white text-sm font-semibold">
                  {t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REASSIGN / ARCHIVE CATEGORY MODAL */}
      {deletingCat && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setDeletingCat(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.reassignCategoryTitle}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white dark:bg-[#11151B] rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4"
          >
            <h2 className="text-lg font-bold">{t.reassignCategoryTitle}</h2>
            <p className="text-xs text-slate-500">
              {deletingCat.count > 0
                ? `${interpolate(t.transactionsAffected, { count: deletingCat.count })}. ${t.reassignCategoryDesc}`
                : t.deleteCategory}
            </p>
            {deletingCat.count > 0 && (
              <select
                aria-label={t.reassignTo}
                value={reassignTargetId}
                onChange={(e) => setReassignTargetId(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              >
                {categories
                  .filter(
                    (c) =>
                      c.type === deletingCat.cat.type &&
                      c.id !== deletingCat.cat.id &&
                      !c.isArchived
                  )
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {getCategoryName(c, settings.language)}
                    </option>
                  ))}
              </select>
            )}
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={confirmReassignDelete}
                className="w-full min-h-[42px] rounded-xl bg-red-500 text-white text-sm font-semibold"
              >
                {t.delete}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await saveCategory({ ...deletingCat.cat, isArchived: true });
                  setDeletingCat(null);
                }}
                className="w-full min-h-[40px] rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-medium"
              >
                {t.archiveInstead}
              </button>
              <button
                type="button"
                onClick={() => setDeletingCat(null)}
                className="w-full py-2 text-xs text-slate-500"
              >
                {t.cancel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SET PIN MODAL */}
      {pinModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setPinModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.setPinTitle}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white dark:bg-[#11151B] rounded-3xl border border-slate-200 dark:border-slate-800 p-6"
          >
            <h2 className="text-lg font-bold mb-4">{t.setPinTitle}</h2>
            <form onSubmit={submitPin} className="space-y-3">
              <input
                type="password"
                maxLength={4}
                inputMode="numeric"
                dir="ltr"
                placeholder={t.enterPinPrompt}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-center text-lg tracking-[0.5em] tabular-nums"
              />
              <input
                type="password"
                maxLength={4}
                inputMode="numeric"
                dir="ltr"
                placeholder={t.confirmPinPrompt}
                value={pinConfirm}
                onChange={(e) => setPinConfirm(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-center text-lg tracking-[0.5em] tabular-nums"
              />
              {pinError && <p className="text-xs text-red-500">{pinError}</p>}
              <div className="flex gap-2.5 pt-2">
                <button type="button" onClick={() => setPinModal(false)} className="flex-1 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 text-sm">
                  {t.cancel}
                </button>
                <button type="submit" className="flex-1 min-h-[42px] rounded-xl bg-[#0F9D7A] text-white text-sm font-semibold">
                  {t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRM RESTORE BACKUP */}
      {pendingRestore && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPendingRestore(null)}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-[#11151B] rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {t.restoreConfirmTitle}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">{t.restoreConfirmDesc}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPendingRestore(null)}
                className="flex-1 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 text-sm"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={confirmRestoreBackup}
                className="flex-1 min-h-[42px] rounded-xl bg-[#0F9D7A] hover:bg-[#0C8466] text-white text-sm font-semibold"
              >
                {t.restoreConfirmBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM RESET DEMO DATA */}
      {confirmDemoReset && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setConfirmDemoReset(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white dark:bg-[#11151B] rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4"
          >
            <h2 className="text-lg font-bold">{t.resetDemoData}</h2>
            <p className="text-sm text-slate-500">{t.resetDemoConfirm}</p>
            <div className="flex gap-2.5">
              <button type="button" onClick={() => setConfirmDemoReset(false)} className="flex-1 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 text-sm">
                {t.cancel}
              </button>
              <button type="button" onClick={handleResetDemo} className="flex-1 min-h-[42px] rounded-xl bg-[#0F9D7A] text-white text-sm font-semibold">
                {t.confirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
