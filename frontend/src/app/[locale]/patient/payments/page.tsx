'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { t } from '@/lib/i18n';

export default function PaymentsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:px-6 lg:px-8 lg:pt-12">
      <h1 className="font-display text-4xl font-extrabold tracking-tightest text-gray-900 dark:text-white sm:text-5xl">{t('Payments')}</h1>
      <p className="mt-2 max-w-2xl text-gray-500 dark:text-gray-400">
        {t('You cannot pay through NephroSasa Rwanda yet. Please pay your clinic or doctor directly, and never send money to a number that claims to be ours.')}
      </p>

      <section className="mt-8 rounded-3xl border border-gray-200 bg-white p-6 dark:border-white/10 dark:bg-gray-900 sm:p-8">
        <h2 className="font-display text-2xl font-bold text-gray-900 dark:text-white">{t('Coming soon')}</h2>
        <ul className="mt-5 divide-y divide-gray-100 dark:divide-white/5">
          <li className="flex items-center justify-between gap-4 py-4">
            <span className="text-gray-700 dark:text-gray-300">{t('Pay for a consultation from your phone')}</span>
            <span className="rounded bg-[#ffcc00] px-3 py-1 text-sm font-bold text-black">MTN MoMo</span>
          </li>
          <li className="flex items-center justify-between gap-4 py-4">
            <span className="text-gray-700 dark:text-gray-300">{t('Pay for a consultation from your phone')}</span>
            <span className="rounded bg-[#e60000] px-3 py-1 text-sm font-bold text-white">Airtel Money</span>
          </li>
        </ul>
      </section>

      <Link href="/en/patient/consult" className="group mt-8 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 font-semibold text-white hover:bg-primary-dark">
        {t('Book a consultation')}{' '}<ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
      </Link>
    </div>
  );
}
