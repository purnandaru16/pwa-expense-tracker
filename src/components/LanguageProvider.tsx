"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  LOCALE_COOKIE_NAME,
  LOCALE_STORAGE_KEY,
  localizeCategoryName,
  normalizeLocale,
  translations,
  type Locale,
  type TranslationDict,
} from "@/lib/i18n";
import type { Category } from "@/lib/types";

interface LanguageContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: TranslationDict;
  getCategoryName: (category: Pick<Category, "user_id" | "name">) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function writeLocaleCookie(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE_NAME}=${locale}; path=/; max-age=31536000; samesite=lax`;
}

export function LanguageProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: React.ReactNode;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
      if (saved === "id" || saved === "en") {
        const normalized = normalizeLocale(saved);
        if (normalized !== initialLocale) {
          setLocaleState(normalized);
          writeLocaleCookie(normalized);
          document.documentElement.lang = normalized;
          return;
        }
      } else {
        window.localStorage.setItem(LOCALE_STORAGE_KEY, initialLocale);
      }
    } catch {
      // Ignore storage access errors
    }
    document.documentElement.lang = initialLocale;
  }, [initialLocale]);

  const setLocale = useCallback((nextLocale: Locale) => {
    const normalized = normalizeLocale(nextLocale);
    setLocaleState(normalized);

    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, normalized);
    } catch {
      // Ignore storage access errors
    }

    writeLocaleCookie(normalized);
    document.documentElement.lang = normalized;

    // Non-blocking sync to Supabase push_subscriptions so daily Cron reminders follow locale
    void fetch("/api/push/subscribe", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale: normalized }),
    }).catch(() => {});
  }, []);

  const getCategoryName = useCallback(
    (category: Pick<Category, "user_id" | "name">) =>
      localizeCategoryName(category, locale),
    [locale]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      locale,
      setLocale,
      t: translations[locale],
      getCategoryName,
    }),
    [locale, setLocale, getCategoryName]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useI18n(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useI18n must be used within LanguageProvider");
  }
  return ctx;
}
