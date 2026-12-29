'use client';

import React, { useEffect, useState } from 'react';
import apiClient, { errorMessage } from '@/lib/api';
import { getCurrentUser, storeUser } from '@/lib/session';
import { t } from '@/lib/i18n';

/** Lets a user ask for their account to be deleted, or take the request back. */
export default function DeleteAccount() {
  const [requested, setRequested] = useState(false);
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => setRequested(Boolean(getCurrentUser()?.deletion_requested)), []);

  const send = async (request: Promise<{ data: { user: object } }>) => {
    setBusy(true);
    setError('');
    try {
      const { data } = await request;
      storeUser(data.user);
      setRequested(Boolean(getCurrentUser()?.deletion_requested));
      setOpen(false);
      setPassword('');
    } catch (err) {
      setError(errorMessage(err, t('We could not send your request. Please try again.')));
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    send(apiClient.post('/auth/delete-account/', { password }));
  };

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
      <h3 className="font-semibold text-gray-900 dark:text-white">{t('Delete your account')}</h3>
      <p className="mt-1 max-w-xl text-sm text-gray-500 dark:text-gray-400">
        {requested
          ? t('We have your request. Our team will delete your account and your health information. You can still change your mind before then.')
          : t('Our team will delete your account and your health information. Download your readings first if you want to keep them.')}
      </p>

      {error && <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-300">{error}</p>}

      {requested ? (
        <button onClick={() => send(apiClient.delete('/auth/delete-account/'))} disabled={busy} className="mt-4 rounded-full border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-900 hover:border-gray-900 disabled:opacity-60 dark:border-gray-700 dark:text-white dark:hover:border-white">
          {t('Keep my account')}
        </button>
      ) : open ? (
        <form onSubmit={submit} className="mt-4 max-w-sm">
          <label htmlFor="delete-password" className="block text-sm font-medium text-gray-700 dark:text-gray-300">{t('Enter your password to confirm')}</label>
          <input
            id="delete-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-2 w-full rounded-lg border border-gray-300 bg-white p-2.5 text-gray-900 outline-none focus:ring-2 focus:ring-primary dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          />
          <div className="mt-3 flex gap-2">
            <button type="submit" disabled={busy} className="rounded-full bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">
              {t('Ask for deletion')}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="rounded-full px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-white/10">
              {t('Cancel')}
            </button>
          </div>
        </form>
      ) : (
        <button onClick={() => setOpen(true)} className="mt-4 rounded-full px-5 py-2.5 text-sm font-semibold text-red-600 ring-1 ring-inset ring-red-200 hover:bg-red-50 dark:text-red-300 dark:ring-red-400/30 dark:hover:bg-red-400/10">
          {t('Delete my account')}
        </button>
      )}
    </section>
  );
}
