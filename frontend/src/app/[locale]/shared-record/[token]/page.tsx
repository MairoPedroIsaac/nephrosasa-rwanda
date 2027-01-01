'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { QrCode, ArrowRight } from 'lucide-react';
import apiClient, { errorMessage } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { isSharingPaused } from '@/lib/sharing';
import { t } from '@/lib/i18n';

type State = 'opening' | 'login' | 'patient' | 'paused' | 'failed';

/** Where a patient's QR code leads. A verified doctor gets access; nobody else sees anything. */
export default function SharedRecordPage() {
  const { token } = useParams<{ token: string }>();
  const [state, setState] = useState<State>('opening');
  const [error, setError] = useState('');

  useEffect(() => {
    const user = getCurrentUser();
    if (user?.user_type !== 'DOCTOR') {
      setState(user ? 'patient' : 'login');
      return;
    }
    apiClient
      .post('/doctor/add-patient/', { token })
      // Replaces this address, so the link does not stay in the browser history
      .then(({ data }) => window.location.replace(`/en/doctor/patients/${data.id}`))
      .catch((err) => {
        setError(errorMessage(err, t('We could not open this record. Please check your connection and try again.')));
        setState(isSharingPaused(err) ? 'paused' : 'failed');
      });
  }, [token]);

  if (state === 'opening') {
    return (
      <div className="min-h-screen grid place-items-center bg-gray-50 dark:bg-ink">
        <p role="status" className="text-gray-500">{t('Opening the record...')}</p>
      </div>
    );
  }

  const views = {
    login: {
      title: t('This health record is private.'),
      text: t('Only a doctor verified by NephroSasa Rwanda can open it. Log in with your doctor account to continue.'),
      href: `/en/login?next=${encodeURIComponent(`/en/shared-record/${token}`)}`,
      action: t('Log in as a doctor'),
    },
    patient: {
      title: t('This link is for doctors.'),
      text: t('You are logged in with a patient account. Let your doctor scan the code with their own phone or computer.'),
      href: '/en/patient/share-record',
      action: t('Back to sharing'),
    },
    paused: {
      title: t('Record sharing is paused.'),
      text: t('Links to patient records are switched off for now. Please ask the patient to show you their readings in person.'),
      href: '/en/doctor/dashboard',
      action: t('Back to dashboard'),
    },
    failed: {
      title: t('This record did not open.'),
      text: error,
      href: '/en/doctor/scan-qr',
      action: t('Scan another code'),
    },
  };
  const view = views[state];

  return (
    <div className="min-h-screen grid place-items-center bg-gray-50 px-4 dark:bg-ink">
      <div className="max-w-md text-center">
        <QrCode size={30} className="mx-auto text-primary" />
        <h1 className="mt-6 font-display text-3xl font-bold text-gray-900 dark:text-white">{view.title}</h1>
        <p className="mt-3 text-gray-500 dark:text-gray-400">{view.text}</p>
        <Link href={view.href} className="group mt-8 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 font-semibold text-white hover:bg-primary-dark">
          {view.action} <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </div>
  );
}
