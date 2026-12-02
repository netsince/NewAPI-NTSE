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
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ShieldAlert } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { api } from '@/lib/api'

type GuardRow = {
  ip: string
  day: string
  count: number
  locked_until: number
}

async function fetchGuards(): Promise<GuardRow[]> {
  const res = await api.get('/api/register-ip-guard/')
  return res.data?.data?.items ?? []
}

/**
 * Registration lock list for administrators.
 *
 * An IP that registers more than the daily allowance is locked for a day; the
 * only way out is here, so the list opens on the locked addresses and unlocking
 * clears both the lock and the day's count.
 */
export function RegisterIpGuardDialog() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const queryClient = useQueryClient()
  const { data, isFetching } = useQuery({
    queryKey: ['register-ip-guard'],
    queryFn: fetchGuards,
    enabled: open,
  })

  const unlock = async (ip: string) => {
    setBusy(ip)
    try {
      const res = await api.post('/api/register-ip-guard/unlock', { ip })
      if (res.data?.success) {
        toast.success(t('Unlocked'))
        await queryClient.invalidateQueries({ queryKey: ['register-ip-guard'] })
      } else {
        toast.error(res.data?.message || t('Failed to unlock'))
      }
    } catch {
      toast.error(t('Failed to unlock'))
    } finally {
      setBusy(null)
    }
  }

  const rows = data ?? []

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button variant='outline' size='sm' className='gap-1.5' />}
      >
        <ShieldAlert className='size-4' />
        {t('Registration lock')}
      </DialogTrigger>
      <DialogContent className='max-w-2xl'>
        <DialogHeader>
          <DialogTitle>{t('Registration lock')}</DialogTitle>
          <DialogDescription>
            {t(
              'Addresses that used up the daily registration allowance. Unlocking clears the lock and the day\'s count.'
            )}
          </DialogDescription>
        </DialogHeader>

        {isFetching && rows.length === 0 ? (
          <p className='text-muted-foreground py-6 text-sm'>
            {t('Loading...')}
          </p>
        ) : rows.length === 0 ? (
          <p className='text-muted-foreground py-6 text-sm'>
            {t('No locked addresses.')}
          </p>
        ) : (
          <div className='max-h-[60vh] overflow-y-auto'>
            <table className='w-full text-sm'>
              <thead className='text-muted-foreground text-xs'>
                <tr className='border-b text-left'>
                  <th className='py-2 pr-3 font-medium'>{t('IP')}</th>
                  <th className='py-2 pr-3 font-medium'>{t('Registrations')}</th>
                  <th className='py-2 pr-3 font-medium'>{t('Locked until')}</th>
                  <th className='py-2 font-medium' />
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const locked = row.locked_until * 1000 > Date.now()
                  return (
                    <tr key={row.ip} className='border-b last:border-0'>
                      <td className='py-2 pr-3 font-mono'>{row.ip}</td>
                      <td className='py-2 pr-3 tabular-nums'>{row.count}</td>
                      <td className='py-2 pr-3 tabular-nums'>
                        {locked
                          ? new Date(row.locked_until * 1000).toLocaleString()
                          : '-'}
                      </td>
                      <td className='py-2 text-right'>
                        <Button
                          variant='outline'
                          size='sm'
                          disabled={busy === row.ip}
                          onClick={() => unlock(row.ip)}
                        >
                          {t('Unlock')}
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
