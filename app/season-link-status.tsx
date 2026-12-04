'use client';

import { useLinkStatus } from 'next/link';

export default function SeasonLinkStatus() {
  const { pending } = useLinkStatus();
  return pending ? <span role="status" className="season-pending"><span className="sr-only">در حال دریافت فصل…</span></span> : null;
}
