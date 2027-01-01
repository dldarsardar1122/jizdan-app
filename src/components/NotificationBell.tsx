import { useEffect, useMemo, useState } from 'react';
import { Bell, Check, CheckCheck, Handshake, PieChart, Repeat, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { localizeDigits } from '../domain/currency';
import { buildSmartAlerts, type SmartAlert } from '../domain/notifications';
import type { Translations } from '../i18n/translations';
import { getCategoryName, getDebtPersonName, interpolate } from '../i18n/translations';
import type { NumeralStyle } from '../domain/types';
import {
  dismissAlerts,
  dispatchBrowserNotifications,
  markAlertsRead,
  useNotificationState,
} from '../utils/notificationStore';

export interface DisplayAlert {
  alert: SmartAlert;
  message: string;
  kindLabel: string;
  read: boolean;
}

export function useSmartAlerts() {
  const {
    ready,
    debts,
    recurringTransactions,
    budgets,
    transactions,
    categories,
    currentRatePer100,
    settings,
    t,
  } = useApp();
  const stored = useNotificationState();

  const alerts = useMemo(
    () =>
      buildSmartAlerts({
        debts,
        recurringTransactions,
        budgets,
        transactions,
        currentRatePer100,
      }),
    [debts, recurringTransactions, budgets, transactions, currentRatePer100]
  );

  const items = useMemo(() => {
    const dismissed = new Set(stored.dismissedIds);
    const read = new Set(stored.readIds);
    return alerts
      .filter((alert) => !dismissed.has(alert.id))
      .map((alert) => {
        const category =
          alert.kind === 'budget' && alert.categoryId
            ? categories.find((item) => item.id === alert.categoryId)
            : undefined;
        const categoryName =
          alert.kind === 'budget'
            ? alert.categoryId
              ? getCategoryName(category, settings.language) || t.category
              : t.globalBudgetLabel
            : '';
        return {
          alert,
          message: describeAlert(alert, t, categoryName, settings.numeralStyle, settings.language),
          kindLabel:
            alert.kind === 'debt' ? t.tabDebts : alert.kind === 'recurring' ? t.tabRecurring : t.tabBudgets,
          read: read.has(alert.id),
        };
      });
  }, [alerts, stored.dismissedIds, stored.readIds, categories, settings.language, settings.numeralStyle, t]);

  const unreadCount = items.reduce((count, item) => count + (item.read ? 0 : 1), 0);

  useEffect(() => {
    if (!ready || !stored.browserEnabled) return;
    dispatchBrowserNotifications(
      items
        .filter((item) => !item.read)
        .map((item) => ({
          id: item.alert.id,
          title: t.notifTitle,
          body: item.message,
        }))
    );
  }, [ready, stored.browserEnabled, items, t.notifTitle]);

  return {
    items,
    unreadCount,
    markRead: (id: string) => markAlertsRead([id]),
    dismiss: (id: string) => dismissAlerts([id]),
    markAllRead: () => markAlertsRead(items.filter((item) => !item.read).map((item) => item.alert.id)),
  };
}

function describeAlert(
  alert: SmartAlert,
  t: Translations,
  categoryName: string,
  numeralStyle: NumeralStyle,
  language: 'ckb' | 'ar' | 'en'
): string {
  if (alert.kind === 'budget') {
    const pct = localizeDigits(String(Math.round(alert.percentage)), numeralStyle);
    const template = alert.severity === 'danger' ? t.notifBudgetDanger : t.notifBudgetWarning;
    return interpolate(template, { category: categoryName, pct });
  }

  const days = Math.abs(alert.days);
  const daysLabel = localizeDigits(String(days), numeralStyle);
  const one = days === 1;

  if (alert.kind === 'debt') {
    const name = getDebtPersonName({ personName: alert.personName }, language);
    if (alert.timing === 'today') return interpolate(t.notifDebtToday, { name });
    if (alert.timing === 'overdue') {
      return interpolate(one ? t.notifDebtOverdueOne : t.notifDebtOverdue, { name, days: daysLabel });
    }
    return interpolate(one ? t.notifDebtSoonOne : t.notifDebtSoon, { name, days: daysLabel });
  }

  if (alert.timing === 'today') return interpolate(t.notifRecurringToday, { title: alert.title });
  if (alert.timing === 'overdue') {
    return interpolate(one ? t.notifRecurringOverdueOne : t.notifRecurringOverdue, {
      title: alert.title,
      days: daysLabel,
    });
  }
  return interpolate(one ? t.notifRecurringSoonOne : t.notifRecurringSoon, {
    title: alert.title,
    days: daysLabel,
  });
}

const SEVERITY_STYLES = {
  danger: 'bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400',
  warning: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300',
  info: 'bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300',
} as const;

interface NotificationBellProps {
  align: 'start' | 'end';
  model: ReturnType<typeof useSmartAlerts>;
  onOpenPlan: (tab: SmartAlert['planTab']) => void;
}

export function NotificationBell({ align, model, onOpenPlan }: NotificationBellProps) {
  const { settings, t } = useApp();
  const [open, setOpen] = useState(false);
  const { items, unreadCount, markRead, dismiss, markAllRead } = model;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const badge =
    unreadCount > 0
      ? localizeDigits(unreadCount > 9 ? '9+' : String(unreadCount), settings.numeralStyle)
      : '';

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={badge ? `${t.notifBellLabel} (${badge})` : t.notifBellLabel}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((value) => !value)}
        className="relative w-10 h-10 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
      >
        <Bell className="w-[18px] h-[18px]" aria-hidden="true" />
        {badge && (
          <span className="absolute top-1 end-1 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[10px] leading-4 font-bold text-center tabular-nums">
            {badge}
          </span>
        )}
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label={t.close}
            tabIndex={-1}
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div
            role="dialog"
            aria-label={t.notifTitle}
            className={`absolute top-[calc(100%+8px)] z-50 w-[min(22rem,calc(100vw-1.5rem))] max-h-[min(28rem,calc(100dvh-7rem))] overflow-hidden flex flex-col rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#11151B] shadow-xl animate-sheet-up ${
              align === 'end' ? 'end-0' : 'start-0'
            }`}
          >
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">{t.notifTitle}</h2>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="shrink-0 text-[11px] font-semibold text-[#0F9D7A] hover:underline inline-flex items-center gap-1"
                >
                  <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.notifMarkAllRead}</span>
                </button>
              )}
            </div>

            {items.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <div className="mx-auto w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center">
                  <Bell className="w-5 h-5" aria-hidden="true" />
                </div>
                <p className="mt-3 text-sm font-medium text-slate-500 dark:text-slate-400">{t.notifEmpty}</p>
              </div>
            ) : (
              <ul className="overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
                {items.map((item) => {
                  const Icon =
                    item.alert.kind === 'debt' ? Handshake : item.alert.kind === 'recurring' ? Repeat : PieChart;
                  return (
                    <li key={item.alert.id} className={item.read ? 'opacity-70' : ''}>
                      <div className="px-3 py-3 flex items-start gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            markRead(item.alert.id);
                            onOpenPlan(item.alert.planTab);
                            setOpen(false);
                          }}
                          className="min-w-0 flex-1 flex items-start gap-2.5 text-start rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 px-1 py-0.5"
                        >
                          <span
                            className={`mt-0.5 w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${SEVERITY_STYLES[item.alert.severity]}`}
                          >
                            <Icon className="w-4 h-4" aria-hidden="true" />
                          </span>
                          <span className="min-w-0">
                            <span className="flex items-center gap-1.5">
                              {!item.read && (
                                <span className="w-1.5 h-1.5 rounded-full bg-[#0F9D7A] shrink-0" aria-hidden="true" />
                              )}
                              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                {item.kindLabel}
                              </span>
                            </span>
                            <span className="mt-0.5 block text-xs font-medium text-slate-800 dark:text-slate-100 leading-5">
                              {item.message}
                            </span>
                          </span>
                        </button>
                        <div className="flex items-center shrink-0">
                          {!item.read && (
                            <button
                              type="button"
                              aria-label={t.notifMarkRead}
                              title={t.notifMarkRead}
                              onClick={() => markRead(item.alert.id)}
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-[#0F9D7A] hover:bg-[#0F9D7A]/10"
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={t.notifDismiss}
                            title={t.notifDismiss}
                            onClick={() => dismiss(item.alert.id)}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
