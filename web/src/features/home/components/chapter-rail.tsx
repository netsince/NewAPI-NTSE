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
import { useState, type RefObject } from 'react'

const CHAPTERS = ['02', '03', '04']

/**
 * Story rail: which chapter the reader is inside.
 *
 * Sits in a zero-height `sticky` box so it stays pinned while the sequence
 * scrolls past, without `position: fixed` (the page's clipped ancestor breaks
 * fixed descendants). It tracks the chapter container — a zero-height target
 * would give `useScroll` a degenerate range.
 */
export function ChapterRail({
  trackRef,
}: {
  trackRef: RefObject<HTMLDivElement | null>
}) {
  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start start', 'end end'],
  })
  const [active, setActive] = useState(0)

  useMotionValueEvent(scrollYProgress, 'change', (value) => {
    const next = Math.min(
      CHAPTERS.length - 1,
      Math.max(0, Math.floor(value * CHAPTERS.length))
    )
    setActive((previous) => (previous === next ? previous : next))
  })

  return (
    <div className='pointer-events-none sticky top-0 z-30 h-0'>
      <div className='flex h-screen items-center'>
        <ol className='ml-4 hidden flex-col gap-3 md:flex'>
          {CHAPTERS.map((id, index) => {
            const isActive = index === active
            return (
              <li key={id} className='flex items-center gap-2'>
                <span
                  aria-hidden
                  className={`h-px transition-all duration-300 ${
                    isActive ? 'bg-primary w-6' : 'bg-border w-3'
                  }`}
                />
                <span
                  className={`font-mono text-[10px] tracking-[0.18em] tabular-nums transition-colors duration-300 ${
                    isActive ? 'text-foreground' : 'text-muted-foreground/60'
                  }`}
                >
                  {id}
                </span>
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}
