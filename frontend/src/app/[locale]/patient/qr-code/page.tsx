import { redirect } from 'next/navigation';

/** This page only ever showed a sample code. Sharing lives on Share Record. */
export default function QRCodePage() {
  redirect('/en/patient/share-record');
}
