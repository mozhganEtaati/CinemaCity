'use client';

import * as React from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import Poster from '@/app/poster';

const useIsoLayoutEffect = typeof window === 'undefined' ? React.useEffect : React.useLayoutEffect;

export interface CoverflowSlide {
  id?: string;
  src: string | null;
  alt: string;
  href?: string;
  title?: string;
  subtitle?: string;
  meta?: { label: string; value: string }[];
}

export interface CoverflowCarouselProps {
  slides: CoverflowSlide[];
  rotate?: number;
  depth?: number;
  perspective?: number;
  falloff?: number;
  fade?: number;
  cardWidth?: string;
  gap?: number;
  loop?: boolean;
  showCaption?: boolean;
  showPagination?: boolean;
  showNavigation?: boolean;
  label?: string;
  className?: string;
  cardClassName?: string;
  poster?: boolean;
  locale?: 'fa' | 'en';
}

export function CoverflowCarousel({
  slides, rotate = 44, depth = 0.6, perspective = 3, falloff = 0.56, fade = 0.1,
  cardWidth = 'clamp(148px, 22vw, 260px)', gap = 0.05, loop = true,
  showCaption = false, showPagination = false, showNavigation = false,
  label, className, cardClassName, poster = false, locale = 'en',
}: CoverflowCarouselProps) {
  const count = slides.length;
  const rtl = locale === 'fa';
  const direction = rtl ? -1 : 1;
  const Previous = rtl ? ChevronRight : ChevronLeft;
  const Next = rtl ? ChevronLeft : ChevronRight;
  const number = new Intl.NumberFormat(locale);
  const frameRef = React.useRef<HTMLDivElement>(null);
  const cards = React.useRef<(HTMLDivElement | null)[]>([]);
  const position = React.useRef(0);
  const destination = React.useRef(0);
  const width = React.useRef(0);
  const frame = React.useRef<number | null>(null);
  const suppressClickUntil = React.useRef(0);
  const drag = React.useRef<{ id: number; x: number; y: number; start: number; velocity: number; time: number; moving: boolean } | null>(null);
  const [selected, setSelected] = React.useState(0);

  const indexAt = React.useCallback((value: number) => count ? ((Math.round(value) % count) + count) % count : 0, [count]);
  const clamp = React.useCallback((value: number) => loop ? value : Math.max(0, Math.min(count - 1, value)), [count, loop]);

  const paint = React.useCallback(() => {
    if (!count || !width.current) return;
    const pitch = width.current * (1 + gap);
    cards.current.forEach((card, index) => {
      if (!card) return;
      let offset = index - position.current;
      if (loop) {
        offset = ((offset % count) + count) % count;
        if (offset > count / 2) offset -= count;
      }
      offset *= direction;
      const distance = Math.abs(offset);
      const ramp = Math.pow(distance, falloff);
      const tilt = Math.min(rotate * ramp, 82) * Math.sign(offset);
      const edge = loop && count > 1 ? Math.min(1, Math.max(0, count / 2 - distance)) : 1;
      const opacity = Math.max(0, 1 - fade * distance) * edge;
      card.style.transform = `translateX(calc(-50% + ${offset * pitch}px)) translateZ(${-depth * width.current * ramp}px) rotateY(${-tilt}deg)`;
      card.style.opacity = String(opacity);
      card.style.visibility = opacity > 0 ? 'visible' : 'hidden';
      card.style.zIndex = String(100 - Math.round(distance));
    });
  }, [count, depth, direction, fade, falloff, gap, loop, rotate]);

  const settle = React.useCallback((target: number) => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    destination.current = target;
    setSelected(indexAt(target));
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      position.current = target;
      paint();
      frame.current = null;
      return;
    }

    let previousTime = performance.now();
    const step = (time: number) => {
      const remaining = target - position.current;
      if (Math.abs(remaining) < 0.002) {
        position.current = target;
        paint();
        frame.current = null;
        return;
      }
      position.current += remaining * (1 - .84 ** (Math.max(0, time - previousTime) / 16.67));
      previousTime = time;
      paint();
      frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  }, [indexAt, paint]);

  function goTo(index: number) {
    const target = loop ? index + Math.round((destination.current - index) / count) * count : index;
    settle(clamp(target));
  }

  function nudge(step: number) {
    if (count > 1) settle(clamp(Math.round(destination.current) + step));
  }

  function pointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (count < 2 || !event.isPrimary || event.button !== 0) return;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, start: position.current, velocity: 0, time: performance.now(), moving: false };
  }

  function pointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const gesture = drag.current;
    if (!gesture || gesture.id !== event.pointerId || !width.current) return;
    const delta = event.clientX - gesture.x;
    if (!gesture.moving) {
      if (Math.abs(event.clientY - gesture.y) > Math.max(8, Math.abs(delta))) { drag.current = null; return; }
      if (Math.abs(delta) < 8) return;
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = null;
      gesture.moving = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    const now = performance.now();
    const next = clamp(gesture.start - direction * delta / (width.current * (1 + gap)));
    gesture.velocity = (next - position.current) / Math.max(now - gesture.time, 1) * 1000;
    gesture.time = now;
    position.current = next;
    setSelected(indexAt(next));
    paint();
  }

  function endDrag(event: React.PointerEvent<HTMLDivElement>) {
    const gesture = drag.current;
    if (!gesture || gesture.id !== event.pointerId) return;
    drag.current = null;
    if (!gesture.moving) return;
    suppressClickUntil.current = performance.now() + 300;
    const carry = event.type === 'pointercancel' || performance.now() - gesture.time > 100 ? 0 : Math.max(-2, Math.min(2, gesture.velocity * .18));
    settle(clamp(Math.round(position.current + carry)));
  }

  useIsoLayoutEffect(() => {
    const node = frameRef.current;
    if (!node) return;
    const measure = () => { width.current = cards.current[0]?.offsetWidth ?? 0; paint(); };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    if (cards.current[0]) observer.observe(cards.current[0]);
    return () => observer.disconnect();
  }, [paint]);

  React.useEffect(() => () => { if (frame.current !== null) cancelAnimationFrame(frame.current); }, []);

  const active = slides[indexAt(selected)];
  if (!active) return null;

  return (
    <div className={cn('w-full min-w-0', className)} dir={rtl ? 'rtl' : 'ltr'} style={{ '--cf-card': cardWidth } as React.CSSProperties}
      role="region" aria-roledescription={rtl ? 'اسلایدر' : 'carousel'} aria-label={label ?? (rtl ? 'کاورها' : 'Cover carousel')}>
      <div className="relative">
        <div ref={frameRef} tabIndex={count > 1 ? 0 : undefined} className="cursor-grab overflow-hidden py-7 active:cursor-grabbing" data-coverflow-frame
          style={{ perspective: `calc(var(--cf-card) * ${perspective})`, touchAction: 'pan-y' }}
          onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag}
          onDragStart={event => event.preventDefault()}
          onClickCapture={event => { if (event.detail && performance.now() < suppressClickUntil.current) { event.preventDefault(); event.stopPropagation(); } }}
          onKeyDown={event => {
            if (event.altKey || event.ctrlKey || event.metaKey || count < 2) return;
            if (event.key === 'ArrowLeft') { event.preventDefault(); nudge(-direction); }
            if (event.key === 'ArrowRight') { event.preventDefault(); nudge(direction); }
            if (event.key === 'Home' || event.key === 'End') { event.preventDefault(); goTo(event.key === 'Home' ? 0 : count - 1); }
          }}>
          <div className="relative select-none" style={{ height: poster ? 'calc(var(--cf-card) * 320 / 225)' : 'var(--cf-card)', transformStyle: 'preserve-3d' }}>
            {slides.map((slide, index) => {
              const current = index === indexAt(selected);
              const content = poster ? <Poster src={slide.src} title={slide.alt} /> : <img src={slide.src ?? undefined} alt={slide.alt} draggable={false} className="h-full w-full object-cover" />;
              return (
                <div key={slide.id ?? index} ref={node => { cards.current[index] = node; }} data-coverflow-slide data-active={current || undefined}
                  role="group" aria-roledescription={rtl ? 'اسلاید' : 'slide'} aria-label={`${number.format(index + 1)} ${rtl ? 'از' : 'of'} ${number.format(count)}`}
                  className={cn('absolute top-0 left-1/2 overflow-hidden rounded-xl bg-muted shadow-xl backface-hidden', !poster && 'aspect-square', cardClassName)}
                  style={{ width: 'var(--cf-card)', opacity: index === 0 ? 1 : 0, transform: 'translateX(-50%)' }}>
                  {slide.href ? <Link href={slide.href} prefetch={false} tabIndex={current ? 0 : -1} draggable={false} className="block h-full w-full focus-visible:outline-offset-[-3px]" aria-label={slide.title ?? slide.alt}>{content}</Link> : content}
                </div>
              );
            })}
          </div>
        </div>
        {showNavigation && count > 1 && <>
          <button type="button" aria-label={rtl ? 'اسلاید قبلی' : 'Previous slide'} disabled={!loop && selected === 0} onClick={() => nudge(-1)} className="icon-button absolute start-2 top-1/2 z-[200] -translate-y-1/2"><Previous size={19} /></button>
          <button type="button" aria-label={rtl ? 'اسلاید بعدی' : 'Next slide'} disabled={!loop && selected === count - 1} onClick={() => nudge(1)} className="icon-button absolute end-2 top-1/2 z-[200] -translate-y-1/2"><Next size={19} /></button>
        </>}
      </div>
      {showCaption && active.title && <div className="flex flex-col items-center gap-1 px-4 text-center" aria-live="polite" data-coverflow-caption>
        <p className="font-semibold" dir="auto">{active.title}</p>
        {active.subtitle && <p className="text-sm text-muted-foreground">{active.subtitle}</p>}
        {Boolean(active.meta?.length) && <dl className="flex flex-wrap justify-center gap-3 text-sm">{active.meta?.map(item => <div key={item.label} className="flex gap-2"><dt className="text-muted-foreground">{item.label}</dt><dd className="m-0">{item.value}</dd></div>)}</dl>}
      </div>}
      {showPagination && count > 1 && <div className="mx-auto mt-2 flex max-w-full flex-wrap justify-center">
        {slides.map((slide, index) => <button key={slide.id ?? index} type="button" aria-label={`${rtl ? 'اسلاید' : 'Slide'} ${number.format(index + 1)}`} aria-current={index === indexAt(selected) ? 'true' : undefined} onClick={() => goTo(index)} className="grid size-7 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0"><span className={cn('size-2 rounded-full bg-foreground', index === indexAt(selected) ? 'opacity-100' : 'opacity-35')} /></button>)}
      </div>}
    </div>
  );
}
