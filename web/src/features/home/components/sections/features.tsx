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
import { useTranslation } from 'react-i18next'

interface FeaturesProps {
  className?: string
}

/**
 * Capability list.
 *
 * Names only, in a hairline grid. The previous version was a bento grid of
 * illustrated cards, each with a sentence of marketing copy plus a decorative
 * visual; the list of capabilities is the useful part, so it is all that is
 * left.
 */
const CAPABILITIES = [
  'Lightning Fast',
  'Secure & Reliable',
  'Global Coverage',
  'Developer Friendly',
  'High Performance',
  'Transparent Billing',
  'Team Collaboration',
  'Open Source',
] as const

export function Features(_props: FeaturesProps) {
  const { t } = useTranslation()

  return (
    <section className='border-b border-border'>
      <div className='mx-auto max-w-6xl px-6 py-14 md:py-16'>
        <div className='flex items-center gap-2 font-mono text-[10.5px] tracking-[0.16em] uppercase'>
          <span className='text-primary'>03</span>
          <span aria-hidden className='bg-border h-px w-6' />
          <span className='text-muted-foreground'>{t('Core Features')}</span>
        </div>

        <ul className='bg-border mt-8 grid grid-cols-1 gap-px sm:grid-cols-2 lg:grid-cols-4'>
          {CAPABILITIES.map((title, index) => (
            <li
              key={title}
              className='bg-background flex items-baseline gap-3 px-4 py-4'
            >
              <span className='text-muted-foreground font-mono text-[10.5px] tabular-nums'>
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className='text-foreground text-sm'>{t(title)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
