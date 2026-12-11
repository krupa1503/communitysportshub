import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import { CurrencyCode, LanguageCode } from '../types';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { LANGUAGE_LABELS } from '../i18n/translations';

export function Navbar() {
  const { user, logout } = useAuth();
  const { currency, setCurrency } = useCurrency();
  const { language, setLanguage, t } = useLanguage();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardPath =
    user?.role === 'admin' ? '/admin' : user?.role === 'staff' ? '/staff' : '/dashboard';
  const dashboardLabel =
    user?.role === 'admin'
      ? t('navAdmin')
      : user?.role === 'staff'
        ? t('navStaff')
        : t('navDashboard');

  const handleSignOut = async () => {
    setMobileOpen(false);
    await logout();
    showToast('You have successfully signed out. See you again!', 'info');
    navigate('/', { replace: true, state: { signedOut: true } });
  };

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  return (
    <header className="no-print sticky top-0 z-40 h-16 bg-white/95 backdrop-blur-md border-b border-neutral-200">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
        {/* Brand Wordmark */}
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-forest-900 whitespace-nowrap shrink-0"
        >
          COMMUNITY SPORTS HUB
        </Link>

        {/* Primary Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-neutral-600">
          <Link
            to="/"
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-forest-900 ${
              isActive('/') ? 'text-forest-900 font-semibold' : ''
            }`}
          >
            {t('navHome')}
          </Link>
          <Link
            to="/facilities"
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-forest-900 ${
              isActive('/facilities') ? 'text-forest-900 font-semibold' : ''
            }`}
          >
            {t('navFacilities')}
          </Link>
          {user && (
            <Link
              to={dashboardPath}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-forest-900 ${
                isActive(dashboardPath) ? 'text-forest-900 font-semibold' : ''
              }`}
            >
              {dashboardLabel}
            </Link>
          )}
        </nav>

        {/* Right Controls: Language, Currency, Auth Action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <select
            aria-label="Select language"
            value={language}
            onChange={(e) => setLanguage(e.target.value as LanguageCode)}
            className="px-2.5 py-1.5 text-xs font-semibold border border-neutral-200 rounded-lg bg-white text-neutral-800 hover:border-neutral-300 focus:outline-none focus:ring-2 focus:ring-forest-900 cursor-pointer"
          >
            {(Object.keys(LANGUAGE_LABELS) as LanguageCode[]).map((code) => (
              <option key={code} value={code}>
                {LANGUAGE_LABELS[code].short}
              </option>
            ))}
          </select>

          <select
            aria-label="Select currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            className="px-2.5 py-1.5 text-xs font-mono font-semibold border border-neutral-200 rounded-lg bg-white text-neutral-800 hover:border-neutral-300 focus:outline-none focus:ring-2 focus:ring-forest-900 cursor-pointer"
          >
            <option value="INR">₹ INR</option>
            <option value="USD">$ USD</option>
            <option value="EUR">€ EUR</option>
          </select>

          {user ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-charcoal-950 rounded-lg hover:bg-forest-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t('navSignOut')}</span>
            </button>
          ) : (
            <Link
              to="/login"
              className="hidden sm:inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-forest-900 rounded-lg hover:bg-forest-800 transition-colors whitespace-nowrap shrink-0"
            >
              {t('navLogin')}
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2 text-neutral-700 hover:text-neutral-950 rounded-lg hover:bg-neutral-100 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-b border-neutral-200 px-4 py-4 space-y-2 shadow-lg">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 text-sm font-medium text-neutral-800 rounded-lg hover:bg-neutral-100"
          >
            {t('navHome')}
          </Link>
          <Link
            to="/facilities"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 text-sm font-medium text-neutral-800 rounded-lg hover:bg-neutral-100"
          >
            {t('navFacilities')}
          </Link>
          {user && (
            <Link
              to={dashboardPath}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 text-sm font-medium text-forest-900 rounded-lg hover:bg-neutral-100"
            >
              {dashboardLabel} ({user.fullName})
            </Link>
          )}
          <div className="pt-2 border-t border-neutral-100">
            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-charcoal-950 rounded-lg cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>{t('navSignOut')}</span>
              </button>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="block text-center w-full px-4 py-2.5 text-sm font-semibold text-white bg-forest-900 rounded-lg"
              >
                {t('navLogin')}
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
