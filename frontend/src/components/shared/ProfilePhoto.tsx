'use client';

import { useState } from 'react';
import apiClient from '@/lib/api';

/** The user's own photo. If the login needs renewing, apiClient renews it and the photo loads again, once. */
export default function ProfilePhoto({ src, alt }: { src: string; alt: string }) {
  const [renewed, setRenewed] = useState(false);

  const retry = () => {
    if (renewed) return;
    apiClient.get('/auth/profile/photo/', { responseType: 'blob' }).then(() => setRenewed(true), () => undefined);
  };

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={renewed ? `${src}&renewed=1` : src} alt={alt} onError={retry} className="h-full w-full object-cover" />
  );
}
