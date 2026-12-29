'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import apiClient, { errorMessage } from '@/lib/api';
import { isSharingPaused } from '@/lib/sharing';
import { BLOOD_SUGAR_UNIT, isBloodSugarHigh } from '@/lib/vitals';
import DoctorAccessNotice, { accessDeniedReason } from '@/components/shared/DoctorAccessNotice';
import SharingPaused from '@/components/shared/SharingPaused';
import { dateLocale, t } from '@/lib/i18n';

interface Reading {
  recorded_at: string;
  systolic_bp: number;
  diastolic_bp: number;
  blood_sugar: number;
  source: 'Home' | 'Clinic';
  hba1c: number | null;
  creatinine: number | null;
  bun: number | null;
  gfr: number | null;
  sodium: number | null;
  potassium: number | null;
  hemoglobin: number | null;
}

interface PatientRecord {
  patient_name: string;
  total_entries: number;
  recent_vitals: Reading[];
}

const LABS = [
  { key: 'hba1c', name: 'HbA1c', unit: '%' },
  { key: 'creatinine', name: 'Creatinine', unit: 'mg/dL' },
  { key: 'bun', name: 'BUN', unit: 'mg/dL' },
  { key: 'gfr', name: 'eGFR', unit: 'mL/min' },
  { key: 'sodium', name: 'Sodium', unit: 'mEq/L' },
  { key: 'potassium', name: 'Potassium', unit: 'mEq/L' },
  { key: 'hemoglobin', name: 'Hemoglobin', unit: 'g/dL' },
] as const;

const high = 'text-red-600 dark:text-red-400';
const normal = 'text-gray-900 dark:text-white';

export default function PatientRecordPage() {
  const { id } = useParams<{ id: string }>();
  const [record, setRecord] = useState<PatientRecord | null>(null);
  const [denied, setDenied] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    apiClient
      .get(`/doctor/patients/${encodeURIComponent(id)}/record/`)
      .then(({ data }) => setRecord(data))
      .catch((err) => {
        setDenied(accessDeniedReason(err));
        setPaused(isSharingPaused(err));
        setError(errorMessage(err, t('We could not load this record. Please check your connection and try again.')));
      });
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (paused) {
    return (
      <SharingPaused
        message={t('Patient records are switched off for now. Please ask the patient to show you their readings in person.')}
        href="/en/doctor/patients"
        action={t('Back to My Patients')}
      />
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:px-6 lg:px-8 lg:pt-12">
      <Link href="/en/doctor/patients" className="inline-flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-gray-900 dark:hover:text-white">
        <ArrowLeft size={16} />{' '}{t('My Patients')}
      </Link>

      {denied ? (
        <DoctorAccessNotice reason={denied} />
      ) : error ? (
        <div className="mt-10">
          <p role="alert" className="text-gray-700 dark:text-gray-300">{error}</p>
          <button onClick={load} className="mt-5 rounded-full bg-primary px-6 py-3 font-semibold text-white hover:bg-primary-dark">{t('Try again')}</button>
        </div>
      ) : !record ? (
        <div className="mt-8 h-64 animate-pulse rounded-3xl bg-gray-100 dark:bg-white/5" />
      ) : (
        <>
          <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tightest text-gray-900 dark:text-white sm:text-5xl">{record.patient_name}</h1>
          <p className="mt-3 max-w-2xl text-gray-600 dark:text-gray-400">
            {t('Self-reported readings. The patient entered them, and no clinician has checked them. They are not a diagnosis.')}
          </p>
          <p className="mt-1 text-sm text-gray-500">
            {t('Showing the latest')}{' '}<span className="font-mono">{record.recent_vitals.length}</span>{' '}{t('of')}{' '}<span className="font-mono">{record.total_entries}</span>{' '}{t('readings.')}
          </p>

          {record.recent_vitals.length === 0 ? (
            <p className="mt-8 rounded-3xl border border-dashed border-gray-300 py-14 text-center text-gray-500 dark:border-white/10">{t('No readings logged yet.')}</p>
          ) : (
            <div className="mt-8 overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-white/10 dark:bg-gray-900">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-gray-50/70 text-sm text-gray-500 dark:bg-white/[0.02]">
                    <tr>
                      <th className="px-6 py-3 font-medium">{t('Date & Time')}</th>
                      <th className="px-6 py-3 font-medium">{t('Blood Pressure')}</th>
                      <th className="px-6 py-3 font-medium">{t('Blood Sugar')}</th>
                      <th className="px-6 py-3 font-medium">{t('Lab results')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                    {record.recent_vitals.map((r) => (
                      <tr key={r.recorded_at} className="align-top">
                        <td className="whitespace-nowrap px-6 py-4 text-gray-900 dark:text-white">
                          {new Date(r.recorded_at).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' })}
                          <span className="block font-mono text-xs text-gray-500">
                            {new Date(r.recorded_at).toLocaleTimeString(dateLocale(), { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </td>
                        <td className={`whitespace-nowrap px-6 py-4 font-mono tabular ${r.systolic_bp > 140 || r.diastolic_bp > 90 ? high : normal}`}>
                          {r.systolic_bp}/{r.diastolic_bp} <span className="text-xs text-gray-400">mmHg</span>
                        </td>
                        <td className={`whitespace-nowrap px-6 py-4 font-mono tabular ${isBloodSugarHigh(r.blood_sugar) ? high : normal}`}>
                          {r.blood_sugar} <span className="text-xs text-gray-400">{BLOOD_SUGAR_UNIT}</span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                          <dl className="space-y-1">
                            {LABS.filter((lab) => r[lab.key] !== null).map((lab) => (
                              <div key={lab.key} className="flex gap-2 whitespace-nowrap">
                                <dt>{t(lab.name)}</dt>
                                <dd className="font-mono text-gray-900 dark:text-white">{r[lab.key]} <span className="text-xs text-gray-400">{lab.unit}</span></dd>
                              </div>
                            ))}
                          </dl>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
