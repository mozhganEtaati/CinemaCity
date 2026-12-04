'use client';

import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import styles from './image-auto-slider.module.css';

const pixelsPerSecond = 44;
const inputPause = 1400;

export function ImageAutoSlider({ id, title, children, copies }: {
  id: string;
  title: string;
  children: ReactNode;
  /** The same cards in the same order, with their controls removed from the tab order. */
  copies: ReactNode;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const originals = useRef<HTMLUListElement>(null);
  const resumeAfter = useRef(0);
  const [overflow, setOverflow] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const loop = overflow && !reduced;

  useEffect(() => {
    const windowNode = viewport.current;
    const list = originals.current;
    if (!windowNode || !list) return;
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion = () => setReduced(preference.matches);
    const measure = () => {
      const trailingGap = parseFloat(getComputedStyle(list).paddingInlineEnd);
      setOverflow(list.scrollWidth - trailingGap > windowNode.clientWidth + 1);
    };
    const resize = new ResizeObserver(measure);
    const intersection = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    updateMotion();
    measure();
    resize.observe(list);
    resize.observe(windowNode);
    intersection.observe(windowNode);
    preference.addEventListener('change', updateMotion);
    return () => {
      resize.disconnect();
      intersection.disconnect();
      preference.removeEventListener('change', updateMotion);
    };
  }, []);

  useEffect(() => {
    const windowNode = viewport.current;
    const list = originals.current;
    if (!loop || !visible || paused || !windowNode || !list) return;
    const hover = matchMedia('(hover: hover)');
    let frame = 0;
    let previous = performance.now();
    let remainder = 0;

    const move = (now: number) => {
      const delta = Math.min(now - previous, 50);
      previous = now;
      if (!document.hidden && now >= resumeAfter.current && !windowNode.matches(':focus-within')
        && !(hover.matches && windowNode.matches(':hover'))) {
        const distance = -windowNode.scrollLeft + remainder + delta * pixelsPerSecond / 1000;
        // Each copy includes the trailing gap, so the seam has the same spacing as any two cards.
        const offset = distance % list.offsetWidth;
        windowNode.scrollLeft = -offset;
        remainder = offset + windowNode.scrollLeft;
      } else {
        remainder = 0;
      }
      frame = requestAnimationFrame(move);
    };

    frame = requestAnimationFrame(move);
    return () => cancelAnimationFrame(frame);
  }, [loop, paused, visible]);

  function hold() {
    resumeAfter.current = performance.now() + inputPause;
  }

  function scroll(direction: number) {
    hold();
    const windowNode = viewport.current;
    if (windowNode) windowNode.scrollBy({ left: direction * windowNode.clientWidth, behavior: reduced ? 'instant' : 'smooth' });
  }

  return (
    <section id={id} className="movie-section" aria-labelledby={`${id}-title`}>
      <div className="movie-section-heading">
        <h2 id={`${id}-title`}>{title}</h2>
        {overflow && <div className="rail-controls" role="group" aria-label={`کنترل‌های ${title}`}>
          <button type="button" aria-label={`قبلی در ${title}`} aria-controls={`${id}-rail`} onClick={() => scroll(1)}><ChevronRight size={18} /></button>
          {loop && <button type="button" aria-label={paused ? 'پخش حرکت خودکار' : 'مکث حرکت خودکار'}
            aria-controls={`${id}-rail`} onClick={() => setPaused(value => !value)}>
            {paused ? <Play size={17} /> : <Pause size={17} />}
          </button>}
          <button type="button" aria-label={`بعدی در ${title}`} aria-controls={`${id}-rail`} onClick={() => scroll(-1)}><ChevronLeft size={18} /></button>
        </div>}
      </div>
      <div ref={viewport} id={`${id}-rail`} dir="rtl" className={styles.viewport} data-loop={loop || undefined}
        onWheel={hold} onPointerDown={hold} onTouchMove={hold} onTouchEnd={hold}>
        <ul ref={originals} className={styles.cards}>{children}</ul>
        {loop && <ul className={styles.cards} aria-hidden="true">{copies}</ul>}
      </div>
    </section>
  );
}
