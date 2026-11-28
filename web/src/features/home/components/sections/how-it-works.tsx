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

/**
 * Three steps, names only.
 *
 * Each step used to carry a sentence of copy and a rounded icon tile; the
 * sequence is what a reader needs, so the decoration and the paragraphs are
 * gone.
 */
const STEPS = ['Configure', 'Connect', 'Monitor'] as const

export function HowItWorks() {
  const { t } = useTranslation()

  return (
    <section className='border-b border-border'>
      <div className='mx-auto max-w-6xl px-6 py-14 md:py-16'>
        <div className='flex items-center gap-2 font-mono text-[10.5px] tracking-[0.16em] uppercase'>
          <span className='text-primary'>04</span>
          <span aria-hidden className='bg-border h-px w-6' />
          <span className='text-muted-foreground'>{t('How It Works')}</span>
        </div>

        <ol className='bg-border mt-8 grid grid-cols-1 gap-px md:grid-cols-3'>
          {STEPS.map((step, index) => (
            <li key={step} className='bg-background px-6 py-8'>
              <span className='text-primary font-mono text-[10.5px] tracking-[0.16em] tabular-nums'>
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className='text-foreground mt-3 block text-lg font-medium tracking-tight'>
                {t(step)}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
