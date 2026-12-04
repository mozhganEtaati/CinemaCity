import { discoverTitles, getLanguages, isGenre } from '@/lib/tmdb';
import { discoverYear, mergeDiscover, readCursor, writeCursor, type DiscoverFilters } from '@/lib/discover';
import { DiscoverForm } from '../catalog-controls';
import { CatalogResults, value, type Parameters } from '../catalog-results';
import Retry from '../retry';

export const metadata = { title: 'کشف آثار | سینماسیتی', description: 'کشف فیلم و سریال بر اساس ژانر، سال، زبان و امتیاز' };

const names = new Intl.DisplayNames('fa', { type: 'language', fallback: 'none' });
const collator = new Intl.Collator('fa');
const emptyStream = () => Promise.resolve({ titles: [], pages: 0 });

export default async function DiscoverPage({ searchParams }: { searchParams: Promise<Parameters> }) {
  const params = await searchParams;
  const requestedType = value(params, 'type');
  const type = requestedType === 'movie' || requestedType === 'tv' ? requestedType : 'all';
  const requestedGenre = value(params, 'genre');
  const genre = isGenre(requestedGenre) ? requestedGenre : undefined;
  const oldYear = value(params, 'year');
  const rawFrom = value(params, 'from') || oldYear;
  const rawTo = value(params, 'to') || oldYear;
  const from = discoverYear(rawFrom);
  const to = discoverYear(rawTo);
  const rawScore = value(params, 'score');
  const rawLanguage = value(params, 'language');
  const rawSort = value(params, 'sort');
  const filters: DiscoverFilters = {
    from, to,
    score: /^(?:[1-9]|10)$/.test(rawScore) ? rawScore : undefined,
    language: /^[a-z]{2}$/.test(rawLanguage) ? rawLanguage : undefined,
    sort: rawSort === 'rating' || rawSort === 'date' ? rawSort : 'popularity',
  };
  const invalid = Boolean((rawFrom && !from) || (rawTo && !to) || (from && to && from > to));
  const [languageData, result] = await Promise.all([
    getLanguages().catch(() => null),
    invalid ? null : mergeDiscover([
      type === 'tv' ? emptyStream : page => discoverTitles('movie', genre, filters, page),
      type === 'movie' ? emptyStream : page => discoverTitles('tv', genre, filters, page),
    ], readCursor(value(params, 'cursor')), filters.sort),
  ]);
  const languages = languageData?.filter(item => /^[a-z]{2}$/.test(item.iso_639_1)).map(item => ({ key: item.iso_639_1, label: names.of(item.iso_639_1) ?? item.english_name })).sort((a, b) => collator.compare(a.label, b.label));
  const next = result?.next ? `/discover?${new URLSearchParams({ type, genre: genre ?? '', from: from ?? '', to: to ?? '', score: filters.score ?? '', language: filters.language ?? '', sort: filters.sort, cursor: writeCursor(result.next) })}` : null;

  return (
    <main className="wrap catalog-page">
      <h1>کشف آثار</h1>
      <div className="filter-panel"><DiscoverForm type={type} genre={genre} filters={{ ...filters, from: from ?? rawFrom, to: to ?? rawTo }} languages={languages} expanded /></div>
      {invalid && <p className="feed-status" role="alert">بازهٔ سال را اصلاح کنید. سال شروع باید کمتر یا مساوی سال پایان باشد و هر سال بین ۱۸۷۴ و ۲۱۰۰ باشد.</p>}
      {result?.failed && <div className="feed-status detail-retry" role="status"><p>بخشی از نتایج در دسترس نیست.</p><Retry /></div>}
      {result && <CatalogResults titles={result.titles} next={next} empty={result.failed ? undefined : 'اثری با این فیلترها پیدا نشد. فیلترها را تغییر دهید.'} />}
    </main>
  );
}
