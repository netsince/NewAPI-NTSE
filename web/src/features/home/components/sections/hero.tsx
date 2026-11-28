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
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { useStatus } from '@/hooks/use-status'

import { RequestTrace } from '../request-trace'

interface HeroProps {
  className?: string
  isAuthenticated?: boolean
}

/**
 * Landing hero.
 *
 * Editorial rather than decorative: a hairline grid, mono micro-labels and a
 * single accent instead of gradient washes, glow blobs and a pulsing badge, so
 * the page reads like an operations console rather than another AI SaaS
 * template. Navigation stays in the site header; this block only states what
 * the gateway does and shows what one endpoint resolves to.
 */
const GATEWAY_PROTOCOLS = [
  'OpenAI',
  'Anthropic',
  'Gemini',
  'Responses',
  'Images',
  'Realtime',
] as const

export function Hero(props: HeroProps) {
  const { t } = useTranslation()
  const { status } = useStatus()
  const docsUrl =
    (status?.docs_link as string | undefined) || 'https://docs.newapi.pro'
  const systemName = (status?.system_name as string | undefined) || 'NTSE'

  return (
    <section
      className={`relative border-b border-border pt-16 md:pt-20 ${props.className ?? ''}`}
    >
      {/* Rail: identity only. The site header already owns navigation. */}
      <div className='border-b border-border'>
        <div className='mx-auto flex max-w-6xl items-center gap-2.5 px-6 py-3 font-mono text-[10.5px] tracking-[0.16em] uppercase'>
          <span aria-hidden className='bg-primary size-1.5 shrink-0' />
          <span className='text-foreground truncate'>{systemName}</span>
          <span aria-hidden className='text-border'>
            /
          </span>
          <span className='text-muted-foreground truncate'>
            {t('AI Application Infrastructure Foundation')}
          </span>
        </div>
      </div>

      <div className='mx-auto max-w-6xl'>
        <div className='grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_26rem]'>
          {/* Statement */}
          <div className='border-border px-6 py-14 lg:border-r lg:py-20'>
            <div className='flex items-center gap-2 font-mono text-[10.5px] tracking-[0.16em] uppercase'>
              <span className='text-primary'>01</span>
              <span aria-hidden className='bg-border h-px w-6' />
              <span className='text-muted-foreground'>{t('Endpoint')}</span>
            </div>

            <h1 className='mt-8 text-[clamp(2.25rem,4.4vw,3.75rem)] leading-[0.98] font-semibold tracking-[-0.035em]'>
              {t('Unified API Gateway for')}
              <br />
              {t('Vast Range of AI Models')}
            </h1>

            <p className='text-muted-foreground mt-6 max-w-lg text-[15px] leading-relaxed'>
              {t(
                'Access a vast selection of models via a standard, unified API protocol. Power AI applications, manage digital assets, and connect the Future.'
              )}
            </p>

            <div className='mt-9 flex flex-wrap items-center gap-x-5 gap-y-3'>
              {props.isAuthenticated ? (
                <Button
                  className='group h-10 rounded-sm px-5 text-sm font-medium'
                  render={<Link to='/dashboard' />}
                >
                  {t('Go to Dashboard')}
                  <ArrowRight className='ml-1.5 size-4 transition-transform duration-200 group-hover:translate-x-0.5' />
                </Button>
              ) : (
                <>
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
                </>
              )}

              <a
                href={docsUrl}
                target='_blank'
                rel='noopener noreferrer'
                className='text-muted-foreground hover:text-foreground inline-flex items-center gap-1 font-mono text-[11px] tracking-[0.14em] uppercase transition-colors'
              >
                {t('Docs')}
                <ArrowUpRight className='size-3.5' aria-hidden />
              </a>
            </div>
          </div>

          {/* Evidence: what one endpoint actually resolves to. */}
          <div className='px-6 py-14 lg:py-20'>
            <RequestTrace />
          </div>
        </div>
      </div>

      {/* Protocol strip */}
      <div className='border-t border-border'>
        <div className='mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-6 py-4 font-mono text-[10.5px] tracking-[0.16em] uppercase'>
          <span className='text-primary'>02</span>
          {GATEWAY_PROTOCOLS.map((name) => (
            <span key={name} className='text-muted-foreground'>
              {name}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
