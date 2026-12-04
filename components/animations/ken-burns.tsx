'use client';

import Link from 'next/link';
import { ChevronLeft, ChevronRight, Film, Pause, Play, Search } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import TrailerDialog from '@/app/trailer-dialog';
import styles from './ken-burns.module.css';

export type KenBurnsSlide = {
  id: string;
  image: string;
  title: string;
  subtitle: string;
  href: string;
  trailerUrl?: string;
  backgroundVideo?: string;
};

// VibeFarsi Ken Burns: retain each slide's drift until it fades out.
const DRIFT = [
  { x: '-4%', y: '-3%', origin: 'right top' },
  { x: '4%', y: '2%', origin: 'left center' },
  { x: '-2%', y: '4%', origin: 'center bottom' },
  { x: '3%', y: '-4%', origin: 'right bottom' },
];
const fade = 1200;
const persian = new Intl.NumberFormat('fa');

export function KenBurns({ slides, covers }: { slides: KenBurnsSlide[]; covers: string[] }) {
  const [{ index, starts, round }, setSelection] = useState({ index: 0, starts: {} as Record<string, number>, round: 0 });
  const [playing, setPlaying] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [visible, setVisible] = useState(true);
  const [inView, setInView] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [summaryFocused, setSummaryFocused] = useState(false);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const hero = useRef<HTMLElement>(null);
  const count = slides.length;
  const active = slides[index] ?? slides[0];
  const running = playing && !reduced && visible && inView && !trailerOpen;
  const interval = slides.some(slide => slide.backgroundVideo) ? 12000 : 5000;

  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion = () => setReduced(preference.matches);
    const updateVisibility = () => setVisible(!document.hidden);
    updateMotion();
    updateVisibility();
    preference.addEventListener('change', updateMotion);
    document.addEventListener('visibilitychange', updateVisibility);
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    if (hero.current) observer.observe(hero.current);
    return () => {
      observer.disconnect();
      preference.removeEventListener('change', updateMotion);
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, []);

  const select = useCallback((index: number) => {
    const next = (index + count) % count;
    setSelection(current => {
      if (current.index === next) return current;
      const round = current.round + 1;
      return { index: next, starts: { ...current.starts, [slides[next].id]: round }, round };
    });
  }, [count, slides]);

  useEffect(() => {
    if (!running || hovered || summaryFocused || count < 2) return;
    const id = window.setTimeout(() => select(index + 1), interval);
    return () => window.clearTimeout(id);
  }, [count, hovered, index, interval, running, select, summaryFocused]);

  if (!active) return null;

  return (
    <section ref={hero} className={styles.hero} dir="rtl" aria-label="آثار شاخص"
      aria-roledescription="اسلایدشو" data-motion={running ? 'playing' : 'paused'}
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onKeyDown={event => {
        if (count < 2 || trailerOpen || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          select(index + (event.key === 'ArrowLeft' ? 1 : -1));
        }
      }}
      style={{ '--fade': `${fade}ms`, '--drift-duration': `${interval + fade}ms` } as CSSProperties}
    >
      <div className={styles.photos} aria-hidden="true">
        {slides.map((slide, position) => {
          const drift = DRIFT[position % DRIFT.length];
          return (
            <div key={slide.id} className={styles.photo} data-active={slide.id === active.id || undefined}>
              <img key={starts[slide.id] ?? 0} src={slide.image} alt="" draggable={false}
                style={{ '--kx': drift.x, '--ky': drift.y, transformOrigin: drift.origin } as CSSProperties} />
            </div>
          );
        })}
        <div className={styles.mosaic}>
          {covers.map((src, position) => <img key={src} src={src} alt="" loading={position > 17 ? 'lazy' : undefined} draggable={false} />)}
        </div>
        {running && active.backgroundVideo && <video key={active.id} className={styles.video} src={active.backgroundVideo}
          autoPlay muted loop playsInline preload="metadata"
          onPlaying={event => { event.currentTarget.dataset.playing = 'true'; }}
          onError={event => { delete event.currentTarget.dataset.playing; }} />}
      </div>
      <div className={styles.mark} aria-hidden="true"><Film strokeWidth={1.15} /></div>
      <div className={styles.content}>
        <h1>فیلم و سریال بعدی را پیدا کنید</h1>
        <div className={styles.summary} onFocus={() => setSummaryFocused(true)}
          onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setSummaryFocused(false); }}>
          <div className={styles.caption} aria-live={running && !hovered && !summaryFocused ? 'off' : 'polite'}>
            <h2 dir="auto"><Link href={active.href} prefetch={false}>{active.title}</Link></h2>
            <p>{active.subtitle}</p>
          </div>
          <div className={styles.actions}>
            <Link href="#search-heading" className="primary-button"><Search size={17} aria-hidden="true" /> جست‌وجوی آثار</Link>
            {active.trailerUrl && <TrailerDialog key={active.id} url={active.trailerUrl} title={active.title} onOpenChange={setTrailerOpen} />}
          </div>
        </div>
        {count > 1 && <div className={styles.controls} role="group" aria-label="کنترل‌های اسلایدشو">
          <button type="button" className="icon-button" aria-label="اثر قبلی" onClick={() => select(index - 1)}><ChevronRight size={19} /></button>
          <button type="button" className="icon-button" aria-label={playing && !reduced ? 'مکث اسلایدشو' : 'پخش اسلایدشو'}
            aria-pressed={playing && !reduced} disabled={reduced} onClick={() => setPlaying(value => !value)}>
            {playing && !reduced ? <Pause size={17} /> : <Play size={17} />}
          </button>
          <button type="button" className="icon-button" aria-label="اثر بعدی" onClick={() => select(index + 1)}><ChevronLeft size={19} /></button>
          <div className={styles.dots}>
            {slides.map((slide, position) => (
              <button key={slide.id} type="button" aria-label={`اسلاید ${persian.format(position + 1)}`}
                aria-current={slide.id === active.id ? 'true' : undefined} onClick={() => select(position)} />
            ))}
          </div>
        </div>}
      </div>
    </section>
  );
}
