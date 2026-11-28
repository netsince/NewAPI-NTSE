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

interface TraceRow {
  path: string
  upstream: string
  ms: number
  width: number
}

/**
 * Illustrative routing samples for the landing page.
 *
 * Deliberately static: this is a diagram of how one incoming path resolves to
 * different upstreams, not a live metric feed. The panel is labelled as a
 * sample so it is never mistaken for real traffic.
 */
const TRACE_ROWS: TraceRow[] = [
  {
    path: '/v1/chat/completions',
    upstream: 'openai/gpt-5',
    ms: 412,
    width: 34,
  },
  {
    path: '/v1/chat/completions',
    upstream: 'anthropic/claude-sonnet-4',
    ms: 908,
    width: 72,
  },
  {
    path: '/v1/chat/completions',
    upstream: 'google/gemini-3-pro',
    ms: 631,
    width: 52,
  },
  {
    path: '/v1/images/generations',
    upstream: 'openai/gpt-image',
    ms: 2480,
    width: 100,
  },
]

export function RequestTrace() {
  const { t } = useTranslation()

  return (
    <div className='border border-border bg-muted/20'>
      <div className='flex items-center justify-between gap-3 border-b border-border px-4 py-2.5'>
        <span className='font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground'>
          {t('Request')}
        </span>
        <span className='font-mono text-[10.5px] tracking-[0.08em] text-muted-foreground'>
          POST
        </span>
      </div>

      <ul className='divide-y divide-border'>
        {TRACE_ROWS.map((row) => (
          <li key={`${row.path}-${row.upstream}`} className='px-4 py-3'>
            <div className='flex items-baseline justify-between gap-3'>
              <span className='text-foreground truncate font-mono text-[11.5px]'>
                {row.path}
              </span>
              <span className='text-muted-foreground shrink-0 font-mono text-[11.5px] tabular-nums'>
                {row.ms} ms
              </span>
            </div>
            <div className='text-muted-foreground mt-1 truncate font-mono text-[11.5px]'>
              → {row.upstream}
            </div>
            <div aria-hidden className='bg-border mt-2.5 h-0.5 w-full'>
              <div
                className='bg-primary h-full'
                style={{ width: `${row.width}%` }}
              />
            </div>
          </li>
        ))}
      </ul>

      <div className='border-t border-border px-4 py-2.5 font-mono text-[10.5px] tracking-[0.08em] text-muted-foreground'>
        base_url: /v1
      </div>
    </div>
  )
}
