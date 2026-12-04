'use client';

import Link from 'next/link';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import TrailerDialog from '@/app/trailer-dialog';
import type { GlassyCarouselItem } from './glassy-coverflow-carousel';
import styles from './curved-hero.module.css';

const wrap = (value: number, length: number) => ((value % length) + length) % length;

export default function CurvedHero({ items }: { items: GlassyCarouselItem[] }) {
  const count = items.length;
  const root = useRef<HTMLElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const position = useRef(0);
  const centered = useRef(0);
  const [selected, setSelected] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [inView, setInView] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const active = items[selected] ?? items[0];
  const backgroundVideo = playing && !reduced && inView && pageVisible && !trailerOpen ? active?.backgroundVideo : undefined;
  const interval = items.some(item => item.backgroundVideo) ? 12000 : 3100;

  const paint = useCallback(() => {
    if (!count) return;
    const current = wrap(Math.round(position.current), count);
    if (centered.current !== current) {
      centered.current = current;
      setSelected(current);
    }
    const inset = (point: number) => Math.max(0, 20 - 4.7 * point * point);
    cards.current.forEach((card, i) => {
      if (!card) return;
      let slot = wrap(i - position.current, count);
      if (slot > count / 2) slot -= count;
      card.style.setProperty('--shift', String(slot * 1.045));
      card.style.setProperty('--top-left', `${inset(slot - .5)}%`);
      card.style.setProperty('--top-middle', `${inset(slot)}%`);
      card.style.setProperty('--top-right', `${inset(slot + .5)}%`);
      card.style.opacity = count === 1 ? '1' : String(Math.min(1, (count / 2 - Math.abs(slot)) * 2));
    });
  }, [count]);

  useLayoutEffect(() => { paint(); }, [paint]);
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setReduced(motion.matches);
    updatePreference();
    motion.addEventListener('change', updatePreference);
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    observer.observe(node);
    const updateVisibility = () => setPageVisible(!document.hidden);
    updateVisibility();
    document.addEventListener('visibilitychange', updateVisibility);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', updatePreference);
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, []);

  useEffect(() => {
    if (count < 2 || !playing || reduced || !inView || !pageVisible || hovered || focused || trailerOpen) return;
    let frame = 0;
    let previous = performance.now();
    function tick(time: number) {
      position.current = wrap(position.current + Math.min(Math.max(0, time - previous), 50) / interval, count);
      previous = time;
      paint();
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [count, playing, reduced, inView, pageVisible, hovered, focused, trailerOpen, interval, paint]);

  function step(amount: number) {
    position.current = wrap(Math.round(position.current) + amount, count);
    paint();
  }

  if (!active) return null;

  return (
    <section ref={root} className={styles.hero} aria-labelledby="curved-hero-title" aria-roledescription="اسلایدر"
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
      onKeyDown={event => {
        if (count < 2 || trailerOpen || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          step(event.key === 'ArrowLeft' ? 1 : -1);
        }
      }}>
      <div className={styles.backdrop} aria-hidden="true">
        {items.map(item => (
          <img key={item.id} src={item.backdrop ?? item.image} alt="" data-active={item.id === active.id || undefined} />
        ))}
        {backgroundVideo && <video key={backgroundVideo} src={backgroundVideo} autoPlay muted loop playsInline preload="metadata" />}
      </div>
      <h1 id="curved-hero-title" className="sr-only">آثار شاخص</h1>
      <div className={styles.stage} aria-hidden="true">
        {items.map((item, i) => (
          <div className={styles.card} key={item.id} ref={node => { cards.current[i] = node; }} style={{ opacity: i === 0 ? 1 : 0 }}>
            <img src={item.backdrop ?? item.image} alt="" draggable={false} />
          </div>
        ))}
      </div>
      <div className={styles.summary}>
        <div className={styles.caption} aria-live={playing && !reduced ? 'off' : 'polite'}>
          {active.href ? <Link href={active.href} prefetch={false} dir="auto">{active.title}</Link> : <bdi>{active.title}</bdi>}
          <span>{active.subtitle}</span>
        </div>
        {active.trailerUrl && <TrailerDialog key={active.id} url={active.trailerUrl} title={active.title} onOpenChange={setTrailerOpen} />}
      </div>
      {count > 1 && <div className={styles.controls} role="group" aria-label="کنترل‌های اسلایدشو">
        <button type="button" className="icon-button" aria-label="اثر قبلی" onClick={() => step(-1)}><ChevronRight size={18} /></button>
        <button type="button" className="icon-button" aria-label={playing ? 'مکث اسلایدشو' : 'پخش اسلایدشو'} disabled={reduced} aria-pressed={playing && !reduced} onClick={() => setPlaying(value => !value)}>{playing && !reduced ? <Pause size={17} /> : <Play size={17} />}</button>
        <button type="button" className="icon-button" aria-label="اثر بعدی" onClick={() => step(1)}><ChevronLeft size={18} /></button>
      </div>}
    </section>
  );
}
