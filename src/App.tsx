import { useState } from 'react';
import {
  BarChart3,
  Eye,
  EyeOff,
  Handshake,
  Home,
  Lock,
  LogOut,
  PieChart,
  PiggyBank,
  Plane,
  Plus,
  RefreshCw,
  Repeat,
  Settings,
  Target,
  User,
  Wallet,
} from 'lucide-react';
import { AnalyticsView } from './components/AnalyticsView';
import { AuthView } from './components/AuthView';
import { ExchangeRateModal } from './components/ExchangeRateModal';
import { HomeView } from './components/HomeView';
import { LockScreen } from './components/LockScreen';
import { OnboardingView } from './components/OnboardingView';
import { NotificationBell, useSmartAlerts } from './components/NotificationBell';
import { PlanView, type PlanTab } from './components/PlanView';
import { SettingsView } from './components/SettingsView';
import { TransactionModal } from './components/TransactionModal';
import { AppProvider, useApp } from './context/AppContext';
import { formatExchangeRate } from './domain/currency';
import type { Transaction } from './domain/types';

type Tab = 'HOME' | 'ANALYTICS' | 'PLAN' | 'SETTINGS';

function AppShell() {
  const {
    ready,
    settings,
    authUser,
    isLocked,
    currentRatePer100,
    toasts,
    lockNow,
    signOut,
    updateSetting,
    t,
  } = useApp();
  const [activeTab, setActiveTab] = useState<Tab>('HOME');
  const [planSubTab, setPlanSubTab] = useState<PlanTab>('BUDGETS');
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [rateModalOpen, setRateModalOpen] = useState(false);
  const notifications = useSmartAlerts();

  const openPlan = (tab: PlanTab) => {
    setPlanSubTab(tab);
    setActiveTab('PLAN');
  };

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F7F8] dark:bg-[#090B0E]">
        <div className="text-sm text-slate-500 dark:text-slate-400">{t.loading}</div>
      </div>
    );
  }

  if (!authUser) {
    return <AuthView />;
  }

  if (!settings.onboardingComplete) {
    return <OnboardingView />;
  }

  if (isLocked) {
    return <LockScreen />;
  }

  const openAddTx = () => {
    setEditingTx(null);
    setTxModalOpen(true);
  };

  const openEditTx = (tx: Transaction) => {
    setEditingTx(tx);
    setTxModalOpen(true);
  };

  const navItems: Array<{ id: Tab; label: string; icon: typeof Home }> = [
    { id: 'HOME', label: t.navHome, icon: Home },
    { id: 'ANALYTICS', label: t.navAnalytics, icon: BarChart3 },
    { id: 'PLAN', label: t.navPlan, icon: Target },
    { id: 'SETTINGS', label: t.navSettings, icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#F6F7F8] dark:bg-[#090B0E] text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col justify-between bg-white dark:bg-[#11151B] border-e border-slate-200/80 dark:border-slate-800/80 p-5 sticky top-0 h-screen z-30 no-print">
        <div className="space-y-6">
          {/* Brand */}
          <div className="flex items-center gap-2 px-1">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-10 h-10 rounded-2xl bg-[#0F9D7A] flex items-center justify-center text-white shrink-0">
                <Wallet className="w-5 h-5" aria-hidden="true" />
              </div>
              <span className="text-xl font-bold tracking-tight whitespace-nowrap">{t.appName}</span>
            </div>
            <NotificationBell align="start" model={notifications} onOpenPlan={openPlan} />
          </div>

          {/* Primary Add CTA */}
          <button
            type="button"
            onClick={openAddTx}
            className="w-full min-h-[46px] px-4 rounded-2xl bg-[#0F9D7A] hover:bg-[#0C8466] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span className="whitespace-nowrap">{t.addTransaction}</span>
          </button>

          {/* 4 Navigation Links */}
          <nav className="space-y-1" aria-label="Main navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#0F9D7A]/10 text-[#0F9D7A] font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            {/* Plan sub-sections: Goals, Recurring, Budgets, Debts */}
            <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800/80 space-y-1">
              {(
                [
                  { id: 'GOALS', label: t.tabGoals, icon: PiggyBank },
                  { id: 'RECURRING', label: t.tabRecurring, icon: Repeat },
                  { id: 'TRIPS', label: t.tabTrips, icon: Plane },
                  { id: 'BUDGETS', label: t.tabBudgets, icon: PieChart },
                  { id: 'DEBTS', label: t.tabDebts, icon: Handshake },
                ] as const
              ).map((sub) => {
                const SubIcon = sub.icon;
                const subActive = activeTab === 'PLAN' && planSubTab === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      setPlanSubTab(sub.id);
                      setActiveTab('PLAN');
                    }}
                    className={`w-full min-h-[40px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap ${
                      subActive
                        ? 'bg-[#0F9D7A]/10 text-[#0F9D7A] font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <SubIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{sub.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>

        {/* Footer rate, quick lock & signed-in user */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <div className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#0F9D7A]/15 text-[#0F9D7A] flex items-center justify-center shrink-0">
              <User className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                {authUser.name}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate" dir="ltr">
                {authUser.email}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRateModalOpen(true)}
            className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between gap-2 text-xs transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#0F9D7A] shrink-0" aria-hidden="true" />
            <span className="font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-200 truncate" dir="ltr">
              {formatExchangeRate(currentRatePer100, settings.language, settings.numeralStyle)}
            </span>
          </button>
          <button
            type="button"
            onClick={() => updateSetting('hideBalances', !settings.hideBalances)}
            aria-label={settings.hideBalances ? t.showBalances : t.hideBalances}
            aria-pressed={settings.hideBalances}
            className="w-full px-3 py-2 rounded-xl text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-2 transition-colors"
          >
            {settings.hideBalances ? (
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{settings.hideBalances ? t.showBalances : t.hideBalances}</span>
          </button>
          {settings.appLockEnabled && (
            <button
              type="button"
              onClick={lockNow}
              className="w-full px-3 py-2 rounded-xl text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-2"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.lockNow}</span>
            </button>
          )}
          <button
            type="button"
            onClick={signOut}
            className="w-full px-3 py-2 rounded-xl text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 flex items-center gap-2 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.authSignOut}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col relative z-0">
        {/* Mobile Compact Top Header */}
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 bg-white/90 dark:bg-[#11151B]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#0F9D7A] flex items-center justify-center text-white shrink-0">
              <Wallet className="w-4 h-4" aria-hidden="true" />
            </div>
            <span className="text-base font-bold whitespace-nowrap">{t.appName}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => updateSetting('hideBalances', !settings.hideBalances)}
              aria-label={settings.hideBalances ? t.showBalances : t.hideBalances}
              aria-pressed={settings.hideBalances}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {settings.hideBalances ? (
                <Eye className="w-[18px] h-[18px]" aria-hidden="true" />
              ) : (
                <EyeOff className="w-[18px] h-[18px]" aria-hidden="true" />
              )}
            </button>
            <NotificationBell align="end" model={notifications} onOpenPlan={openPlan} />
            <button
              type="button"
              onClick={() => setRateModalOpen(true)}
              className="text-[11px] font-mono font-semibold tabular-nums text-slate-600 dark:text-slate-300 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 whitespace-nowrap"
              dir="ltr"
            >
              {formatExchangeRate(currentRatePer100, settings.language, settings.numeralStyle)}
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-full px-4 sm:px-6 lg:px-8 pt-5 lg:pt-8 pb-24 lg:pb-10">
          {activeTab === 'HOME' && (
            <HomeView
              onAddTransaction={openAddTx}
              onEditTransaction={openEditTx}
              onOpenRateModal={() => setRateModalOpen(true)}
              onGoToPlan={(tab) => {
                setPlanSubTab(tab);
                setActiveTab('PLAN');
              }}
            />
          )}
          {activeTab === 'ANALYTICS' && <AnalyticsView />}
          {activeTab === 'PLAN' && <PlanView key={planSubTab} initialTab={planSubTab} />}
          {activeTab === 'SETTINGS' && (
            <SettingsView onOpenRateModal={() => setRateModalOpen(true)} />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar with Central FAB (4 tabs + central +) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 start-0 end-0 z-40 h-16 bg-white/95 dark:bg-[#11151B]/95 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800/80 grid grid-cols-5 items-center px-1 no-print"
      >
        {navItems.slice(0, 2).map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active ? 'text-[#0F9D7A]' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="text-[10px] font-medium whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}

        {/* Central Elevated + FAB */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={openAddTx}
            aria-label={t.addTransaction}
            className="-mt-6 w-14 h-14 rounded-2xl bg-[#0F9D7A] hover:bg-[#0C8466] text-white shadow-lg shadow-[#0F9D7A]/30 flex items-center justify-center active:scale-95 transition-transform"
          >
            <Plus className="w-6 h-6" aria-hidden="true" />
          </button>
        </div>

        {navItems.slice(2).map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active ? 'text-[#0F9D7A]' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="text-[10px] font-medium whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      {txModalOpen && (
        <TransactionModal
          editingTx={editingTx}
          onClose={() => {
            setTxModalOpen(false);
            setEditingTx(null);
          }}
        />
      )}

      {rateModalOpen && <ExchangeRateModal onClose={() => setRateModalOpen(false)} />}

      {/* Subtle Toast Stack */}
      {toasts.length > 0 && (
        <div className="fixed top-4 end-4 z-50 flex flex-col gap-2 pointer-events-none no-print">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold shadow-md animate-sheet-up ${
                toast.kind === 'error'
                  ? 'bg-red-500 text-white'
                  : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
              }`}
            >
              {toast.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
