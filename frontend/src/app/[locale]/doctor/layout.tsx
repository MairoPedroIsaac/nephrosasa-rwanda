'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Activity, Users, Calendar, FileText, ScanLine } from 'lucide-react';
import AppShell from '@/components/shared/AppShell';
import { t } from '@/lib/i18n';

export default function DoctorLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const currentLocale = pathname.split('/')[1] || 'en';

  const navItems = [
    { name: t('Dashboard'), href: `/${currentLocale}/doctor/dashboard`, icon: Activity },
    { name: t('Scan Patient QR'), href: `/${currentLocale}/doctor/scan-qr`, icon: ScanLine },
    { name: t('My Patients'), href: `/${currentLocale}/doctor/patients`, icon: Users },
    { name: t('Schedule'), href: `/${currentLocale}/doctor/schedule`, icon: Calendar },
    { name: t('Prescriptions'), href: `/${currentLocale}/doctor/prescriptions`, icon: FileText },
  ];

  return (
    <AppShell
      portal="Doctor"
      navItems={navItems}
      profileHref={`/${currentLocale}/doctor/profile`}
      displayName={(u) => `Dr. ${u?.last_name || u?.first_name || ''}`.trim()}
    >
      {children}
    </AppShell>
  );
}
