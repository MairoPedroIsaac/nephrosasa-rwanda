import Link from 'next/link';
import { QrCode, ArrowRight } from 'lucide-react';

interface SharingPausedProps {
  message: string;
  href?: string;
  action?: string;
}

/** Shown wherever a share link or QR code would be, while sharing is paused. */
export default function SharingPaused({ message, href, action }: SharingPausedProps) {
  return (
    <div className="grid min-h-[80vh] place-items-center px-4 py-16">
      <div className="max-w-md text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary">
          <QrCode size={24} />
        </span>
        <h1 className="mt-6 font-display text-3xl font-bold text-gray-900 dark:text-white">Record sharing is paused.</h1>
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
