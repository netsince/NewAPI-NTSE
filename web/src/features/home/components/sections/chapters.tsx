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
import { useMotionValueEvent, useScroll } from 'motion/react'
import { useRef, type CSSProperties, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { ChapterRail } from '../chapter-rail'

const PROTOCOLS = [
  'OpenAI',
  'Anthropic',
  'Gemini',
  'Responses',
  'Images',
  'Realtime',
] as const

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

const STEPS = ['Configure', 'Connect', 'Monitor'] as const

/** Horizontal fades so panned content dissolves at the edges. */
const EDGE_FADE =
  'linear-gradient(to right, transparent, black 7%, black 93%, transparent)'

/**
 * Every scene publishes its progress as `--p` (0 → 1) on the section, and the
 * layers derive their own motion from it in CSS. One subscriber per scene.
 */
function useSceneProgress<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end end'],
  })

  useMotionValueEvent(scrollYProgress, 'change', (value) => {
    ref.current?.style.setProperty('--p', value.toFixed(4))
  })

  return ref
}

const GHOST_STYLE: CSSProperties = {
  transform:
    'translateY(calc(90px - 180px * var(--p, 0))) scale(calc(1.3 - 0.35 * var(--p, 0)))',
  opacity: 'calc(min(1, var(--p, 0) * 6) * (1 - max(0, var(--p, 0) - 0.78) * 4.5))',
}

interface SceneProps {
  index: string
  label: string
  children: ReactNode
}

/** Shared shell: a pinned stage that holds `--p` for its own scroll stretch. */
function Scene({ index, label, children }: SceneProps) {
  const ref = useSceneProgress<HTMLElement>()

  return (
    <section
      ref={ref}
      className='relative h-[190vh] border-b border-border'
      aria-label={label}
    >
      <div className='sticky top-0 flex h-screen items-center overflow-hidden'>
        <span
          aria-hidden
          style={GHOST_STYLE}
          className='text-foreground/[0.06] pointer-events-none absolute right-0 bottom-4 font-mono text-[clamp(6rem,18vw,15rem)] leading-none font-semibold tabular-nums select-none md:right-8'
        >
          {index}
        </span>

        <div className='relative mx-auto w-full max-w-6xl px-6 md:pl-24'>
          <div className='flex items-center gap-3 font-mono text-[11px] uppercase'>
            <span className='text-primary'>{index}</span>
            <span aria-hidden className='bg-primary/60 h-px w-10' />
            <span className='text-muted-foreground'>{label}</span>
          </div>
          <div className='mt-8'>{children}</div>
        </div>
      </div>
    </section>
  )
}

/** 02 — two counter-running rows: vertical scroll becomes horizontal drift. */
function ProtocolDrift() {
  const rowA = PROTOCOLS.slice(0, 3)
  const rowB = PROTOCOLS.slice(3)

  // Each row is doubled so the marquee never runs out of content, and the
  // edge mask fades the entering/leaving words instead of hard-clipping them.
  const rows = [
    {
      items: [...rowA, ...rowA, ...rowA],
      transform: 'translateX(calc(-8% * var(--p, 0)))',
    },
    {
      items: [...rowB, ...rowB, ...rowB],
      transform: 'translateX(calc(-8% * var(--p, 0) - 8%))',
    },
  ]

  return (
    <div className='space-y-2'>
      {rows.map((row, rowIndex) => (
        <div
          key={rowIndex}
          style={{ maskImage: EDGE_FADE, WebkitMaskImage: EDGE_FADE }}
          className='overflow-hidden'
        >
          <div
            style={{ transform: row.transform }}
            className='border-border/60 flex items-baseline gap-10 border-b py-3'
          >
            {row.items.map((name, position) => (
              <span
                key={`${name}-${position}`}
                className='text-3xl font-semibold tracking-[-0.035em] whitespace-nowrap md:text-5xl'
              >
                {name}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

/**
 * 03 — a spotlight: the eight capabilities share one fixed stage and hand over
 * to each other, one per slice of progress, instead of appearing as a list.
 */
function CapabilitySpotlight() {
  const { t } = useTranslation()

  return (
    <div className='relative h-[240px] overflow-hidden'>
      {CAPABILITIES.map((title, position) => {
        const style = {
          '--i': String(position),
          '--n': String(CAPABILITIES.length),
          '--x': 'calc(var(--p, 0) * var(--n) - var(--i))',
          opacity:
            'clamp(0, min(calc(var(--x) * 9), calc((1 - var(--x)) * 9)), 1)',
          transform:
            'translateY(calc(26px * (1 - clamp(0, calc(var(--x) * 9), 1))))',
        } as CSSProperties

        return (
          <div key={title} style={style} className='absolute inset-0 flex flex-col justify-center'>
            <span className='text-primary/70 font-mono text-[11px] tracking-[0.2em] tabular-nums'>
              {String(position + 1).padStart(2, '0')} /
              {String(CAPABILITIES.length).padStart(2, '0')}
            </span>
            <span className='mt-3 text-[clamp(2rem,5vw,3.5rem)] leading-[1.05] font-semibold tracking-[-0.035em]'>
              {t(title)}
            </span>
          </div>
        )
      })}
    </div>
  )
}

/** 04 — a wide track pans left as the reader scrolls, the rule traces it. */
function StepsPan() {
  const { t } = useTranslation()

  return (
    <div>
      <div className='bg-border/60 relative h-px overflow-hidden'>
        <div
          aria-hidden
          style={{ transform: 'scaleX(clamp(0, calc(var(--p, 0) * 1.25), 1))' }}
          className='bg-primary absolute inset-0 origin-left'
        />
      </div>
      <div
        style={{ maskImage: EDGE_FADE, WebkitMaskImage: EDGE_FADE }}
        className='overflow-hidden pt-8'
      >
        <div
          style={{ transform: 'translateX(calc(-36% * var(--p, 0)))' }}
          className='flex gap-8'
        >
          {STEPS.map((step, position) => (
            <div key={step} className='w-[min(70vw,26rem)] shrink-0'>
              <span className='text-muted-foreground font-mono text-[10px] tracking-[0.2em] tabular-nums'>
                {String(position + 1).padStart(2, '0')}
              </span>
              <span className='mt-3 block text-[clamp(1.75rem,4vw,3rem)] leading-[1.05] font-semibold tracking-[-0.03em]'>
                {t(step)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function Chapters() {
  const { t } = useTranslation()
  const trackRef = useRef<HTMLDivElement>(null)

  return (
    <div ref={trackRef} className='relative'>
      <ChapterRail trackRef={trackRef} />

      <Scene index='02' label={t('Endpoint')}>
        <ProtocolDrift />
      </Scene>

      <Scene index='03' label={t('Core Features')}>
        <CapabilitySpotlight />
      </Scene>

      <Scene index='04' label={t('How It Works')}>
        <StepsPan />
      </Scene>
    </div>
  )
}
