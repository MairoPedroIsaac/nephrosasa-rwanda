import axios from 'axios';
import { ShieldAlert } from 'lucide-react';
import { errorMessage } from '@/lib/api';
import { t } from '@/lib/i18n';

/** The server's reason for refusing a doctor page, or null when it did not refuse. */
export const accessDeniedReason = (error: unknown): string | null =>
  axios.isAxiosError(error) && error.response?.status === 403 ? errorMessage(error, t('You do not have access to this page.')) : null;

export default function DoctorAccessNotice({ reason }: { reason: string }) {
  return (
    <div className="mt-8 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-400/20 dark:bg-amber-400/10">
      <ShieldAlert size={20} className="mt-0.5 flex-shrink-0 text-amber-600 dark:text-amber-300" />
      <p className="text-amber-900 dark:text-amber-200">{reason}</p>
    </div>
  );
}
