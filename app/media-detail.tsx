import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { CSSProperties } from 'react';
import { routeNumber } from '@/lib/media';
import { getBackdropPaths, getCredits, getImageBases, getOfficialTrailer, getSeriesDirectors, getSimilarTitles, getTitleDetails, type MediaType, type TitleDetails } from '@/lib/tmdb';
import MovieRail from './movie-rail';
import Poster from './poster';
import Retry from './retry';
import SeasonLinkStatus from './season-link-status';
import TitleCard from './title-card';
import TrailerDialog from './trailer-dialog';

export const number = new Intl.NumberFormat('fa');
const rating = new Intl.NumberFormat('fa', { maximumFractionDigits: 1 });
const dateFormat = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'long', timeZone: 'UTC' });
const statuses: Record<string, string> = { Released: 'منتشر شده', 'Returning Series': 'در حال پخش', Ended: 'پایان‌یافته', Canceled: 'لغوشده', 'In Production': 'در حال تولید', Planned: 'برنامه‌ریزی‌شده', 'Post Production': 'در مرحلهٔ پس‌تولید', Rumored: 'تأییدنشده', Pilot: 'قسمت آزمایشی' };
const genreLabels: Record<number, string> = { 12: 'ماجراجویی', 14: 'فانتزی', 16: 'انیمیشن', 18: 'درام', 27: 'ترسناک', 28: 'اکشن', 35: 'کمدی', 36: 'تاریخی', 37: 'وسترن', 53: 'هیجان‌انگیز', 80: 'جنایی', 99: 'مستند', 878: 'علمی‌تخیلی', 9648: 'معمایی', 10402: 'موسیقی', 10749: 'عاشقانه', 10751: 'خانوادگی', 10752: 'جنگی', 10759: 'اکشن و ماجراجویی', 10762: 'کودک', 10763: 'اخبار', 10764: 'واقع‌نما', 10765: 'علمی‌تخیلی و فانتزی', 10766: 'ملودرام', 10767: 'گفت‌وگو', 10768: 'جنگ و سیاست', 10770: 'فیلم تلویزیونی' };

export function formatMediaDate(value?: string) {
  if (!value) return '';
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) ? dateFormat.format(date) : '';
}

export function formatRating(value: number) { return rating.format(value); }

export function Seasons({ series, current }: { series: TitleDetails; current?: number }) {
  if (!series.seasons.length) return null;
  return (
    <section aria-labelledby="season-heading" className="detail-section">
      <h2 id="season-heading">فصل‌ها</h2>
      <nav className="season-list" aria-label="انتخاب فصل">
        {series.seasons.map(season => (
          <Link key={season.season_number} href={`/tv/${series.id}/season/${season.season_number}`} aria-current={season.season_number === current ? 'page' : undefined} className="secondary-button" prefetch={false}>
            {season.season_number === 0 ? 'فصل ویژه' : `فصل ${number.format(season.season_number)}`}
            <SeasonLinkStatus />
          </Link>
        ))}
      </nav>
    </section>
  );
}

export async function detailMetadata(type: MediaType, id: string) {
  const num = routeNumber(id);
  const item = num === null ? null : await getTitleDetails(type, num).catch(() => null);
  return item ? { title: `${item.title} | سینماسیتی`, description: item.overview || `جزئیات ${item.title} در سینماسیتی` } : { title: 'سینماسیتی' };
}

