'use client';

import { useState } from 'react';
import { MailCheck } from 'lucide-react';
import apiClient, { errorMessage } from '@/lib/api';
import type { User } from '@/lib/session';
import { t } from '@/lib/i18n';

/** Asks people to confirm their email address, and can send the message again. */
export default function EmailCheckBanner({ user }: { user: User | null }) {
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  if (!user || user.email_verified !== false) return null;

  const send = async () => {
    setBusy(true);
    try {
      await apiClient.post('/auth/verify-email/send/');
      setStatus(t('Sent. Please check your inbox and your spam folder.'));
    } catch (error) {
      setStatus(errorMessage(error, t('We could not send the email. Please try again later.')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 dark:border-white/10 dark:bg-gray-900 dark:text-gray-300 sm:px-6 lg:px-8">
      <MailCheck size={17} className="flex-shrink-0 text-primary" />
      <p role="status">{status || t('Please confirm your email address with the link we sent you.')}</p>
      {!status && (
        <button onClick={send} disabled={busy} className="font-semibold text-primary hover:underline disabled:opacity-60">
          {busy ? t('Sending...') : t('Send it again')}
        </button>
      )}
    </div>
  );
}
