import { genres, type Genre, type MediaType } from '../lib/tmdb';
import type { DiscoverFilters } from '../lib/discover';
import Icon from './icons';

export type CatalogType = MediaType | 'all';

function TypeField({ value = 'all' }: { value?: CatalogType }) {
  return <label>نوع اثر<select name="type" defaultValue={value}><option value="all">همهٔ آثار</option><option value="movie">فیلم</option><option value="tv">سریال</option></select></label>;
}

export function SearchForm({ query = '', type }: { query?: string; type?: CatalogType }) {
  return (
    <form action="/search" className="title-search" role="search">
      <label htmlFor="title-query" className="sr-only">نام فیلم یا سریال</label>
      <div className="search-input"><Icon name="search" /><input id="title-query" type="search" name="q" dir="auto" defaultValue={query} placeholder="نام فیلم یا سریال" maxLength={120} required /></div>
      {type && <TypeField value={type} />}
      <button className="primary-button" type="submit">جست‌وجو</button>
    </form>
  );
}

const defaultLanguages = [{ key: 'fa', label: 'فارسی' }, { key: 'en', label: 'انگلیسی' }, { key: 'fr', label: 'فرانسوی' }, { key: 'ko', label: 'کره‌ای' }, { key: 'ja', label: 'ژاپنی' }];

export function DiscoverForm({ type, genre, filters, languages = defaultLanguages, expanded = false }: {
  type?: CatalogType; genre?: Genre; filters?: DiscoverFilters; languages?: typeof defaultLanguages; expanded?: boolean;
}) {
  return (
    <form action="/discover" className={`discover-form${expanded ? ' discover-form-expanded' : ''}`}>
      <TypeField value={type} />
      <label>ژانر<select name="genre" defaultValue={genre ?? ''}><option value="">همهٔ ژانرها</option>{Object.entries(genres).map(([key, item]) => <option value={key} key={key}>{item.label}</option>)}</select></label>
      {expanded ? <>
        <label>از سال<input name="from" inputMode="numeric" maxLength={4} placeholder="مثلاً ۲۰۰۰" defaultValue={filters?.from} /></label>
        <label>تا سال<input name="to" inputMode="numeric" maxLength={4} placeholder="مثلاً ۲۰۲۶" defaultValue={filters?.to} /></label>
        <label>زبان اصلی<select name="language" defaultValue={filters?.language ?? ''}><option value="">همهٔ زبان‌ها</option>{languages.map(language => <option key={language.key} value={language.key}>{language.label}</option>)}</select></label>
        <label>مرتب‌سازی<select name="sort" defaultValue={filters?.sort ?? 'popularity'}><option value="popularity">محبوبیت</option><option value="rating">امتیاز</option><option value="date">تاریخ انتشار</option></select></label>
      </> : <label>سال انتشار<input type="number" name="year" min="1874" max="2100" placeholder="همهٔ سال‌ها" /></label>}
      <label>حداقل امتیاز<select name="score" defaultValue={filters?.score ?? ''}><option value="">همهٔ امتیازها</option>{Array.from({ length: 10 }, (_, index) => index + 1).map(score => <option key={score} value={score}>{score.toLocaleString('fa')}</option>)}</select></label>
      <button className="primary-button" type="submit"><Icon name="sliders" size={17} />کشف آثار</button>
      {expanded && <a className="secondary-button" href="/discover">بازنشانی</a>}
    </form>
  );
}
