'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Info,
  QrCode,
  CreditCard,
  ArrowRight,
  ArrowUpRight,
  HeartPulse,
  Stethoscope,
  Plus,
} from 'lucide-react';
import { getCurrentUser, isAuthenticated } from '@/lib/auth';
import apiClient from '@/lib/api';
import { BLOOD_SUGAR_UNIT, isBloodSugarHigh } from '@/lib/vitals';
import TrendChart from '@/components/dashboard/TrendChart';
import { dateLocale, t } from '@/lib/i18n';

/**
 * PATIENT DASHBOARD PAGE
 * Overview of the patient's readings and next steps
 */

interface VitalsRecord {
  id: number;
  recorded_at: string;
  systolic_bp: number;
  diastolic_bp: number;
  blood_sugar: number;
}

const bpTone = (s: number, d: number) => {
  if (s > 140 || d > 90) return { label: t('High'), cls: 'text-red-600 dark:text-red-400', bar: 'bg-red-500' };
  if (s > 130 || d > 85) return { label: t('Elevated'), cls: 'text-amber-600 dark:text-amber-400', bar: 'bg-amber-400' };
  return { label: t('Normal'), cls: 'text-emerald-600 dark:text-emerald-400', bar: 'bg-emerald-500' };
};

const fmtDate = (iso: string, opts: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleDateString(dateLocale(), opts);

export default function PatientDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<ReturnType<typeof getCurrentUser>>(null);
  const [loading, setLoading] = useState(true);
  const [recentVitals, setRecentVitals] = useState<VitalsRecord[]>([]);
  const [failed, setFailed] = useState(false);
  const [isInfoExpanded, setIsInfoExpanded] = useState(false);

  const fetchVitalsHistory = async () => {
    setFailed(false);
    try {
      const response = await apiClient.get('/vitals/history/');
      setRecentVitals(response.data);
    } catch (error) {
      console.error('Failed to fetch vitals history', error);
      setFailed(true);
    }
  };

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/en/login');
      return;
    }
    const currentUser = getCurrentUser();
    if (currentUser?.user_type !== 'PATIENT') {
      router.push('/en/doctor/dashboard');
      return;
    }
    setUser(currentUser);
    fetchVitalsHistory().finally(() => setLoading(false));
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-gray-200 border-t-primary dark:border-white/10 dark:border-t-primary" />
          <p className="text-sm text-gray-500">{t('Loading dashboard...')}</p>
        </div>
      </div>
    );
  }

  // Never show "no readings" when we simply could not load them
  if (failed) {
    return (
      <div className="grid min-h-[80vh] place-items-center px-4 text-center">
        <div role="alert">
          <h1 className="font-display text-3xl font-bold text-gray-900 dark:text-white">{t('We could not load your readings.')}</h1>
          <p className="mt-3 text-gray-500 dark:text-gray-400">{t('They are still saved. Please check your connection and try again.')}</p>
          <button
            onClick={() => {
              setLoading(true);
              fetchVitalsHistory().finally(() => setLoading(false));
            }}
            className="mt-6 rounded-full bg-primary px-6 py-3 font-semibold text-white hover:bg-primary-dark"
          >
            {t('Try again')}
          </button>
        </div>
      </div>
    );
  }

  const latest = recentVitals[0];
  const latestBp = latest && bpTone(latest.systolic_bp, latest.diastolic_bp);
  // Oldest first for the chart, last 8 readings
  const chartData = [...recentVitals].slice(0, 8).reverse();
  const isNew = user?.is_first_login || !user?.last_login;

  return (
    <div className="pb-16">
      {/* Page header */}
      <header className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 lg:pt-12 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6">
        <div>
          <p translate="no" className="notranslate font-mono text-xs uppercase tracking-[0.14em] text-gray-500">
            {new Date().toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
          <h1 className="mt-3 font-display text-4xl sm:text-5xl font-extrabold tracking-tightest text-gray-900 dark:text-white">
            {isNew ? t('Welcome to NephroSasa') : t('Welcome back')}, {user?.first_name}.
          </h1>
          <p className="mt-2 text-gray-500 dark:text-gray-400">{t('Proactively monitoring your kidney health.')}</p>
        </div>
        <Link
          href="/en/patient/log-vitals"
          className="group inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-primary-dark hover:shadow-[0_14px_30px_-12px_rgba(59,130,246,0.7)]"
        >
          <Plus size={18} />
          {t('Log Vitals Now')}
        </Link>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Blood pressure panel */}
        <section className="xl:col-span-2 relative overflow-hidden rounded-3xl bg-ink text-white dark:ring-1 dark:ring-white/10">
          <div className="absolute inset-0 opacity-[0.06] [background-image:linear-gradient(rgba(255,255,255,.7)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.7)_1px,transparent_1px)] [background-size:40px_40px] [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_70%)]" />
          <div className="relative p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p translate="no" className="notranslate font-mono text-[11px] uppercase tracking-[0.14em] text-white/50">{t('Latest blood pressure')}</p>
                {latest ? (
                  <h2 translate="no" className="notranslate mt-2 sm:mt-3 font-display text-4xl sm:text-6xl font-extrabold tracking-tightest tabular">
                    {latest.systolic_bp}/{latest.diastolic_bp}
                    <span className="ml-2 text-lg font-medium tracking-normal text-white/50">mmHg</span>
                  </h2>
                ) : (
                  <h2 className="mt-3 font-display text-3xl sm:text-4xl font-extrabold tracking-tightest">{t('No data available yet')}</h2>
                )}
              </div>
              <button
                onClick={() => setIsInfoExpanded(!isInfoExpanded)}
                className={`grid h-9 w-9 flex-shrink-0 place-items-center rounded-full transition-colors ${isInfoExpanded ? 'bg-white text-ink' : 'bg-white/10 text-white/70 hover:bg-white/20 hover:text-white'}`}
                title={t('What does this mean?')}
                aria-expanded={isInfoExpanded}
              >
                <Info size={17} />
              </button>
            </div>

            {latest ? (
              <>
                <div className="mt-5 sm:mt-6 grid grid-cols-1 sm:grid-cols-[220px_1fr] gap-5 sm:gap-10 items-end">
                  <div>
                    <p className="flex items-center gap-2 font-semibold">
                      <span className={`h-2.5 w-2.5 rounded-full ${latestBp?.bar}`} /> {latestBp?.label}
                    </p>
                    <p className="mt-1 text-sm text-white/60">
                      {t('Last reading')}{' '}<span className="ml-1 font-mono text-white">{fmtDate(latest.recorded_at, { day: 'numeric', month: 'short' })}</span>
                    </p>
                  </div>
                  <div className="min-w-0">
                    <div className="mb-2 flex items-center gap-4 text-xs text-white/60">
                      <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-primary-light" />{t('Systolic')}</span>
                      <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-white/50" />{t('Diastolic')}</span>
                      <span className="flex items-center gap-1.5"><i className="h-px w-3 border-t border-dashed border-red-400" />{t('140 limit')}</span>
                    </div>
                    <TrendChart
                      dark
                      height={150}
                      series={[
                        { label: t('Systolic'), color: '#60A5FA', values: chartData.map((r) => r.systolic_bp) },
                        { label: t('Diastolic'), color: 'rgba(255,255,255,0.55)', values: chartData.map((r) => r.diastolic_bp) },
                      ]}
                      threshold={{ value: 140, label: '140' }}
                      labels={chartData.length > 1 ? [fmtDate(chartData[0].recorded_at, { day: 'numeric', month: 'short' }), fmtDate(chartData[chartData.length - 1].recorded_at, { day: 'numeric', month: 'short' })] : []}
                    />
                  </div>
                </div>

              </>
            ) : (
              <div className="mt-4 max-w-md">
                <p className="text-white/60">{t('Log your first blood pressure and sugar reading to start your health history.')}</p>
                <Link href="/en/patient/log-vitals" className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-ink transition-transform hover:-translate-y-0.5">
                  <HeartPulse size={16} />{' '}{t('Log your first reading')}
                </Link>
              </div>
            )}

            {isInfoExpanded && (
              <p className="mt-6 border-t border-white/10 pt-4 text-xs leading-relaxed text-white/50">
                <span className="font-semibold text-white/70">{t('Medical Disclaimer:')}</span>{' '}{t('These are the readings you entered. They are not a clinical diagnosis. Always consult your registered nephrologist or healthcare provider for medical advice.')}
              </p>
            )}
          </div>
        </section>

        {/* Health ID card */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-primary-dark to-ink-2 p-6 sm:p-7 text-white flex flex-col">
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full border border-white/15" />
          <div className="absolute -right-4 -top-4 h-32 w-32 rounded-full border border-white/10" />
          <div className="relative flex items-center justify-between">
            <p translate="no" className="notranslate font-mono text-[11px] uppercase tracking-[0.14em] text-white/70">{t('NephroSasa Health ID')}</p>
            <span className="rounded-full bg-white/15 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider">{t('Active')}</span>
          </div>
          <p className="relative mt-10 font-display text-2xl font-bold leading-tight">
            {user?.first_name} {user?.last_name}
          </p>
          <p className="relative mt-1 font-mono text-lg tracking-[0.2em] text-white/80">NSR-{user?.id || '00000'}</p>
          <div className="relative mt-auto pt-8 flex items-center justify-between gap-3">
            <p className="text-sm text-white/70 max-w-[12rem]">{t('Show your record to a verified doctor.')}</p>
            <Link href="/en/patient/share-record" className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-2xl bg-white text-ink transition-transform hover:scale-105" aria-label={t('Share Health Record')}>
              <QrCode size={22} />
            </Link>
          </div>
        </section>
      </div>

      {/* Latest readings strip */}
      {latest && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 rounded-3xl border border-gray-200 bg-white dark:border-white/10 dark:bg-gray-900">
            {[
              { k: t('Blood Pressure'), v: `${latest.systolic_bp}/${latest.diastolic_bp}`, u: 'mmHg', note: bpTone(latest.systolic_bp, latest.diastolic_bp) },
              { k: t('Blood Sugar'), v: `${latest.blood_sugar}`, u: BLOOD_SUGAR_UNIT, note: isBloodSugarHigh(latest.blood_sugar) ? { label: t('Above target'), cls: 'text-amber-600 dark:text-amber-400' } : { label: t('In range'), cls: 'text-emerald-600 dark:text-emerald-400' } },
              { k: t('Readings logged'), v: `${recentVitals.length}`, u: t('total'), note: { label: `${t('Since')} ${fmtDate(recentVitals[recentVitals.length - 1].recorded_at, { month: 'short', year: 'numeric' })}`, cls: 'text-gray-500' } },
            ].map((m, i) => (
              <div key={m.k} className={`p-6 ${i > 0 ? 'border-t sm:border-t-0 sm:border-l border-gray-200 dark:border-white/10' : ''}`}>
                <p className="text-sm text-gray-500 dark:text-gray-400">{m.k}</p>
                <p translate="no" className="notranslate mt-2 font-mono text-3xl tracking-tight text-gray-900 dark:text-white tabular">
                  {m.v}<span className="ml-1.5 text-sm text-gray-400">{m.u}</span>
                </p>
                <p className={`mt-1 text-sm font-medium ${m.note.cls}`}>{m.note.label}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Recent vitals */}
        <section className="xl:col-span-2 rounded-3xl border border-gray-200 bg-white dark:border-white/10 dark:bg-gray-900 overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-6 pt-6 pb-4">
            <h2 className="font-display text-xl font-bold text-gray-900 dark:text-white">{t('Recent Vitals History')}</h2>
            <Link href="/en/patient/records" className="group inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
              {t('View All Records')}{' '}<ArrowUpRight size={15} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </div>
          {recentVitals.length === 0 ? (
            <div className="mx-6 mb-6 rounded-2xl border border-dashed border-gray-200 dark:border-white/10 py-12 text-center">
              <p className="font-medium text-gray-700 dark:text-gray-300">{t('No history available')}</p>
              <p className="mt-1 text-sm text-gray-500">{t('Your readings will show here after you log them.')}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-y border-gray-100 dark:border-white/5 bg-gray-50/70 dark:bg-white/[0.02]">
                    <th className="px-6 py-3 font-mono text-[11px] font-medium uppercase tracking-wider text-gray-500">{t('Date & Time')}</th>
                    <th className="px-6 py-3 font-mono text-[11px] font-medium uppercase tracking-wider text-gray-500">{t('Blood Pressure')}</th>
                    <th className="px-6 py-3 font-mono text-[11px] font-medium uppercase tracking-wider text-gray-500">{t('Blood Sugar')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                  {recentVitals.slice(0, 6).map((record) => {
                    const tone = bpTone(record.systolic_bp, record.diastolic_bp);
                    return (
                      <tr key={record.id} className="transition-colors hover:bg-gray-50 dark:hover:bg-white/[0.03]">
                        <td className="px-6 py-4">
                          <p className="font-medium text-gray-900 dark:text-white">{fmtDate(record.recorded_at, { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                          <p translate="no" className="notranslate mt-0.5 font-mono text-xs text-gray-500">{new Date(record.recorded_at).toLocaleTimeString(dateLocale(), { hour: '2-digit', minute: '2-digit' })}</p>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <span className={`h-8 w-1 rounded-full ${tone.bar}`} />
                            <div>
                              <p translate="no" className="notranslate font-mono text-gray-900 dark:text-white tabular">{record.systolic_bp}/{record.diastolic_bp} <span className="text-xs text-gray-400">mmHg</span></p>
                              <p className={`text-xs font-medium ${tone.cls}`}>{tone.label}</p>
                            </div>
                          </div>
                        </td>
                        <td translate="no" className="notranslate px-6 py-4 font-mono text-gray-700 dark:text-gray-300 tabular">
                          {record.blood_sugar} <span className="text-xs text-gray-400">{BLOOD_SUGAR_UNIT}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Quick actions */}
        <section className="rounded-3xl border border-gray-200 bg-white dark:border-white/10 dark:bg-gray-900 p-2">
          <h2 className="px-4 pt-4 pb-2 font-display text-xl font-bold text-gray-900 dark:text-white">{t('Quick Actions')}</h2>
          {[
            { href: '/en/patient/consult', icon: Stethoscope, title: t('Consult Nephrologist'), sub: t('Book a session with a verified specialist') },
            { href: '/en/patient/share-record', icon: QrCode, title: t('Share Health Record'), sub: t('Create a QR code, or remove a doctor') },
            { href: '/en/patient/payments', icon: CreditCard, title: t('Payments'), sub: t('Mobile money is coming soon') },
          ].map((a) => (
            <Link key={a.href} href={a.href} className="group flex items-center gap-4 rounded-2xl p-4 transition-colors hover:bg-gray-50 dark:hover:bg-white/[0.04]">
              <span className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-white">
                <a.icon size={19} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-gray-900 dark:text-white">{a.title}</span>
                <span className="block text-sm text-gray-500 dark:text-gray-400">{a.sub}</span>
              </span>
              <ArrowRight size={17} className="text-gray-300 transition-all group-hover:translate-x-1 group-hover:text-primary dark:text-gray-600" />
            </Link>
          ))}
        </section>
      </div>
    </div>
  );
}
