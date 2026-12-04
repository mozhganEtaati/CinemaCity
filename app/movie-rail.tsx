'use client';

import { type ReactNode, useRef } from 'react';
import Icon from './icons';

export default function MovieRail({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const rail = useRef<HTMLUListElement>(null);

  function scroll(direction: number) {
    const list = rail.current;
    if (list) list.scrollBy({ left: direction * list.clientWidth });
  }

  return (
    <section className="movie-section" id={id} aria-labelledby={`${id}-title`}>
      <div className="movie-section-heading">
        <h2 id={`${id}-title`}>{title}</h2>
        <div className="rail-controls">
          <button type="button" aria-label={`قبلی در ${title}`} aria-controls={`${id}-rail`} onClick={() => scroll(1)}><Icon name="right" size={18} /></button>
          <button type="button" aria-label={`بعدی در ${title}`} aria-controls={`${id}-rail`} onClick={() => scroll(-1)}><Icon name="left" size={18} /></button>
        </div>
      </div>
      <ul id={`${id}-rail`} className="movie-rail" ref={rail}>{children}</ul>
    </section>
  );
}
