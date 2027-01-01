'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Users, ScanLine, Search } from 'lucide-react';
import apiClient from '@/lib/api';
import DoctorAccessNotice, { accessDeniedReason } from '@/components/shared/DoctorAccessNotice';
import { dateLocale, t } from '@/lib/i18n';

interface Patient {
  id: number;
  patient_name: string;
  email: string;
  added_at: string;
}

const initials = (name: string) =>
  (name || '?').split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();

export default function DoctorPatientsPage() {
  const pathname = usePathname();
  const locale = pathname.split('/')[1] || 'en';

  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [denied, setDenied] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const fetchPatients = async () => {
    setError(false);
    setLoading(true);
    try {
      const response = await apiClient.get('/doctor/my-patients/');
      setPatients(response.data);
    } catch (err) {
      const reason = accessDeniedReason(err);
      setDenied(reason);
      if (!reason) {
        console.error('Failed to fetch patients', err);
        setError(true);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients();
  }, []);

  const shown = patients.filter((p) =>
    `${p.patient_name} ${p.email}`.toLowerCase().includes(query.trim().toLowerCase())
  );
  return (
    <div className="pb-16">
      <header className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 lg:pt-12 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-gray-500">{t('Doctor portal')}</p>
          <h1 className="mt-3 font-display text-4xl sm:text-5xl font-extrabold tracking-tightest text-gray-900 dark:text-white">{t('My Patients')}</h1>
          <p className="mt-2 text-gray-500 dark:text-gray-400">{t('Patients who have shared their health records with you.')}</p>
        </div>
        <Link
          href={`/${locale}/doctor/scan-qr`}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-primary-dark"
        >
          <ScanLine size={18} />{' '}{t('Scan Patient')}
        </Link>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {loading ? (
          <div className="mt-8 space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-20 animate-pulse rounded-2xl bg-gray-100 dark:bg-white/5" />
            ))}
          </div>
        ) : denied ? (
          <DoctorAccessNotice reason={denied} />
        ) : error ? (
          <div className="mt-8 rounded-3xl border border-gray-200 bg-white p-10 text-center dark:border-white/10 dark:bg-gray-900">
            <p className="text-red-600 dark:text-red-300">{t('Failed to load patients. Please try again.')}</p>
            <button onClick={fetchPatients} className="mt-4 rounded-full border border-gray-200 px-5 py-2.5 text-sm font-semibold dark:border-white/10 dark:text-white">
              {t('Retry')}
            </button>
          </div>
        ) : patients.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center dark:border-white/10 dark:bg-gray-900">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary">
              <Users size={24} />
            </span>
            <h2 className="mt-5 font-display text-2xl font-bold text-gray-900 dark:text-white">{t('No patients yet.')}</h2>
            <p className="mx-auto mt-2 max-w-md text-gray-500 dark:text-gray-400">
              {t('When a patient shares their QR code with you and you scan it, their record will appear here.')}
            </p>
            <Link href={`/${locale}/doctor/scan-qr`} className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 font-semibold text-white dark:bg-white dark:text-ink">
              <ScanLine size={17} />{' '}{t('Scan Patient QR Code')}
            </Link>
          </div>
        ) : (
          <>
            {/* Summary */}
            <div className="mt-8 rounded-3xl bg-ink p-5 sm:p-6 text-white dark:ring-1 dark:ring-white/10">
              <p className="font-display text-4xl font-bold tracking-tight tabular">{patients.length}</p>
              <p className="mt-1 text-sm text-white/60">{patients.length === 1 ? t('Patient') : t('Patients')}{' '}{t('gave you access to their readings.')}</p>
            </div>

            {/* List */}
            <section className="mt-6 overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-white/10 dark:bg-gray-900">
              <div className="p-4 sm:p-5 border-b border-gray-100 dark:border-white/5">
                <div className="relative max-w-sm">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t('Search by name or email')}
                    className="w-full rounded-full border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/15 dark:border-white/10 dark:bg-white/5 dark:text-white"
                  />
                </div>
              </div>
              <ul className="divide-y divide-gray-100 dark:divide-white/5">
                {shown.map((p) => {
                  return (
                    <li key={p.id}>
                      <Link
                        href={`/${locale}/doctor/patients/${p.id}`}
                        className="group grid grid-cols-[auto_1fr] sm:grid-cols-[auto_1fr_auto] items-center gap-4 px-5 sm:px-6 py-4 transition-colors hover:bg-gray-50 dark:hover:bg-white/[0.03]"
                      >
                        <span className="grid h-11 w-11 place-items-center rounded-full bg-ink text-sm font-semibold text-white dark:bg-white/10">
                          {initials(p.patient_name)}
                        </span>
                        <span className="min-w-0">
                          <span translate="no" className="notranslate block truncate font-semibold text-gray-900 dark:text-white">{p.patient_name}</span>
                          <span className="block truncate text-sm text-gray-500 dark:text-gray-400">{p.email}</span>
                        </span>
                        <span className="hidden sm:block text-sm text-gray-500 dark:text-gray-400">
                          {t('Added')}{' '}{new Date(p.added_at).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' })}
                        </span>
                      </Link>
                    </li>
                  );
                })}
                {shown.length === 0 && <li className="px-6 py-10 text-center text-sm text-gray-500">{t('No patient matches “')}{query}{t('”.')}</li>}
              </ul>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