export default async function MediaDetail({ type, id }: { type: MediaType; id: string }) {
  const num = routeNumber(id);
  if (num === null) notFound();
  const [item, images] = await Promise.all([getTitleDetails(type, num), getImageBases().catch(() => null)]);
  if (!item) notFound();

  const [credits, recommended, trailer, tvDirectors, backdrops] = await Promise.all([
    getCredits(type, num).catch(() => null), getSimilarTitles(type, num).catch(() => null),
    getOfficialTrailer(type, num).catch(() => null), type === 'tv' ? getSeriesDirectors(num).catch(() => []) : [],
    images ? getBackdropPaths(type, num).catch(() => []) : [],
  ]);
  const actors = credits?.cast.slice(0, 22) ?? [];
  const directors = [...new Set([...(credits?.crew.filter(person => person.job === 'Director').map(person => person.name) ?? []), ...tvDirectors])];
  const similar = recommended?.titles.filter(title => title.id !== item.id).slice(0, 16) ?? [];
  const date = formatMediaDate(item.date);
  const photos = backdrops.filter(path => path !== item.backdrop).slice(0, 9);

  return (
    <main id="main-content" className="media-detail">
      <div className="detail-hero">
        <Poster kind="backdrop" title={item.title} src={images && item.backdrop ? `${images.backdrop}${item.backdrop}` : null} preload />
        <div className="wrap detail-intro">
          <Link className="text-link detail-back" href="/">بازگشت به خانه</Link>
          <div className="detail-copy">
            <h1><bdi>{item.title}</bdi></h1>
            <ul className="detail-meta">
              <li>{type === 'movie' ? 'فیلم' : 'سریال'}</li>
              {date && <li><time dateTime={item.date}>{date}</time></li>}
              {item.runtime && <li>{number.format(item.runtime)} دقیقه</li>}
            </ul>
            {trailer && <TrailerDialog url={trailer} title={item.title} />}
          </div>
        </div>
      </div>

      <div className="wrap media-detail-content">
        <section className="detail-section synopsis" aria-labelledby="synopsis-heading">
          <h2 id="synopsis-heading">دربارهٔ اثر</h2>
          <div className="detail-overview">
            <Poster title={item.title} src={images && item.poster ? `${images.poster}${item.poster}` : null} />
            <div className="detail-description">
              {item.originalTitle && item.originalTitle !== item.title && <p className="original-title"><bdi>{item.originalTitle}</bdi></p>}
              {item.overview && <p dir="auto">{item.overview}</p>}
              {item.genres.length > 0 && <ul className="detail-chips">{item.genres.map(genre => <li key={genre.id}>{genreLabels[genre.id] || <bdi>{genre.name}</bdi>}</li>)}</ul>}
              <dl className="detail-facts">
                {directors.length > 0 && <div><dt>کارگردان</dt><dd>{directors.map(name => <bdi key={name}>{name}</bdi>)}</dd></div>}
                {item.creators.length > 0 && <div><dt>سازندگان</dt><dd>{item.creators.map(name => <bdi key={name}>{name}</bdi>)}</dd></div>}
                {item.status && <div><dt>وضعیت</dt><dd><bdi>{statuses[item.status] ?? item.status}</bdi></dd></div>}
                {item.seasonCount != null && <div><dt>تعداد فصل‌ها</dt><dd>{number.format(item.seasonCount)}</dd></div>}
                {item.episodeCount != null && <div><dt>تعداد قسمت‌ها</dt><dd>{number.format(item.episodeCount)}</dd></div>}
              </dl>
            </div>
            <dl className="detail-rating">
              <dt>امتیاز TMDB</dt>
              <dd>{item.rating === null ? 'بدون امتیاز' : (
                <>
                  <div className="detail-rating-ring" style={{ '--score-progress': `${Math.min(100, Math.max(0, item.rating * 10))}%` } as CSSProperties}>
                    <strong>{formatRating(item.rating)}</strong><span>از ۱۰</span>
                  </div>
                  <span>{number.format(item.votes)} رأی</span>
                </>
              )}</dd>
            </dl>
          </div>
        </section>
        {type === 'tv' && <Seasons series={item} />}
        {images && photos.length > 0 && (
          <section className="detail-section" aria-labelledby="gallery-heading">
            <h2 id="gallery-heading">تصاویر اثر</h2>
            <ul className="detail-gallery">{photos.map((path, index) => (
              <li key={path}><Poster kind="gallery" title={`${number.format(index + 1)} از ${item.title}`} src={`${images.backdrop}${path}`} /></li>
            ))}</ul>
          </section>
        )}
        {actors.length > 0 && (
          <section className="detail-section" aria-labelledby="cast-heading">
            <h2 id="cast-heading">بازیگران</h2>
            <ul className="cast-list">{actors.map((actor, index) => <li key={`${actor.id}:${index}`}>
              <Poster kind="profile" title={actor.name} src={images && actor.profile_path ? `${images.profile}${actor.profile_path}` : null} />
              <h3 dir="auto">{actor.name}</h3>{actor.character && <p dir="auto">{actor.character}</p>}
            </li>)}</ul>
          </section>
        )}
        {(!credits || !recommended || trailer === null) && <div className="feed-status detail-retry" role="status"><p>بخشی از اطلاعات تکمیلی در دسترس نیست.</p><Retry /></div>}
        {similar.length > 0 && <MovieRail id="similar" title="آثار مشابه">{similar.map(title => <TitleCard key={title.id} item={title} posterBase={images?.poster} />)}</MovieRail>}
      </div>
    </main>
  );
}
