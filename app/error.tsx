'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

export default function ErrorPage({ reset }: { reset: () => void }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <main className="wrap catalog-page" role="alert">
      <h1>دریافت اطلاعات با خطا روبه‌رو شد</h1>
      <div><button className="secondary-button" type="button" disabled={pending} onClick={() => startTransition(() => { router.refresh(); reset(); })}>{pending ? 'در حال دریافت…' : 'تلاش دوباره'}</button></div>
    </main>
  );
}
