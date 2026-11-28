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
import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-react'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { useStatus } from '@/hooks/use-status'

interface HeroProps {
  className?: string
  isAuthenticated?: boolean
}

const GRID_LINES =
  'linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)'
const GRID_MASK_WIDE =
  'radial-gradient(ellipse 70% 60% at 50% 38%, black 10%, transparent 85%)'
const VIGNETTE =
  'radial-gradient(ellipse 60% 50% at 50% 0%, var(--foreground) 0%, transparent 70%)'
const GRID_MASK_TIGHT =
  'radial-gradient(ellipse 55% 50% at 50% 32%, black 0%, transparent 72%)'

const PROTOCOLS = [
  'OpenAI',
  'Anthropic',
  'Gemini',
  'Responses',
  'Images',
  'Realtime',
] as const

/**
 * Full-viewport opening frame.
 *
 * Depth comes from three hairline layers translated at different rates against
 * the scroll position, not from colour: a fine grid, a coarse grid and a
 * monochrome vignette. The headline lifts and dims as the reader leaves.
 * Every transform is skipped when the user prefers reduced motion.
 */
export function Hero(props: HeroProps) {
  const { t } = useTranslation()
  const { status } = useStatus()
  const docsUrl =
    (status?.docs_link as string | undefined) || 'https://docs.newapi.pro'
  const systemName = (status?.system_name as string | undefined) || 'NTSE'
  const sectionRef = useRef<HTMLElement>(null)
  const reduceMotion = useReducedMotion()

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  })

  const gridFineY = useTransform(scrollYProgress, [0, 1], ['0%', '14%'])
  const gridCoarseY = useTransform(scrollYProgress, [0, 1], ['0%', '34%'])
  const titleY = useTransform(scrollYProgress, [0, 1], [0, -160])
  const titleScale = useTransform(scrollYProgress, [0, 1], [1, 0.93])
  const contentOpacity = useTransform(scrollYProgress, [0, 0.72], [1, 0])
  const protocolsY = useTransform(scrollYProgress, [0, 1], [0, 70])
  const cueOpacity = useTransform(scrollYProgress, [0, 0.12], [1, 0])

  return (
    <section
      ref={sectionRef}
      className={`relative isolate flex min-h-[100svh] flex-col justify-center overflow-hidden border-b border-border py-24 ${props.className ?? ''}`}
    >
      {/* Hairline depth layers */}
      <motion.div
        aria-hidden
        style={{
          ...(reduceMotion ? {} : { y: gridFineY }),
          backgroundImage: GRID_LINES,
          backgroundSize: '2.5rem 2.5rem',
          maskImage: GRID_MASK_WIDE,
          WebkitMaskImage: GRID_MASK_WIDE,
          opacity: 0.55,
        }}
        className='pointer-events-none absolute inset-0 z-0'
      />
      <motion.div
        aria-hidden
        style={{
          ...(reduceMotion ? {} : { y: gridCoarseY }),
          backgroundImage: GRID_LINES,
          backgroundSize: '10rem 10rem',
          maskImage: GRID_MASK_TIGHT,
          WebkitMaskImage: GRID_MASK_TIGHT,
          opacity: 0.9,
        }}
        className='pointer-events-none absolute inset-0 z-0'
      />
      <div
        aria-hidden
        style={{ backgroundImage: VIGNETTE }}
        className='pointer-events-none absolute inset-0 z-0 opacity-[0.06]'
      />

      {/* Rail */}
      <div className='absolute inset-x-0 top-16 z-10 mx-auto flex w-full max-w-6xl items-center gap-2.5 px-6 py-3 font-mono text-[10.5px] tracking-[0.16em] uppercase'>
        <span aria-hidden className='bg-primary size-1.5 shrink-0' />
        <span className='text-foreground truncate'>{systemName}</span>
        <span aria-hidden className='text-border'>
          /
        </span>
        <span className='text-muted-foreground truncate'>
          {t('AI Application Infrastructure Foundation')}
        </span>
      </div>

      {/* Statement */}
      <motion.div
        style={
          reduceMotion ? undefined : { y: titleY, scale: titleScale, opacity: contentOpacity }
        }
        className='relative z-10 mx-auto w-full max-w-6xl px-6 py-10'
      >
        <div className='flex items-center justify-center gap-2 font-mono text-[10.5px] tracking-[0.24em] uppercase'>
          <span className='text-primary'>01</span>
          <span aria-hidden className='bg-border h-px w-8' />
          <span className='text-muted-foreground'>{t('Endpoint')}</span>
        </div>

        {/* No per-line `overflow-hidden` reveal here: at these sizes the line
            box is shorter than the CJK glyphs, so clipping the line also
            clips the characters. A plain fade-and-rise keeps them intact. */}
        <h1 className='landing-animate-fade-up mt-8 text-center text-[clamp(2.75rem,8.5vw,7rem)] leading-[1.02] font-semibold tracking-[-0.045em] text-balance'>
          {t('Unified API Gateway for')}
          <br />
          <span className='text-muted-foreground'>
            {t('Vast Range of AI Models')}
          </span>
        </h1>

        <div className='mt-12 flex flex-wrap items-center justify-center gap-x-5 gap-y-3'>
          {props.isAuthenticated ? (
            <Button
              className='group h-11 rounded-sm px-6 text-sm font-medium'
              render={<Link to='/dashboard' />}
            >
              {t('Go to Dashboard')}
              <ArrowRight className='ml-1.5 size-4 transition-transform duration-200 group-hover:translate-x-0.5' />
            </Button>
          ) : (
            <>
              <Button
                className='group h-11 rounded-sm px-6 text-sm font-medium'
                render={<Link to='/sign-up' />}
              >
                {t('Get Started')}
                <ArrowRight className='ml-1.5 size-4 transition-transform duration-200 group-hover:translate-x-0.5' />
              </Button>
              <Button
                variant='outline'
                className='border-border hover:bg-muted/50 h-11 rounded-sm px-6 text-sm font-medium'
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
      </motion.div>

      {/* Protocol strip + scroll cue */}
      <motion.div
        style={reduceMotion ? undefined : { y: protocolsY, opacity: contentOpacity }}
        className='relative z-10 mx-auto mt-20 w-full max-w-6xl px-6'
      >
        <div className='border-border flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t pt-5 font-mono text-[10.5px] tracking-[0.16em] uppercase'>
          {PROTOCOLS.map((name) => (
            <span key={name} className='text-muted-foreground'>
              {name}
            </span>
          ))}
        </div>

        <motion.div
          style={reduceMotion ? undefined : { opacity: cueOpacity }}
          className='text-muted-foreground mt-6 flex items-center justify-center gap-2 font-mono text-[10px] tracking-[0.24em] uppercase'
        >
          <ArrowDown className='size-3 animate-bounce' aria-hidden />
          <span>scroll</span>
        </motion.div>
      </motion.div>
    </section>
  )
}
