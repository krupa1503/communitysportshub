import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="no-print bg-charcoal-950 text-neutral-400 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <p className="font-display text-xl font-extrabold tracking-tight text-white">
            COMMUNITY SPORTS HUB
          </p>
          <p className="text-xs text-lime-accent mt-1 font-medium">{t('tagline')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs">
          <Link to="/" className="hover:text-white transition-colors">
            {t('navHome')}
          </Link>
          <Link to="/facilities" className="hover:text-white transition-colors">
            {t('navFacilities')}
          </Link>
          <Link to="/login" className="hover:text-white transition-colors">
            {t('navLogin')}
          </Link>
        </div>

        <p className="text-xs text-neutral-500">
          © {new Date().getFullYear()} Community Sports Hub
        </p>
      </div>
    </footer>
  );
}
