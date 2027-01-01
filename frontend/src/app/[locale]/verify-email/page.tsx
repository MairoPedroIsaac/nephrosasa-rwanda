'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, MailCheck, MailX } from 'lucide-react';
import apiClient, { errorMessage } from '@/lib/api';
import { getCurrentUser, storeUser } from '@/lib/session';
import { t } from '@/lib/i18n';

/** Where the link in the "confirm your email" message leads. */
function VerifyEmail() {
  const token = useSearchParams().get('token') || '';
  const [state, setState] = useState<'checking' | 'done' | 'failed'>('checking');
  const [error, setError] = useState('');
  const [home, setHome] = useState<string | null>(null);

  useEffect(() => {
    const user = getCurrentUser();
    if (user) setHome(`/en/${user.user_type === 'DOCTOR' ? 'doctor' : 'patient'}/dashboard`);
    apiClient
      .post('/auth/verify-email/', { token })
      .then(() => {
        if (user) storeUser({ email_verified: true });
        setState('done');
      })
      .catch((err) => {
        setError(errorMessage(err, t('We could not check this link. Please try again in a few minutes.')));
        setState('failed');
      });
  }, [token]);

  const Icon = state === 'failed' ? MailX : MailCheck;

  return (
    <div className="grid min-h-[70vh] place-items-center bg-gray-50 px-4 py-16 dark:bg-ink">
      <div className="max-w-md text-center" role="status">
        <Icon size={30} className={`mx-auto ${state === 'failed' ? 'text-red-500' : 'text-primary'}`} />
        <h1 className="mt-6 font-display text-3xl font-bold text-gray-900 dark:text-white">
          {state === 'checking' ? t('Checking your link...') : state === 'done' ? t('Your email is confirmed.') : t('This link did not work.')}
        </h1>
        {state === 'done' && <p className="mt-3 text-gray-500 dark:text-gray-400">{t('Thank you. We can now reach you if you ever need to reset your password.')}</p>}
        {state === 'failed' && <p className="mt-3 text-gray-500 dark:text-gray-400">{error}</p>}
        {state !== 'checking' && (
          <Link href={home ?? '/en/login'} className="group mt-8 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 font-semibold text-white hover:bg-primary-dark">
            {home ? t('Open your dashboard') : t('Log in')} <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
          </Link>
        )}
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmail />
    </Suspense>
  );
}
