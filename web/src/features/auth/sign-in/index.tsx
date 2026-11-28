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
import { Link, useSearch } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { useStatus } from '@/hooks/use-status'

import { AuthLayout } from '../auth-layout'
import { TermsFooter } from '../components/terms-footer'
import { UserAuthForm } from './components/user-auth-form'

export function SignIn() {
  const { t } = useTranslation()
  const { redirect } = useSearch({ from: '/(auth)/sign-in' })
  const { status } = useStatus()

  return (
    <AuthLayout>
      <div className='w-full'>
        <div className='flex items-center gap-2 font-mono text-[10.5px] tracking-[0.16em] uppercase'>
          <span className='text-primary'>01</span>
          <span aria-hidden className='bg-border h-px w-6' />
          <span className='text-muted-foreground'>{t('Console')}</span>
        </div>

        <h2 className='mt-5 text-[1.75rem] leading-[1.1] font-semibold tracking-[-0.03em]'>
          {t('Sign in')}
        </h2>

        {!status?.self_use_mode_enabled &&
          status?.register_enabled !== false && (
            <p className='text-muted-foreground mt-2 text-sm'>
              {t("Don't have an account?")}{' '}
              <Link
                to='/sign-up'
                className='text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground'
              >
                {t('Sign up')}
              </Link>
            </p>
          )}
      </div>

      <div className='mt-8'>
        <UserAuthForm redirectTo={redirect} />
      </div>

      <TermsFooter
        variant='sign-in'
        status={status}
        className='text-muted-foreground mt-8 text-center text-xs'
      />
    </AuthLayout>
  )
}
