import Link from 'next/link';
import type { Title } from '../lib/tmdb';
import Poster from './poster';

export const rating = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 });
const year = new Intl.NumberFormat('fa-IR', { useGrouping: false });

export default function TitleCard({ item, posterBase, tabIndex }: { item: Title; posterBase?: string; tabIndex?: number }) {
  return (
    <li className="movie-card">
      <Link href={`/${item.type}/${item.id}`} prefetch={false} tabIndex={tabIndex}>
        <Poster title={item.title} src={posterBase && item.poster ? `${posterBase}${item.poster}` : null} />
        <div className="movie-card-text">
          <h3 dir="auto">{item.title}</h3>
          <div className="movie-card-meta">
            <span>{item.type === 'movie' ? 'فیلم' : 'سریال'}{item.date && ` · ${year.format(Number(item.date.slice(0, 4)))}`}</span>
            {item.rating !== null && <span className="score" aria-label={`امتیاز TMDB ${rating.format(item.rating)}`}><span aria-hidden="true">★</span> {rating.format(item.rating)}</span>}
          </div>
        </div>
      </Link>
    </li>
  );
}
