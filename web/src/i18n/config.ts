/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import i18n from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { initReactI18next } from 'react-i18next'

import {
  convertDetectedLanguage,
  type InterfaceLanguageCode,
} from './languages'

/**
 * Interface languages shipped with this build.
 *
 * Each entry is a dynamic import, so the translations become their own
 * chunk and are requested over the network only when that language is
 * actually selected. Bundling every locale into the entry chunk cost
 * ~1.2 MB gzipped on first load; only the active language is needed.
 */
const localeLoaders: Record<
  InterfaceLanguageCode,
  () => Promise<{ default: Record<string, Record<string, string>> }>
> = {
  en: () => import('./locales/en.json'),
  zhCN: () => import('./locales/zh.json'),
  zhTW: () => import('./locales/zh-TW.json'),
}

export const SUPPORTED_INTERFACE_LANGUAGES = Object.keys(
  localeLoaders
) as InterfaceLanguageCode[]

/**
 * Minimal i18next backend: resolves a language code through `localeLoaders`.
 *
 * Written by hand instead of pulling in `i18next-http-backend` because the
 * loader map is already the single source of truth for supported languages,
 * and the bundler hashes and caches the resulting chunks for us.
 */
const lazyLocaleBackend = {
  type: 'backend' as const,
  init: (): void => undefined,
  read: (
    language: string,
    namespace: string,
    callback: (error: unknown, resources?: Record<string, unknown>) => void
  ): void => {
    const load = localeLoaders[language as InterfaceLanguageCode]
    if (!load) {
      callback(new Error(`Unsupported interface language: ${language}`))
      return
    }
    load().then(
      // The bundled JSON is `{ translation: { ... } }`; a backend must hand
      // i18next the payload of the *requested namespace*, not the wrapper.
      // Returning the wrapper makes every lookup miss, and because the keys
      // are the English source strings the miss is invisible (the UI just
      // renders English instead of the active locale).
      (module) => callback(null, module.default[namespace]),
      (error: unknown) => callback(error)
    )
  },
}

void i18n
  .use(lazyLocaleBackend)
  .use(LanguageDetector)
  .use(initReactI18next)

/**
 * Resolves once the active language has been downloaded.
 *
 * The app must await this before the first render: unlike bundled
 * resources, the dictionary is not available synchronously, and rendering
 * early would flash raw keys.
 */
export const i18nReady: Promise<unknown> = i18n
  .init({
    // Keys are the English source strings, so a missing translation falls
    // back to readable English text. Declaring `en` as fallbackLng instead
    // would make i18next download English for every visitor as well.
    fallbackLng: false,
    supportedLngs: SUPPORTED_INTERFACE_LANGUAGES,
    load: 'currentOnly',
    nsSeparator: false, // Allow literal colons in keys (e.g., URLs, labels)
    debug: import.meta.env.DEV,
    interpolation: {
      escapeValue: false, // not needed for react as it escapes by default
    },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
      // Browsers report `zh-CN`/`zh-TW`/`zh`; map them onto our `zhCN`/`zhTW`
      // codes. Anything this build does not ship (including a language code
      // left in localStorage by an older release) resolves to `en`, so the
      // detector can never select a language that has no chunk to load.
      convertDetectedLanguage: (value: string) => {
        const mapped = convertDetectedLanguage(value)
        return SUPPORTED_INTERFACE_LANGUAGES.includes(
          mapped as InterfaceLanguageCode
        )
          ? mapped
          : 'en'
      },
    },
  })
  .catch(() => {
    // A failed download must not block the app; render with source keys.
    return undefined
  })

export default i18n
