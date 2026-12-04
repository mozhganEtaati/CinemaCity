import { searchTitles } from '../../lib/tmdb';
import { SearchForm } from '../catalog-controls';
import { CatalogResults, pageNumber, value, type Parameters } from '../catalog-results';

export const metadata = { title: 'جست‌وجوی فیلم و سریال | سینماسیتی' };

export default async function SearchPage({ searchParams }: { searchParams: Promise<Parameters> }) {
  const params = await searchParams;
  const q = value(params, 'q').slice(0, 120);
  const requestedType = value(params, 'type');
  const type = requestedType === 'movie' || requestedType === 'tv' ? requestedType : 'all';
  const page = pageNumber(params);
  const result = q ? await searchTitles(q, type, page) : null;

  return (
    <main className="wrap catalog-page">
      <h1>جست‌وجوی فیلم و سریال</h1>
      <SearchForm query={q} type={type} />
      {result && <CatalogResults titles={result.titles} page={page} lastPage={result.pages} path="/search" filters={{ q, type }} empty="اثری با این عنوان پیدا نشد." />}
    </main>
  );
}
