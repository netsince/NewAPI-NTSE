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

interface StatsProps {
  className?: string
}

interface StatItem {
  value: string
  label: string
}

/**
 * Capability counters.
 *
 * Static figures on purpose. The previous version ran a requestAnimationFrame
 * count-up driven by an IntersectionObserver: it rendered 0 until it scrolled
 * into view, and a negative or frozen timestamp produced '-0+' / '0+' frames.
 * The numbers are facts about the product, so they are simply printed.
 */
export function Stats(_props: StatsProps) {
  const { t } = useTranslation()

  const stats: StatItem[] = [
    { value: '50+', label: t('upstream services integrated') },
    { value: '100+', label: t('model billing support') },
    { value: '50+', label: t('compatible API routes') },
    { value: '10+', label: t('scheduling controls') },
  ]

  return (
    <div className='relative z-10 border-b border-border'>
      {/* gap-px over a border-coloured background draws the hairline grid. */}
      <div className='mx-auto max-w-6xl'>
        <div className='bg-border grid grid-cols-2 gap-px md:grid-cols-4'>
          {stats.map((stat) => (
            <div key={stat.label} className='bg-background px-6 py-8'>
              <span className='block text-3xl font-semibold tracking-[-0.02em] tabular-nums md:text-4xl'>
                {stat.value}
              </span>
              <span className='text-muted-foreground mt-2 block font-mono text-[10.5px] leading-relaxed tracking-[0.14em] uppercase'>
                {stat.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
