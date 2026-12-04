import Link from 'next/link';
import { notFound } from 'next/navigation';
import { routeNumber } from '@/lib/media';
import { getTitleDetails, getImageBases, getSeason } from '@/lib/tmdb';
import { formatMediaDate, formatRating, number, Seasons } from '../../../../media-detail';
import Poster from '../../../../poster';

type Props = { params: Promise<{ id: string; number: string }> };

export async function generateMetadata({ params }: Props) {
  const route = await params;
  const id = routeNumber(route.id);
  const season = routeNumber(route.number, true);
  const series = id === null ? null : await getTitleDetails('tv', id).catch(() => null);
  return { title: series && season !== null ? `${series.title} | ${season ? `فصل ${number.format(season)}` : 'فصل ویژه'}` : 'سینماسیتی' };
}

export default async function SeasonPage({ params }: Props) {
  const route = await params;
  const id = routeNumber(route.id);
  const seasonNumber = routeNumber(route.number, true);
  if (id === null || seasonNumber === null) notFound();
  const series = await getTitleDetails('tv', id);
  if (!series || !series.seasons.some(season => season.season_number === seasonNumber)) notFound();
  const [season, images] = await Promise.all([getSeason(id, seasonNumber), getImageBases().catch(() => null)]);
  if (!season) notFound();
  const seasonLabel = seasonNumber === 0 ? 'فصل ویژه' : `فصل ${number.format(seasonNumber)}`;

  return (
    <main className="wrap detail-page season-page">
      <Link className="text-link" href={`/tv/${id}`}>بازگشت به <bdi>{series.title}</bdi></Link>
      <header className="season-header">
        <h1>{seasonLabel} <bdi>{series.title}</bdi></h1>
        {season.overview && <p dir="auto">{season.overview}</p>}
      </header>
      <Seasons series={series} current={seasonNumber} />
      <section className="detail-section" aria-labelledby="episodes-heading">
        <h2 id="episodes-heading">قسمت‌ها</h2>
        {season.episodes.length ? <ol className="episode-list">{season.episodes.map(episode => {
          const date = formatMediaDate(episode.air_date);
          return (
            <li key={episode.id} className="episode-card">
              <Poster kind="still" title={episode.name} src={images && episode.still_path ? `${images.still}${episode.still_path}` : null} />
              <div>
                <p className="detail-type">قسمت {number.format(episode.episode_number)}</p>
                <h3 dir="auto">{episode.name || `قسمت ${number.format(episode.episode_number)}`}</h3>
                <ul className="episode-meta">
                  {date && <li><time dateTime={episode.air_date}>{date}</time></li>}
                  {episode.runtime && episode.runtime > 0 && <li>{number.format(episode.runtime)} دقیقه</li>}
                  {episode.vote_count > 0 && <li>امتیاز {formatRating(episode.vote_average)}</li>}
                </ul>
                {episode.overview && <p className="episode-summary" dir="auto">{episode.overview}</p>}
              </div>
            </li>
          );
        })}</ol> : <p className="feed-status">قسمتی برای این فصل در TMDB ثبت نشده است.</p>}
      </section>
    </main>
  );
}
