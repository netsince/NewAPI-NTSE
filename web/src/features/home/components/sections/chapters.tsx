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

/**
 * Scroll progress is published as a single CSS custom property (`--p`) on the
 * scene, and every layer derives its own transform from it in CSS (calc/min/
 * max). That keeps one subscriber per scene instead of one animated element
 * per layer, and avoids binding MotionValues to element styles.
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

const LAYER_STYLE: CSSProperties = {
  transform: 'translateY(calc(70px - 140px * var(--p, 0)))',
  opacity: 'calc(min(1, var(--p, 0) * 5) * (1 - max(0, var(--p, 0) - 0.86) * 7))',
}

interface ChapterProps {
  index: string
  label: string
  children: ReactNode
}

/** A pinned scene: the section is taller than the viewport, the inner block
 * sticks, and `--p` runs 0 → 1 across the pinned stretch. */
function Chapter({ index, label, children }: ChapterProps) {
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

          <div style={LAYER_STYLE} className='mt-10'>
            {children}
          </div>
        </div>
      </div>
    </section>
  )
}

interface RevealProps {
  order: number
  total: number
  className?: string
  children: ReactNode
}

/** Each row owns a slice of the scene's progress; CSS does the interpolation. */
function Reveal({ order, total, className, children }: RevealProps) {
  const from = 0.08 + (order / total) * 0.45
  const style = {
    '--from': from.toFixed(4),
    opacity: 'clamp(0, calc((var(--p, 0) - var(--from)) / 0.1), 1)',
    transform:
      'translateY(calc(20px - 20px * clamp(0, calc((var(--p, 0) - var(--from)) / 0.1), 1)))',
  } as CSSProperties

  return (
    <div style={style} className={className}>
      {children}
    </div>
  )
}

export function Chapters() {
  const { t } = useTranslation()
  const trackRef = useRef<HTMLDivElement>(null)

  return (
    <div ref={trackRef} className='relative'>
      <ChapterRail trackRef={trackRef} />

      <Chapter index='02' label={t('Endpoint')}>
        <ul className='space-y-1'>
          {PROTOCOLS.map((name, position) => (
            <Reveal
              key={name}
              order={position}
              total={PROTOCOLS.length}
              className='border-border/60 border-b py-2'
            >
              <div className='flex items-baseline justify-between gap-6'>
                <span className='text-2xl font-semibold tracking-[-0.03em] md:text-4xl'>
                  {name}
                </span>
                <span className='text-muted-foreground font-mono text-[10px] tracking-[0.18em] uppercase'>
                  {String(position + 1).padStart(2, '0')}
                </span>
              </div>
            </Reveal>
          ))}
        </ul>
      </Chapter>

      <Chapter index='03' label={t('Core Features')}>
        <ul className='grid grid-cols-1 gap-x-10 gap-y-4 sm:grid-cols-2'>
          {CAPABILITIES.map((title, position) => (
            <Reveal
              key={title}
              order={position}
              total={CAPABILITIES.length}
              className='flex items-baseline gap-3'
            >
              <span className='text-primary/70 font-mono text-[10px] tabular-nums'>
                {String(position + 1).padStart(2, '0')}
              </span>
              <span className='text-lg tracking-[-0.01em]'>{t(title)}</span>
            </Reveal>
          ))}
        </ul>
      </Chapter>

      <Chapter index='04' label={t('How It Works')}>
        <div className='relative'>
          <div
            aria-hidden
            style={{
              transform: 'scaleX(clamp(0, calc((var(--p, 0) - 0.1) / 0.55), 1))',
            }}
            className='bg-primary/50 absolute top-0 left-0 h-px w-full origin-left'
          />
          <ol className='grid grid-cols-1 pt-6 md:grid-cols-3'>
            {STEPS.map((step, position) => (
              <Reveal
                key={step}
                order={position}
                total={STEPS.length}
                className='py-4 md:px-6 md:first:pl-0'
              >
                <span className='text-muted-foreground font-mono text-[10px] tracking-[0.18em] tabular-nums'>
                  {String(position + 1).padStart(2, '0')}
                </span>
                <span className='mt-2 block text-2xl font-medium tracking-[-0.02em] md:text-3xl'>
                  {t(step)}
                </span>
              </Reveal>
            ))}
          </ol>
        </div>
      </Chapter>
    </div>
  )
}
