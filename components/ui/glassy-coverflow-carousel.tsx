'use client';

import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Maximize2, Pause, Play, X } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import styles from './glassy-coverflow-carousel.module.css';

export interface GlassyCarouselItem {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  backdrop?: string;
  backgroundVideo?: string;
  accent?: string;
  description?: string;
  href?: string;
  linkLabel?: string;
  trailerUrl?: string;
}

export interface GlassyCarouselProps {
  items: GlassyCarouselItem[];
  initialIndex?: number;
  layout?: 'website' | 'poster';
  interval?: number;
  autoPlay?: boolean;
  label?: string;
  className?: string;
  style?: CSSProperties;
  brand?: { image: string; lightImage?: string; alt: string; href?: string };
  onSelect?: (item: GlassyCarouselItem, index: number) => void;
  locale?: 'fa' | 'en';
}

const copy = {
  fa: {
    collection: 'آثار شاخص', controls: 'کنترل‌های آثار شاخص', close: 'بستن', trailer: 'تریلر رسمی',
    watch: 'تماشای تریلر', youtube: 'تماشا در یوتیوب', visit: 'مشاهدهٔ جزئیات', preview: 'پیش‌نمایش',
    select: 'انتخاب', previous: 'اثر قبلی', next: 'اثر بعدی', play: 'پخش خودکار',
    pause: 'توقف پخش خودکار', failed: 'بارگذاری تریلر طول کشید. آن را در یوتیوب باز کنید.', of: 'از',
  },
  en: {
    collection: 'Media collection', controls: 'Carousel controls', close: 'Close', trailer: 'Official trailer',
    watch: 'Watch trailer', youtube: 'Watch on YouTube', visit: 'Visit website', preview: 'Preview',
    select: 'Select', previous: 'Previous slide', next: 'Next slide', play: 'Play carousel',
    pause: 'Pause carousel', failed: 'The trailer took too long to load. Open it on YouTube.', of: 'of',
  },
};

const wrap = (value: number, length: number) => ((value % length) + length) % length;

function projectDomain(url: string | undefined, fallback: string) {
  try { return url ? new URL(url).hostname.replace(/^www\./, '') : fallback; }
  catch { return fallback; }
}

function trailerEmbed(url?: string) {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    const videoId = parsed.hostname === 'youtu.be' ? parsed.pathname.slice(1)
      : /(^|\.)youtube\.com$/.test(parsed.hostname) ? parsed.searchParams.get('v') : null;
    return videoId && /^[\w-]{11}$/.test(videoId)
      ? `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&playsinline=1` : undefined;
  } catch { return undefined; }
}

