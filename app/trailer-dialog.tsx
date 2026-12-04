'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Play, X } from 'lucide-react';

export default function TrailerDialog({ url, title, onOpenChange }: { url: string; title: string; onOpenChange?: (open: boolean) => void }) {
  const video = new URL(url).searchParams.get('v');
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const heading = useId();

  useEffect(() => {
    if (!open || status !== 'loading') return;
    const timer = window.setTimeout(() => setStatus('failed'), 8000);
    return () => window.clearTimeout(timer);
  }, [open, status]);

  if (!video || !/^[\w-]{11}$/.test(video)) return null;

  return (
    <>
      <button type="button" className="primary-button" ref={trigger} onClick={() => {
        setStatus('loading');
        setOpen(true);
        dialog.current?.showModal();
        onOpenChange?.(true);
      }}><Play size={18} aria-hidden="true" />تماشای تریلر</button>
      <dialog ref={dialog} className="trailer-dialog" aria-labelledby={heading} onClose={() => {
        setOpen(false);
        onOpenChange?.(false);
        trigger.current?.focus({ preventScroll: true });
      }}>
        <div className="trailer-header"><h2 id={heading}>تریلر <bdi>{title}</bdi></h2><button className="icon-button" type="button" aria-label="بستن تریلر" onClick={() => dialog.current?.close()}><X size={18} aria-hidden="true" /></button></div>
        {open && (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${video}?autoplay=1&rel=0&playsinline=1`}
            title={`تریلر ${title}`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            onLoad={() => setStatus('ready')}
            onError={() => setStatus('failed')}
          />
        )}
        <p className="trailer-help" role="status">{status === 'failed' ? 'بارگذاری تریلر طول کشید.' : 'اگر تریلر در این پنجره پخش نشد، آن را در YouTube باز کنید.'} <a href={url} target="_blank" rel="noreferrer">تماشا در YouTube</a></p>
      </dialog>
    </>
  );
}
