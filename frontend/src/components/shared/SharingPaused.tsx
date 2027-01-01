import Link from 'next/link';
import { QrCode, ArrowRight } from 'lucide-react';
import { t } from '@/lib/i18n';

interface SharingPausedProps {
  message: string;
  href?: string;
  action?: string;
  /** Inside a panel instead of filling the page */
  compact?: boolean;
}

/** Shown wherever a share link or QR code would be, while the server has sharing switched off. */
export default function SharingPaused({ message, href, action, compact = false }: SharingPausedProps) {
  return (
    <div className={compact ? '' : 'grid min-h-[80vh] place-items-center px-4 py-16'}>
      <div className={compact ? '' : 'max-w-md text-center'}>
        <QrCode size={30} className={`text-primary ${compact ? '' : 'mx-auto'}`} />
        <h2 className="mt-5 font-display text-3xl font-bold text-gray-900 dark:text-white">{t('Record sharing is paused.')}</h2>
        <p className="mt-3 text-gray-500 dark:text-gray-400">{message}</p>
        {href && action && (
          <Link href={href} className="group mt-8 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 font-semibold text-white hover:bg-primary-dark">
            {action} <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
          </Link>
        )}
      </div>
    </div>
  );
}