export default function GlassyCarousel({
  items, initialIndex = 0, layout = 'website', interval = 6000, autoPlay = false,
  label, className, style, brand, onSelect, locale = 'en',
}: GlassyCarouselProps) {
  const [index, setIndex] = useState(Number.isFinite(initialIndex) ? Math.trunc(initialIndex) : 0);
  const [playing, setPlaying] = useState(autoPlay);
  const [reduced, setReduced] = useState(false);
  const [drag, setDrag] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [stageSize, setStageSize] = useState({ width: 1100, height: 460 });
  const [preview, setPreview] = useState<GlassyCarouselItem | null>(null);
  const [videoStatus, setVideoStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [pageVisible, setPageVisible] = useState(true);
  const [heroVisible, setHeroVisible] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [cardFocused, setCardFocused] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const shell = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const gesture = useRef<{ x: number; y: number; time: number; horizontal: boolean } | null>(null);
  const suppressClickUntil = useRef(0);
  const focusSelection = useRef(false);
  const id = useId();
  const count = items.length;
  const hasBackgroundVideo = items.some(item => item.backgroundVideo);
  const activeIndex = count ? wrap(index, count) : 0;
  const active = items[activeIndex];
  const video = trailerEmbed(preview?.trailerUrl);
  const rtl = locale === 'fa';
  const direction = rtl ? -1 : 1;
  const t = copy[locale];
  const number = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2 });
  const cardWidth = layout === 'poster'
    ? Math.min(270, stageSize.width * .58, Math.max(100, (stageSize.height - 28) / 1.5))
    : Math.min(420, stageSize.width * .72);
  const step = cardWidth * .78;
  const running = playing && !reduced && !preview && !dragging && pageVisible && !hovered && !cardFocused && count > 1;
  const duration = Number.isFinite(interval) ? Math.max(2500, interval) : 6000;
  const before = Math.min(2, Math.floor((count - 1) / 2));
  const after = Math.min(2, Math.ceil((count - 1) / 2));
  // Virtual slots recycle offstage so they never cross the visible deck when wrapping.
  const slots = count > 1 ? Array.from({ length: before + after + 3 }, (_, position) => index + position - before - 1) : [index];

  useEffect(() => setPlaying(autoPlay), [autoPlay]);
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    const measure = () => setStageSize({ width: node.clientWidth, height: node.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [count]);
  useEffect(() => {
    const update = () => setPageVisible(!document.hidden);
    update();
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);
  useEffect(() => {
    const node = shell.current;
    if (!hasBackgroundVideo || !node) return;
    const observer = new IntersectionObserver(([entry]) => setHeroVisible(entry.intersectionRatio >= 0.5), { threshold: 0.5 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasBackgroundVideo]);
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setIndex(current => current + 1), duration);
    return () => clearTimeout(timer);
  }, [running, index, duration]);
  useEffect(() => {
    if (active) onSelect?.(active, activeIndex);
    if (focusSelection.current) {
      stage.current?.querySelector<HTMLButtonElement>('[data-active]')?.focus({ preventScroll: true });
      focusSelection.current = false;
    }
  }, [active, activeIndex, index, onSelect]);
  useEffect(() => {
    const node = dialog.current;
    if (preview && node && !node.open) node.showModal();
    if (!preview && node?.open) node.close();
  }, [preview]);
  useEffect(() => {
    if (!video || videoStatus !== 'loading') return;
    const timer = window.setTimeout(() => setVideoStatus('failed'), 8000);
    return () => window.clearTimeout(timer);
  }, [video, videoStatus]);

  function select(next: number) {
    if (index === next || count < 2) { focusSelection.current = false; return; }
    setIndex(next);
    setDrag(0);
  }

  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (count < 2 || !event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
    gesture.current = { x: event.clientX, y: event.clientY, time: performance.now(), horizontal: false };
  }

  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!start.horizontal && Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { gesture.current = null; return; }
    if (!start.horizontal && Math.abs(dx) > 8) {
      start.horizontal = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      setDragging(true);
    }
    if (start.horizontal) setDrag(Math.max(-1.2, Math.min(1.2, dx / step)) * direction);
  }

  function pointerUp(event: PointerEvent<HTMLDivElement>, cancel = false) {
    const start = gesture.current;
    gesture.current = null;
    if (start?.horizontal) {
      const dx = event.clientX - start.x;
      const velocity = Math.abs(dx) / Math.max(1, performance.now() - start.time);
      if (!cancel && (Math.abs(dx) > Math.min(55, cardWidth * .18) || (Math.abs(dx) > 14 && velocity > .35))) {
        setIndex(current => current + (dx < 0 ? direction : -direction));
      }
      suppressClickUntil.current = performance.now() + 300;
    }
    setDrag(0);
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  if (!active) return null;
  const backgroundVideo = playing && !reduced && pageVisible && heroVisible && !preview ? active.backgroundVideo : undefined;
  const Previous = rtl ? ChevronRight : ChevronLeft;
  const Next = rtl ? ChevronLeft : ChevronRight;
  const brandImages = brand && <>
    <img className={brand.lightImage ? styles.logoDark : undefined} src={brand.image} alt={brand.alt} />
    {brand.lightImage && <img className={styles.logoLight} src={brand.lightImage} alt={brand.alt} />}
  </>;

  return (
    <section ref={shell}
      data-layout={layout} dir={rtl ? 'rtl' : 'ltr'} className={cn(styles.shell, className)}
      aria-label={label || t.collection} aria-roledescription={rtl ? 'اسلایدر' : 'carousel'}
      style={{ '--gc-card-width': `${cardWidth}px`, '--gc-accent': active.accent, ...style } as CSSProperties}
      onKeyDown={event => {
        if (preview || event.altKey || event.ctrlKey || event.metaKey) return;
        if (['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) {
          event.preventDefault();
          focusSelection.current = Boolean((event.target as HTMLElement).closest('[data-coverflow-card]'));
          if (event.key === 'ArrowRight') select(index + direction);
          if (event.key === 'ArrowLeft') select(index - direction);
          if (event.key === 'Home') select(0);
          if (event.key === 'End') select(count - 1);
        }
      }}
    >
      {(active.backdrop || active.backgroundVideo) && (
        <div className={styles.background} key={active.id} aria-hidden="true">
          {active.backdrop && <img src={active.backdrop} alt="" />}
          {backgroundVideo && <video src={backgroundVideo} autoPlay muted loop playsInline preload="metadata"
            onPlaying={event => { event.currentTarget.dataset.playing = 'true'; }}
            onError={event => { delete event.currentTarget.dataset.playing; }} />}
        </div>
      )}
      <div className={styles.atmosphere} aria-hidden="true" />
      {brand && <header className={styles.header}>{brand.href
        ? <a className={styles.brand} href={brand.href} target="_blank" rel="noreferrer">{brandImages}</a>
        : <span className={styles.brand}>{brandImages}</span>}
      </header>}
      <div className={styles.stage} ref={stage} data-dragging={dragging || undefined}
        onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp}
        onPointerCancel={event => pointerUp(event, true)}
        onPointerLeave={() => { if (!gesture.current?.horizontal) gesture.current = null; }}
        onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
        onFocusCapture={() => setCardFocused(true)}
        onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setCardFocused(false); }}
      >
        <div className={styles.floor} aria-hidden="true" />
        {slots.map(slot => {
          const item = items[wrap(slot, count)];
          const offset = slot - index;
          const position = (offset + drag) * direction;
          const depth = Math.min(Math.abs(position), 3);
          const angle = Math.max(-42, Math.min(42, position * 30));
          const selected = offset === 0;
          const offstage = offset < -before || offset > after;
          const hasTrailer = Boolean(trailerEmbed(item.trailerUrl));
          const action = selected ? t.preview : t.select;

          return (
            <button key={slot} type="button" className={styles.card} data-coverflow-card data-active={selected || undefined} tabIndex={selected ? 0 : -1}
              aria-label={selected && hasTrailer ? t.watch : `${action} ${item.title}`} aria-current={selected ? 'true' : undefined} aria-hidden={offstage || undefined}
              onClick={() => {
                if (performance.now() < suppressClickUntil.current) return;
                if (selected) {
                  setVideoStatus('loading');
                  setPreview(item);
                } else select(slot);
              }}
              style={{
                transform: `translate3d(${position * step}px, 0, ${-depth * 130}px) rotateY(${-angle}deg) scale(${1 - depth * .08})`,
                opacity: offstage ? 0 : 1,
                zIndex: 10 - Math.abs(offset),
                pointerEvents: offstage ? 'none' : undefined,
                '--gc-shade': Math.min(depth, 2) * .19,
              } as CSSProperties}
            >
              {layout === 'website' && <span className={styles.browserBar} aria-hidden="true"><span className={styles.browserDots}><i /><i /><i /></span><span>{projectDomain(item.href, t.preview)}</span><Maximize2 size={10} /></span>}
              <span className={styles.poster}>
                <img src={item.image} alt="" draggable={false} loading={offstage ? 'lazy' : 'eager'} />
                <span className={styles.posterShade} aria-hidden="true" />
                {selected && hasTrailer && <span className={styles.watch} aria-hidden="true"><Play size={13} fill="currentColor" />{t.watch}</span>}
              </span>
              {layout === 'website' && <span className={styles.cardInfo}><span><strong>{item.title}</strong><span>{item.subtitle}</span></span><ArrowUpRight size={20} aria-hidden="true" /></span>}
            </button>
          );
        })}
      </div>
      <div className={styles.bottom}>
        <div className={styles.activeInfo}>
          <h2 dir="auto">{active.href?.startsWith('/') && !active.href.startsWith('//')
            ? <Link href={active.href} prefetch={false}>{active.title}</Link>
            : active.title}</h2>
          <p>{active.subtitle}</p>
        </div>
        <div className={styles.dock} role="group" aria-label={t.controls}>
          <span className={styles.position} aria-hidden="true"><span>{number.format(activeIndex + 1)}</span><span>/</span><span>{number.format(count)}</span></span>
          <div className={styles.transport}>
            <button type="button" onClick={() => select(index - 1)} aria-label={t.previous} disabled={count < 2}><Previous size={19} /></button>
            <button type="button" className={styles.playToggle} onClick={() => setPlaying(value => !value)} aria-label={playing ? t.pause : t.play} aria-pressed={playing} disabled={reduced || (count < 2 && !hasBackgroundVideo)}>{playing ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}</button>
            <button type="button" onClick={() => select(index + 1)} aria-label={t.next} disabled={count < 2}><Next size={19} /></button>
          </div>
        </div>
      </div>
      <p className="sr-only" aria-live="polite" aria-atomic="true">{!playing && `${active.title}. ${number.format(activeIndex + 1)} ${t.of} ${number.format(count)}.`}</p>
      <dialog ref={dialog} className={styles.dialog} aria-labelledby={`${id}-preview-title`}
        onClose={() => {
          setPreview(null);
          stage.current?.querySelector<HTMLButtonElement>('[data-active]')?.focus({ preventScroll: true });
        }}
        onClick={event => { if (event.target === event.currentTarget) setPreview(null); }}
      >
        {preview && <div className={styles.dialogPanel}>
          <div className={styles.dialogBar}><span><i />{video ? t.trailer : t.preview}</span><button type="button" onClick={() => setPreview(null)}><X size={15} />{t.close}</button></div>
          <div className={styles.projectPreview}>{video
            ? <iframe src={video} title={`${t.trailer} ${preview.title}`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"
                onLoad={() => setVideoStatus('ready')} onError={() => setVideoStatus('failed')} />
            : <img src={preview.image} alt="" />}</div>
          {videoStatus === 'failed' && <p className={styles.videoStatus} role="status">{t.failed}</p>}
          <div className={styles.dialogCaption}><div><h2 id={`${id}-preview-title`} dir="auto">{preview.title}</h2><p dir="auto">{preview.description || preview.subtitle}</p></div><span>{preview.subtitle}</span></div>
          {(preview.href || (video && preview.trailerUrl)) && <div className={styles.dialogLinks}>
            {preview.href && <a href={preview.href} className={styles.external} target={preview.href.startsWith('/') && !preview.href.startsWith('//') ? undefined : '_blank'} rel="noreferrer">{preview.linkLabel || t.visit}<ArrowUpRight size={15} /></a>}
            {video && preview.trailerUrl && <a href={preview.trailerUrl} className={styles.external} target="_blank" rel="noreferrer">{t.youtube}<ArrowUpRight size={15} /></a>}
          </div>}
        </div>}
      </dialog>
    </section>
  );
}
