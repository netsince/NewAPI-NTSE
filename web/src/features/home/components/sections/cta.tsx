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
import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'

interface CTAProps {
  className?: string
  isAuthenticated?: boolean
}

/**
 * Closing call to action.
 *
 * Kept on the same hairline grid as the rest of the page: no gradient mesh,
 * no gradient headline, no paragraph of copy.
 */
export function CTA(props: CTAProps) {
  const { t } = useTranslation()

  if (props.isAuthenticated) {
    return null
  }

  return (
    <section className='border-b border-border'>
      <div className='mx-auto max-w-6xl px-6 py-14 md:py-16'>
        <div className='flex items-center gap-2 font-mono text-[10.5px] tracking-[0.16em] uppercase'>
          <span className='text-primary'>05</span>
          <span aria-hidden className='bg-border h-px w-6' />
        </div>

        <div className='mt-8 flex flex-wrap items-center justify-between gap-6'>
          <h2 className='max-w-xl text-2xl leading-tight font-semibold tracking-[-0.02em] md:text-3xl'>
            {t('Ready to simplify')}
            <br />
            {t('your AI integration?')}
          </h2>
          <div className='flex flex-wrap items-center gap-2.5'>
            <Button
              className='group h-10 rounded-sm px-5 text-sm font-medium'
              render={<Link to='/sign-up' />}
            >
              {t('Get Started')}
              <ArrowRight className='ml-1.5 size-4 transition-transform duration-200 group-hover:translate-x-0.5' />
            </Button>
            <Button
              variant='outline'
              className='border-border hover:bg-muted/50 h-10 rounded-sm px-5 text-sm font-medium'
              render={<Link to='/pricing' />}
            >
              {t('View Pricing')}
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
