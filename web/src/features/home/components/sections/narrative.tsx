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
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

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

interface PanelProps {
  index: string
  label: string
  children: ReactNode
}

/**
 * One scroll-driven chapter.
 *
 * The oversized chapter number drifts against the content as the section passes
 * the viewport, which is the only depth cue on the page; content itself lifts
 * more slowly. Both transforms are dropped under reduced motion.
 */
function Panel({ index, label, children }: PanelProps) {
  const ref = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  })

  const contentY = useTransform(scrollYProgress, [0, 1], [72, -72])
  const ghostY = useTransform(scrollYProgress, [0, 1], [150, -190])
  const ghostOpacity = useTransform(scrollYProgress, [0, 0.5, 1], [0, 1, 0])

  return (
    <div
      ref={ref}
      className='relative flex min-h-[78svh] items-center overflow-hidden border-b border-border'
    >
      <motion.span
        aria-hidden
        style={reduceMotion ? undefined : { y: ghostY, opacity: ghostOpacity }}
        className='text-foreground/[0.06] pointer-events-none absolute top-0 right-0 font-mono text-[clamp(5rem,13vw,10rem)] leading-[0.8] font-semibold tabular-nums select-none md:right-6'
      >
        {index}
      </motion.span>

      <motion.div
        style={reduceMotion ? undefined : { y: contentY }}
        className='relative mx-auto w-full max-w-6xl px-6 py-20'
      >
        <div className='flex items-center gap-2 font-mono text-[10.5px] tracking-[0.16em] uppercase'>
          <span className='text-primary'>{index}</span>
          <span aria-hidden className='bg-border h-px w-8' />
          <span className='text-muted-foreground'>{label}</span>
        </div>
        {children}
      </motion.div>
    </div>
  )
}

export function Narrative() {
  const { t } = useTranslation()

  return (
    <section aria-label={t('Core Features')}>
      <Panel index='02' label={t('Endpoint')}>
        <ul className='mt-10 flex flex-wrap items-baseline gap-x-8 gap-y-3'>
          {PROTOCOLS.map((name) => (
            <li
              key={name}
              className='text-2xl font-semibold tracking-[-0.03em] md:text-4xl'
            >
              {name}
            </li>
          ))}
        </ul>
      </Panel>

      <Panel index='03' label={t('Core Features')}>
        <ul className='bg-border mt-10 grid grid-cols-1 gap-px sm:grid-cols-2 lg:grid-cols-4'>
          {CAPABILITIES.map((title, position) => (
            <li
              key={title}
              className='bg-background flex items-baseline gap-3 px-4 py-4'
            >
              <span className='text-muted-foreground font-mono text-[10.5px] tabular-nums'>
                {String(position + 1).padStart(2, '0')}
              </span>
              <span className='text-foreground text-sm'>{t(title)}</span>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel index='04' label={t('How It Works')}>
        <ol className='bg-border mt-10 grid grid-cols-1 gap-px md:grid-cols-3'>
          {STEPS.map((step, position) => (
            <li key={step} className='bg-background px-6 py-8'>
              <span className='text-primary font-mono text-[10.5px] tracking-[0.16em] tabular-nums'>
                {String(position + 1).padStart(2, '0')}
              </span>
              <span className='text-foreground mt-3 block text-2xl font-medium tracking-[-0.02em]'>
                {t(step)}
              </span>
            </li>
          ))}
        </ol>
      </Panel>
    </section>
  )
}
