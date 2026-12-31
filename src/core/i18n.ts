import { en, type MessageKey, type Messages } from './locales/en.ts';
import { ja } from './locales/ja.ts';
import { ko } from './locales/ko.ts';
import { vi } from './locales/vi.ts';
import { zh } from './locales/zh.ts';
import type { Language } from './settings.ts';

export type { MessageKey } from './locales/en.ts';
export type Locale = Exclude<Language, 'auto'>;

const TABLES: Record<Locale, Messages> = { en, vi, ja, zh, ko };

/** Each language is listed under its own name, so it can be found without reading the current one. */
export const LANGUAGE_NAMES: Record<Locale, string> = { en: 'English', vi: 'Tiếng Việt', ja: '日本語', zh: '简体中文', ko: '한국어' };

/** Value for the lang attribute: it decides which regional glyphs a CJK font uses. */
export const LANGUAGE_TAGS: Record<Locale, string> = { en: 'en', vi: 'vi', ja: 'ja', zh: 'zh-Hans', ko: 'ko' };

export type Translate = (key: MessageKey, values?: Record<string, string | number>) => string;

export function resolveLanguage(language: Language, browserLanguage: string): Locale {
  if (language !== 'auto') return language;
  const base = browserLanguage.toLowerCase().split('-')[0]!;
  return base in TABLES ? (base as Locale) : 'en';
}

export function translator(language: Locale): Translate {
  const table = TABLES[language];
  // Placeholders without a value stay as written: prompt texts show "{file}" literally in the settings.
  return (key, values) => table[key].replace(/\{(\w+)\}/g, (whole, name) => String(values?.[name] ?? whole));
}
