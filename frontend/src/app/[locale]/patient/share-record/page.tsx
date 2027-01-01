'use client';

import React, { useCallback, useEffect, useState } from 'react';
import QRCode from 'react-qr-code';
import { AlertCircle, Check, Copy, Eye, QrCode, RefreshCw, UserMinus, UserPlus } from 'lucide-react';
import apiClient, { errorMessage } from '@/lib/api';
import { isSharingPaused } from '@/lib/sharing';
import SharingPaused from '@/components/shared/SharingPaused';
import { dateLocale, t } from '@/lib/i18n';

interface ShareLink {
  share_url: string;
  created_at: string;
  expires_at: string;
}

interface Doctor {
  id: number;
  doctor_name: string;
  specialty: string;
  added_at: string;
}

interface AccessEvent {
  id: number;
  doctor_name: string;
  action: 'access_granted' | 'record_viewed' | 'access_removed';
  created_at: string;
}

const EVENTS = {
  access_granted: { icon: UserPlus, text: 'was given access' },
  record_viewed: { icon: Eye, text: 'opened your record' },
  access_removed: { icon: UserMinus, text: 'had access removed' },
};

const when = (iso: string) =>
  new Date(iso).toLocaleString(dateLocale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const panel = 'rounded-3xl border border-gray-200 bg-white p-6 sm:p-8 dark:border-white/10 dark:bg-gray-900';

export default function ShareRecordPage() {
  const [share, setShare] = useState<ShareLink | null>(null);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [events, setEvents] = useState<AccessEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [removing, setRemoving] = useState<number | null>(null);

  const loadAccess = useCallback(async () => {
    const [doctorList, history] = await Promise.all([
      apiClient.get('/patient/doctors/'),
      apiClient.get('/patient/access-history/'),
    ]);
    setDoctors(doctorList.data);
    setEvents(history.data);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      // Doctors can still be removed while new links are paused
      const link = apiClient.get('/patient/share-link/').catch((err) => {
        if (!isSharingPaused(err)) throw err;
        setPaused(true);
        return { data: null };
      });
      const [{ data }] = await Promise.all([link, loadAccess()]);
      setShare(data || null);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [loadAccess]);

  useEffect(() => {
    load();
  }, [load]);

  // Stop showing a code the moment it expires
  useEffect(() => {
    if (!share) return;
    const timer = setTimeout(() => setShare(null), Math.max(0, new Date(share.expires_at).getTime() - Date.now()));
    return () => clearTimeout(timer);
  }, [share]);

  const run = async (action: () => Promise<void>, fallback: string) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(errorMessage(err, fallback));
    } finally {
      setBusy(false);
    }
  };

  const createLink = () =>
    run(async () => {
      const { data } = await apiClient.post('/patient/share-link/');
      setShare(data);
      setCopied(false);
    }, t('We could not create a link. Please try again.'));

  const switchOff = () =>
    run(async () => {
      await apiClient.delete('/patient/share-link/');
      setShare(null);
    }, t('We could not switch the link off. Please try again.'));

  const removeDoctor = (id: number) =>
    run(async () => {
      await apiClient.delete(`/patient/doctors/${id}/`);
      setRemoving(null);
      // Removing a doctor also switches off the current link
      setShare(null);
      await loadAccess();
    }, t('We could not remove this doctor. Please try again.'));

  const url = share ? `${window.location.origin}/en${share.share_url}` : '';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError(t('We could not copy the link. Select it and copy it yourself.'));
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-gray-200 border-t-primary dark:border-white/10 dark:border-t-primary" />
      </div>
    );
  }

  if (failed) {
    return (
      <div className="grid min-h-[80vh] place-items-center px-4 text-center">
        <div>
          <p className="text-gray-700 dark:text-gray-300">{t('We could not load your sharing settings. Please check your connection and try again.')}</p>
          <button onClick={load} className="mt-5 rounded-full bg-primary px-6 py-3 font-semibold text-white hover:bg-primary-dark">{t('Try again')}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-16">
      <header className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:px-8 lg:pt-12">
        <h1 className="font-display text-4xl font-extrabold tracking-tightest text-gray-900 dark:text-white sm:text-5xl">{t('Share your record')}</h1>
        <p className="mt-2 max-w-2xl text-gray-500 dark:text-gray-400">
          {t('Show a QR code to your doctor. Only doctors we have verified can use it, and you can remove their access at any time.')}
        </p>
      </header>

      <div className="mx-auto mt-8 max-w-6xl space-y-6 px-4 sm:px-6 lg:px-8">
        {error && (
          <div role="alert" className="flex gap-3 rounded-2xl bg-red-50 p-4 text-red-800 dark:bg-red-400/10 dark:text-red-200">
            <AlertCircle size={20} className="mt-0.5 flex-shrink-0" />
            <p className="text-sm">{error}</p>
          </div>
        )}

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.1fr_1fr]">
          {/* The link */}
          {paused ? (
            <section className={panel}>
              <SharingPaused compact message={t('New share links are switched off for now. Doctors you already gave access to are listed here.')} />
            </section>
          ) : share ? (
            <section className={panel}>
              <div className="mx-auto w-max rounded-2xl border border-gray-100 bg-white p-4">
                <QRCode value={url} size={220} title={t('QR code for your health record')} />
              </div>
              <p className="mt-6 text-center font-semibold text-gray-900 dark:text-white">
                {t('Works until')}{' '}<span className="font-mono">{when(share.expires_at)}</span>
              </p>
              <p className="mx-auto mt-1 max-w-sm text-center text-sm text-gray-500 dark:text-gray-400">
                {t('The doctor must log in to open it. Their access stays until you remove it.')}
              </p>
              <div className="mt-6 flex gap-2">
                <input
                  readOnly
                  value={url}
                  aria-label={t('Share link')}
                  onFocus={(e) => e.target.select()}
                  className="min-w-0 flex-1 rounded-full border border-gray-200 bg-gray-50 px-4 py-3 font-mono text-xs text-gray-900 dark:border-white/10 dark:bg-white/5 dark:text-white"
                />
                <button onClick={copy} className="inline-flex items-center gap-2 rounded-full border border-gray-300 px-5 text-sm font-semibold text-gray-900 hover:border-gray-900 dark:border-white/20 dark:text-white dark:hover:border-white">
                  {copied ? <Check size={16} className="text-emerald-500" /> : <Copy size={16} />}
                  {copied ? t('Copied') : t('Copy')}
                </button>
              </div>
              <div className="mt-6 flex flex-wrap gap-3 border-t border-gray-100 pt-6 dark:border-white/5">
                <button onClick={createLink} disabled={busy} className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-60 dark:text-gray-200 dark:hover:bg-white/5">
                  <RefreshCw size={16} />{' '}{t('Make a new link')}
                </button>
                <button onClick={switchOff} disabled={busy} className="rounded-full px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60 dark:text-red-300 dark:hover:bg-red-400/10">
                  {t('Switch this link off')}
                </button>
              </div>
            </section>
          ) : (
            <section className={panel}>
              <QrCode size={30} className="text-primary" />
              <h2 className="mt-5 font-display text-2xl font-bold text-gray-900 dark:text-white">{t('You are not sharing a link right now.')}</h2>
              <p className="mt-2 max-w-md text-gray-500 dark:text-gray-400">
                {t('A new link works for 24 hours. The doctor who opens it can see your name and your blood pressure, blood sugar and lab readings. They cannot change them.')}
              </p>
              <button onClick={createLink} disabled={busy} className="mt-7 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-primary-dark disabled:opacity-60">
                <QrCode size={18} /> {busy ? t('Creating...') : t('Create a QR code')}
              </button>
            </section>
          )}

          {/* Doctors */}
          <section className={panel}>
            <h2 className="font-display text-xl font-bold text-gray-900 dark:text-white">{t('Doctors with access')}</h2>
            {doctors.length === 0 ? (
              <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">{t('No doctor can open your record.')}</p>
            ) : (
              <ul className="mt-4 divide-y divide-gray-100 dark:divide-white/5">
                {doctors.map((doctor) => (
                  <li key={doctor.id} className="py-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-gray-900 dark:text-white">Dr. {doctor.doctor_name}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {doctor.specialty} · {when(doctor.added_at)}
                        </p>
                      </div>
                      {removing !== doctor.id && (
                        <button onClick={() => setRemoving(doctor.id)} className="flex-shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-400/10">
                          {t('Remove')}
                        </button>
                      )}
                    </div>
                    {removing === doctor.id && (
                      <div className="mt-3 rounded-2xl bg-gray-50 p-4 dark:bg-white/5">
                        <p className="text-sm text-gray-700 dark:text-gray-300">{t('This doctor will no longer be able to open your record. Your current link is switched off too.')}</p>
                        <div className="mt-3 flex gap-2">
                          <button onClick={() => removeDoctor(doctor.id)} disabled={busy} className="rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">
                            {t('Remove access')}
                          </button>
                          <button onClick={() => setRemoving(null)} className="rounded-full px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-200 dark:text-gray-200 dark:hover:bg-white/10">
                            {t('Keep access')}
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Access history */}
        <section className={panel}>
          <h2 className="font-display text-xl font-bold text-gray-900 dark:text-white">{t('Who opened your record')}</h2>
          {events.length === 0 ? (
            <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">{t('Nobody has opened your record yet.')}</p>
          ) : (
            <ul className="mt-4 divide-y divide-gray-100 dark:divide-white/5">
              {events.map((event) => {
                const { icon: Icon, text } = EVENTS[event.action];
                return (
                  <li key={event.id} className="flex items-center gap-4 py-3.5">
                    <Icon size={17} className="flex-shrink-0 text-gray-400" />
                    <p className="min-w-0 flex-1 text-gray-700 dark:text-gray-300">
                      <span className="font-semibold text-gray-900 dark:text-white">Dr. {event.doctor_name}</span> {t(text)}
                    </p>
                    <span className="flex-shrink-0 font-mono text-xs text-gray-500">{when(event.created_at)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
