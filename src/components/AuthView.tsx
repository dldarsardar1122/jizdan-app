import { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, User, Wallet, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AuthError, type AuthErrorCode } from '../data/auth';
import type { Language } from '../domain/types';

const LANG_OPTIONS: Array<{ id: Language; label: string }> = [
  { id: 'ckb', label: 'کوردی' },
  { id: 'ar', label: 'عربي' },
  { id: 'en', label: 'English' },
];

export function AuthView() {
  const { settings, updateSetting, signInEmail, signUpEmail, signInGoogle, t, isRtl } = useApp();
  const [mode, setMode] = useState<'SIGN_IN' | 'SIGN_UP'>('SIGN_IN');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  // Google mock picker modal state
  const [googleModalOpen, setGoogleModalOpen] = useState(false);
  const [googleName, setGoogleName] = useState('Karwan Ahmad');
  const [googleEmail, setGoogleEmail] = useState('karwan.ahmad@gmail.com');
  const [googleError, setGoogleError] = useState('');

  const mapAuthError = (code: AuthErrorCode): string => {
    switch (code) {
      case 'NAME_REQUIRED':
        return t.authErrorNameRequired;
      case 'INVALID_EMAIL':
        return t.authErrorEmailInvalid;
      case 'PASSWORD_SHORT':
        return t.authErrorPasswordShort;
      case 'EMAIL_EXISTS':
        return t.authErrorEmailExists;
      case 'INVALID_CREDENTIALS':
        return t.authErrorInvalidCredentials;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (mode === 'SIGN_UP') {
        signUpEmail(name, email, password);
      } else {
        signInEmail(email, password);
      }
    } catch (err) {
      if (err instanceof AuthError) {
        setError(mapAuthError(err.code));
      } else {
        setError(t.authErrorInvalidCredentials);
      }
    }
  };

  const handleGoogleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setGoogleError('');
    try {
      signInGoogle(googleName, googleEmail);
      setGoogleModalOpen(false);
    } catch (err) {
      if (err instanceof AuthError) {
        setGoogleError(mapAuthError(err.code));
      } else {
        setGoogleError(t.authErrorEmailInvalid);
      }
    }
  };

  const switchMode = (nextMode: 'SIGN_IN' | 'SIGN_UP') => {
    setMode(nextMode);
    setError('');
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="min-h-screen bg-[#F6F7F8] dark:bg-[#090B0E] flex items-center justify-center p-4 sm:p-8"
    >
      <div className="w-full max-w-md bg-white dark:bg-[#11151B] rounded-3xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm p-6 sm:p-8 animate-sheet-up">
        {/* Top bar: Brand + Language Switcher */}
        <div className="flex items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#0F9D7A] flex items-center justify-center text-white shrink-0">
              <Wallet className="w-5 h-5" aria-hidden="true" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {t.appName}
            </span>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
            {LANG_OPTIONS.map((lang) => (
              <button
                key={lang.id}
                type="button"
                onClick={() => updateSetting('language', lang.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  settings.language === lang.id
                    ? 'bg-white dark:bg-[#11151B] text-[#0F9D7A] shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>

        {/* Heading */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {t.authWelcomeTitle}
          </h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {t.authWelcomeSubtitle}
          </p>
        </div>

        {/* Continue with Google */}
        <button
          type="button"
          onClick={() => {
            setGoogleError('');
            setGoogleModalOpen(true);
          }}
          className="w-full min-h-[46px] px-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-3 transition-colors"
        >
          <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          <span>{t.authContinueGoogle}</span>
        </button>

        {/* Divider */}
        <div className="relative my-5 flex items-center justify-center">
          <div className="border-t border-slate-200 dark:border-slate-800 w-full" />
          <span className="px-3 bg-white dark:bg-[#11151B] text-xs font-medium text-slate-400 whitespace-nowrap">
            {t.authOrDivider}
          </span>
          <div className="border-t border-slate-200 dark:border-slate-800 w-full" />
        </div>

        {/* Sign In / Sign Up Mode Tabs */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80 mb-5">
          <button
            type="button"
            onClick={() => switchMode('SIGN_IN')}
            className={`min-h-[40px] rounded-xl text-sm font-semibold transition-colors ${
              mode === 'SIGN_IN'
                ? 'bg-white dark:bg-[#11151B] text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {t.authSignInTab}
          </button>
          <button
            type="button"
            onClick={() => switchMode('SIGN_UP')}
            className={`min-h-[40px] rounded-xl text-sm font-semibold transition-colors ${
              mode === 'SIGN_UP'
                ? 'bg-white dark:bg-[#11151B] text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {t.authSignUpTab}
          </button>
        </div>

        {/* Email & Password Form */}
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {mode === 'SIGN_UP' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                {t.authFullName}
              </label>
              <div className="relative">
                <User
                  className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.authFullNamePlaceholder}
                  autoComplete="name"
                  className="w-full min-h-[44px] ps-10 pe-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0F9D7A]/40 focus:border-[#0F9D7A]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              {t.authEmail}
            </label>
            <div className="relative">
              <Mail
                className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t.authEmailPlaceholder}
                autoComplete="email"
                className="w-full min-h-[44px] ps-10 pe-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0F9D7A]/40 focus:border-[#0F9D7A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              {t.authPassword}
            </label>
            <div className="relative">
              <Lock
                className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type={showPassword ? 'text' : 'password'}
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t.authPasswordPlaceholder}
                autoComplete={mode === 'SIGN_UP' ? 'new-password' : 'current-password'}
                className="w-full min-h-[44px] ps-10 pe-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0F9D7A]/40 focus:border-[#0F9D7A]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute top-1/2 -translate-y-1/2 end-2.5 p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <p className="text-xs font-medium text-red-500 bg-red-50 dark:bg-red-500/10 border border-red-200/70 dark:border-red-500/20 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full min-h-[46px] rounded-2xl bg-[#0F9D7A] hover:bg-[#0C8466] text-white text-sm font-semibold transition-colors shadow-xs"
          >
            {mode === 'SIGN_UP' ? t.authSignUpBtn : t.authSignInBtn}
          </button>
        </form>

        {/* Quick switch link */}
        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => switchMode(mode === 'SIGN_IN' ? 'SIGN_UP' : 'SIGN_IN')}
            className="text-xs font-medium text-[#0F9D7A] hover:underline"
          >
            {mode === 'SIGN_IN' ? t.authSwitchToSignUp : t.authSwitchToSignIn}
          </button>
        </div>
      </div>

      {/* Simulated Google Account Picker Modal */}
      {googleModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setGoogleModalOpen(false)}
        >
          <div
            className="w-full sm:max-w-md bg-white dark:bg-[#11151B] rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-6 animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {t.authGoogleModalTitle}
              </h2>
              <button
                type="button"
                onClick={() => setGoogleModalOpen(false)}
                className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              {t.authGoogleModalDesc}
            </p>

            <form onSubmit={handleGoogleSubmit} className="space-y-3.5" noValidate>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {t.authFullName}
                </label>
                <input
                  type="text"
                  value={googleName}
                  onChange={(e) => setGoogleName(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {t.authEmail}
                </label>
                <input
                  type="email"
                  dir="ltr"
                  value={googleEmail}
                  onChange={(e) => setGoogleEmail(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              {googleError && (
                <p className="text-xs font-medium text-red-500">{googleError}</p>
              )}

              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl bg-[#0F9D7A] hover:bg-[#0C8466] text-white text-sm font-semibold transition-colors"
              >
                {t.authGoogleConfirmBtn}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
