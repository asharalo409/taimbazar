import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

import type { Lang } from '../../data/marketplace'

// Bengali is the default storefront language; English is a first-class switch.
// All copy is passed inline as `t(english, bengali)` so translations live next
// to the interface they describe and no key can silently go missing.

interface I18n {
  lang: Lang
  setLang: (lang: Lang) => void
  toggle: () => void
  t: (en: string, bn: string, vars?: Record<string, string | number>) => string
  money: (value: number) => string
  number: (value: number) => string
}

const I18nContext = createContext<I18n | null>(null)
const KEY = 'bazario-lang'

function readLang(): Lang {
  try {
    const stored = localStorage.getItem(KEY)
    if (stored === 'en' || stored === 'bn') return stored
  } catch {
    /* storage is optional */
  }
  return 'bn'
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readLang)

  useEffect(() => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem(KEY, lang)
    } catch {
      /* storage is optional */
    }
  }, [lang])

  const setLang = useCallback((next: Lang) => setLangState(next), [])
  const toggle = useCallback(() => setLangState((current) => (current === 'bn' ? 'en' : 'bn')), [])

  const value = useMemo<I18n>(() => {
    const t = (en: string, bn: string, vars?: Record<string, string | number>) => {
      let text = lang === 'bn' ? bn : en
      if (vars) for (const [name, replacement] of Object.entries(vars)) text = text.replaceAll(`{${name}}`, String(replacement))
      return text
    }
    const nf = new Intl.NumberFormat(lang === 'bn' ? 'bn-BD' : 'en-US')
    const number = (value: number) => nf.format(value)
    return {
      lang,
      setLang,
      toggle,
      t,
      number,
      money: (value: number) => `৳ ${number(Math.round(value))}`,
    }
  }, [lang, setLang, toggle])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18n {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n outside LanguageProvider')
  return ctx
}

export function LanguageSwitch({ className }: { className?: string }) {
  const { lang, setLang } = useI18n()
  return (
    <div className={['inline-flex items-center rounded-full border border-white/15 bg-white/5 p-0.5 text-[11px]', className].filter(Boolean).join(' ')} role="group" aria-label="Language">
      {(['bn', 'en'] as const).map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          className={
            lang === code
              ? 'rounded-full bg-surface px-2.5 py-0.5 font-semibold text-fg shadow-sm'
              : 'rounded-full px-2.5 py-0.5 text-current opacity-70 transition-opacity hover:opacity-100'
          }
        >
          {code === 'bn' ? 'বাংলা' : 'English'}
        </button>
      ))}
    </div>
  )
}
