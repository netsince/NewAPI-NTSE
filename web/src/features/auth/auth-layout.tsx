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
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'
import { AuthWarp } from '@/features/auth/components/auth-warp'
import { useSystemConfig } from '@/hooks/use-system-config'

type AuthLayoutProps = {
  children: React.ReactNode
}

const GRID_LINES =
  'linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)'

// Real gateway endpoints, streamed slowly as decoration. Deliberately no
// latency or model names: this is motion, not a metrics claim.
const ENDPOINT_STREAM = [
  '/v1/chat/completions',
  '/v1/responses',
  '/v1/messages',
  '/v1/images/generations',
  '/v1/images/edits',
  '/v1/embeddings',
  '/v1/audio/speech',
  '/v1/rerank',
] as const

const PROTOCOLS = [
  'OpenAI',
  'Anthropic',
  'Gemini',
  'Responses',
  'Images',
  'Realtime',
] as const

/**
 * Split auth shell: brand statement on the left, form on the right.
 *
 * Below `lg` the brand panel is dropped and only a compact identity row is
 * kept above the form, so the form keeps the full width on a phone.
 */
export function AuthLayout({ children }: AuthLayoutProps) {
  const { t } = useTranslation()
  const { systemName, logo, loading } = useSystemConfig()

  const brand = (
    <>
      <div className='relative h-7 w-7 shrink-0'>
        {loading ? (
          <Skeleton className='absolute inset-0 rounded-none' />
        ) : (
          <img
            src={logo}
            alt={t('Logo')}
            className='h-7 w-7 object-contain'
          />
        )}
      </div>
      {loading ? (
        <Skeleton className='h-4 w-20 rounded-none' />
      ) : (
        <span className='text-sm font-semibold tracking-[-0.01em]'>
          {systemName}
        </span>
      )}
    </>
  )

  return (
    <div className='grid min-h-svh lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]'>
      {/* Brand panel */}
      <aside className='border-border relative hidden flex-col justify-between overflow-hidden border-r p-10 lg:flex xl:p-14'>
        <div
          aria-hidden
          style={{
            backgroundImage: GRID_LINES,
            backgroundSize: '2.5rem 2.5rem',
            maskImage:
              'radial-gradient(ellipse 80% 70% at 30% 40%, black 10%, transparent 85%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 80% 70% at 30% 40%, black 10%, transparent 85%)',
            opacity: 0.5,
          }}
          className='pointer-events-none absolute inset-0'
        />

        {/* Scan line: a full-height wrapper so the translate is relative to
            the panel, not to the 1px line itself. */}
        <AuthWarp className='text-foreground/90 pointer-events-none absolute inset-0 h-full w-full opacity-90' />

        {/* Calm zone behind the copy: the warp keeps its full brightness in the
            upper area, while the headline sits on a soft scrim. */}
        <div
          aria-hidden
          style={{
            background:
              'radial-gradient(ellipse 68% 58% at 22% 64%, var(--background) 0%, transparent 68%)',
            opacity: 0.88,
          }}
          className='pointer-events-none absolute inset-0'
        />

        <div
          aria-hidden
          className='auth-scan pointer-events-none absolute inset-0'
        >
          <div className='via-primary/50 h-px w-full bg-gradient-to-r from-transparent to-transparent' />
        </div>

        <Link
          to='/'
          className='relative flex items-center gap-2.5 transition-opacity hover:opacity-80'
        >
          {brand}
        </Link>

        <div className='relative'>
          <div className='flex items-center gap-2 font-mono text-[10.5px] tracking-[0.16em] uppercase'>
            <span className='bg-primary size-1.5' aria-hidden />
            <span className='text-muted-foreground'>
              {t('AI Application Infrastructure Foundation')}
            </span>
          </div>
          <p className='mt-6 text-[clamp(2rem,3.4vw,3rem)] leading-[1.04] font-semibold tracking-[-0.035em]'>
            {t('Unified API Gateway for')}
            <br />
            <span className='text-muted-foreground'>
              {t('Vast Range of AI Models')}
            </span>
            <span
              aria-hidden
              className='auth-caret bg-primary ml-1.5 inline-block h-[0.78em] w-[0.42ch] align-baseline'
            />
          </p>

          {/* Endpoint stream */}
          <div
            aria-hidden
            style={{
              maskImage:
                'linear-gradient(to bottom, transparent, black 22%, black 78%, transparent)',
              WebkitMaskImage:
                'linear-gradient(to bottom, transparent, black 22%, black 78%, transparent)',
            }}
            className='mt-10 h-24 overflow-hidden'
          >
            <div className='auth-stream'>
              {[...ENDPOINT_STREAM, ...ENDPOINT_STREAM].map((path, index) => (
                <div
                  key={`${path}-${index}`}
                  className='flex items-center gap-2.5 py-1.5 font-mono text-[11px] tracking-[0.04em]'
                >
                  <span className='bg-primary/60 size-1 shrink-0' />
                  <span className='text-muted-foreground'>{path}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className='border-border relative flex flex-wrap items-center gap-x-5 gap-y-2 border-t pt-4 font-mono text-[10px] tracking-[0.16em] uppercase'>
          {PROTOCOLS.map((name) => (
            <span key={name} className='text-muted-foreground'>
              {name}
            </span>
          ))}
        </div>
      </aside>

      {/* Form panel */}
      <div className='flex min-w-0 flex-col'>
        <div className='border-border flex items-center justify-between gap-4 border-b px-6 py-4 lg:hidden'>
          <Link to='/' className='flex items-center gap-2.5'>
            {brand}
          </Link>
          <Link
            to='/'
            className='text-muted-foreground hover:text-foreground font-mono text-[10.5px] tracking-[0.16em] uppercase transition-colors'
          >
            {t('Home')}
          </Link>
        </div>

        <div className='flex flex-1 items-center justify-center px-6 py-10 sm:px-10'>
          <div className='w-full max-w-[24rem]'>{children}</div>
        </div>
      </div>
    </div>
  )
}
