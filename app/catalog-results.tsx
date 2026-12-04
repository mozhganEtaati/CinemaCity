import Link from 'next/link';
import { getPosterBase, type Title } from '../lib/tmdb';
import Icon from './icons';
import TitleCard from './title-card';

export type Parameters = Record<string, string | string[] | undefined>;

export function value(params: Parameters, name: string) {
  const entry = params[name];
  return typeof entry === 'string' ? entry.trim() : '';
}

export function pageNumber(params: Parameters) {
  const page = Number(value(params, 'page'));
  return Number.isInteger(page) && page > 0 && page <= 500 ? page : 1;
}

export async function CatalogResults({ titles, page = 1, lastPage = 1, path, filters = {}, empty, next }: {
  titles: Title[]; page?: number; lastPage?: number; path?: string; filters?: Record<string, string>; empty?: string; next?: string | null;
}) {
  const posterBase = titles.length ? await getPosterBase().catch(() => undefined) : undefined;
  const pageLink = (number: number) => `${path}?${new URLSearchParams({ ...filters, page: String(number) })}`;

  return (
    <>
      {titles.length ? (
        <ul className="results-grid">{titles.map((item) => <TitleCard key={`${item.type}:${item.id}`} item={item} posterBase={posterBase} />)}</ul>
      ) : empty && <p className="feed-status">{empty}</p>}
      {path && (page > 1 || page < lastPage) && (
        <nav className="pagination" aria-label="صفحه‌بندی نتایج">
          {page > 1 && <Link className="secondary-button" href={pageLink(page - 1)}><Icon name="right" size={16} />صفحهٔ قبل</Link>}
          {page < lastPage && <Link className="secondary-button" href={pageLink(page + 1)}>صفحهٔ بعد<Icon name="left" size={16} /></Link>}
        </nav>
      )}
      {next && <nav className="pagination" aria-label="صفحه‌بندی نتایج"><Link className="secondary-button" href={next}>صفحهٔ بعد<Icon name="left" size={16} /></Link></nav>}
    </>
  );
}
