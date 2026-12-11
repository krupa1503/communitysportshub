import React, { createContext, useContext, useState } from 'react';
import { CurrencyCode } from '../types';
import { CURRENCY_CONFIGS, CurrencyConfig, formatCurrency } from '../utils/currency';

const CURRENCY_STORAGE_KEY = 'csh_currency_v1';

interface CurrencyContextValue {
  currency: CurrencyCode;
  config: CurrencyConfig;
  setCurrency: (code: CurrencyCode) => void;
  formatPrice: (amountINR: number) => string;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>(() => {
    try {
      const saved = localStorage.getItem(CURRENCY_STORAGE_KEY) as CurrencyCode | null;
      if (saved && (saved === 'INR' || saved === 'USD' || saved === 'EUR')) {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'INR';
  });

  const setCurrency = (code: CurrencyCode) => {
    setCurrencyState(code);
    try {
      localStorage.setItem(CURRENCY_STORAGE_KEY, code);
    } catch {
      // ignore
    }
  };

  const formatPrice = (amountINR: number) => formatCurrency(amountINR, currency);

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        config: CURRENCY_CONFIGS[currency],
        setCurrency,
        formatPrice,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error('useCurrency must be used inside CurrencyProvider');
  return ctx;
}
