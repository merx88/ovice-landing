// The language the app speaks: Korean, as it was written, or English. Every word on the screen is written as a pair,
// `{ ko, en }`, beside the code that shows it, so that a pair without its English is a type error and the two are
// read together. The language picked is kept in this browser; a first visit from a browser that does not ask for
// Korean starts in English. Tests always start in Korean, the language their expectations are written in.
import { create } from 'zustand'
import { useStore } from 'zustand'
import { safeLoad, safeSave } from '../store/storage'

export type Lang = 'ko' | 'en'

/** The same thing in both languages: words, as a rule, but a list or a function serves as well. */
export interface Pair<T = string> {
  ko: T
  en: T
}

/** Where this browser keeps the language picked. */
export const LANG_KEY = 'ovice.lang'

const isLang = (value: unknown): value is Lang => value === 'ko' || value === 'en'

/** The browser's own language when nothing is kept: English unless the browser asks for Korean first. Korean in tests. */
function browserLang(): Lang {
  if (import.meta.env.MODE === 'test') return 'ko'
  try {
    const asked = navigator.languages?.[0] ?? navigator.language ?? ''
    return asked === '' || /^ko\b/i.test(asked) ? 'ko' : 'en'
  } catch {
    return 'ko'
  }
}

/** Tells the page which language it is in, for screen readers and the browser's own spelling and fonts. */
function markPage(lang: Lang): void {
  if (typeof document !== 'undefined') document.documentElement.lang = lang
}

export interface LangState {
  lang: Lang
  /** Picks a language and keeps it in this browser. */
  pick(lang: Lang): void
  /** Korean if English, English if Korean. */
  toggle(): void
}

export function createLangStore() {
  return create<LangState>()((set, get) => ({
    lang: (() => {
      const kept = safeLoad<unknown>(LANG_KEY, null)
      return isLang(kept) ? kept : browserLang()
    })(),
    pick(lang) {
      if (!isLang(lang)) return
      safeSave(LANG_KEY, lang)
      markPage(lang)
      if (lang !== get().lang) set({ lang })
    },
    toggle() {
      get().pick(get().lang === 'ko' ? 'en' : 'ko')
    },
  }))
}

export const useLangStore = createLangStore()
markPage(useLangStore.getState().lang)

/** The language now, for code outside React: a component that shows what it returns subscribes with `useLang`. */
export const getLang = (): Lang => useLangStore.getState().lang

/** The side of a pair for the language now (or the one given). */
export function tr<T>(pair: Pair<T>, lang: Lang = getLang()): T {
  return pair[lang]
}

/** The language now; the component draws again when it changes. */
export const useLang = (): Lang => useStore(useLangStore, (state) => state.lang)

/** `tr` for a component: it draws again when the language changes. */
export function useT(): <T>(pair: Pair<T>) => T {
  const lang = useLang()
  return <T>(pair: Pair<T>) => pair[lang]
}

/** `n` with its noun in English, `1 project` or `3 projects`: `many` defaults to `one` + s. */
export function plural(n: number, one: string, many = `${one}s`): string {
  return `${count(n)} ${n === 1 ? one : many}`
}

/** A number as the language writes it, `1,234` in both. */
export function count(n: number, lang: Lang = getLang()): string {
  return n.toLocaleString(lang === 'ko' ? 'ko-KR' : 'en-US')
}

/**
 * A table of words whose every entry reads in the language now, for tables that many places look up by key (what a
 * project is doing, a room's name): the places that look keep their code, and draw again with `useLang`.
 */
export function liveTable<K extends string>(table: Record<K, Pair>): Readonly<Record<K, string>> {
  const live = {} as Record<K, string>
  for (const key of Object.keys(table) as K[]) Object.defineProperty(live, key, { get: () => tr(table[key]), enumerable: true })
  return live
}
