import Image from 'next/image';
import Link from 'next/link';
import { access } from 'node:fs/promises';
import { join } from 'node:path';
import AnimatedContent from '@/components/AnimatedContent';
import { CoverflowCarousel } from '@/components/ui/coverflow-carousel';
import { ImageAutoSlider } from '@/components/ui/image-auto-slider';
import { KenBurns, type KenBurnsSlide } from '@/components/animations/ken-burns';
import {
  discoverTitles, genres, getImageBases, getOfficialTrailer, getPopularMovies, getPopularSeries, getRecentMovies,
  getTopRated, getTrending, getUpcomingMovies, type Genre, type Title,
} from '../lib/tmdb';
import { DiscoverForm, SearchForm } from './catalog-controls';
import Icon from './icons';
import MovieRail from './movie-rail';
import Retry from './retry';
import TitleCard, { rating } from './title-card';

export const dynamic = 'force-dynamic';

type Feed = { titles: Title[]; pages: number };

async function readFeed(request: Promise<Feed>): Promise<Feed | null> {
  return request.catch(() => null);
}

function interleave(movies: Title[], series: Title[]) {
  return Array.from({ length: Math.max(movies.length, series.length) }, (_, index) => [movies[index], series[index]])
    .flat().filter((item): item is Title => Boolean(item));
}

function TitleRail({ id, heading, feed, posterBase }: { id: string; heading: string; feed: Feed | null; posterBase?: string }) {
  if (!feed?.titles.length) {
    return (
      <section className="movie-section" id={id}>
        <div className="movie-section-heading"><h2>{heading}</h2></div>
        {feed ? <p className="feed-status">اثری در این بخش پیدا نشد.</p> : <div className="feed-status detail-retry"><p>دریافت این بخش ناموفق بود.</p><Retry /></div>}
      </section>
    );
  }

  const titles = feed.titles.slice(0, 12);
  const cards = titles.map(item => <TitleCard key={`${item.type}:${item.id}`} item={item} posterBase={posterBase} />);
  if (id === 'popular-movies') {
    return (
      <ImageAutoSlider id={id} title={heading} copies={titles.map(item => (
        <TitleCard key={`${item.type}:${item.id}`} item={item} posterBase={posterBase} tabIndex={-1} />
      ))}>{cards}</ImageAutoSlider>
    );
  }

  return (
    <MovieRail id={id} title={heading}>
      {cards}
    </MovieRail>
  );
}

function Feature({ item, backdropBase }: { item: Title; backdropBase?: string }) {
  return (
    <section className="feature feature-banner">
      {backdropBase && item.backdrop && (
        <Image className="feature-image" src={`${backdropBase}${item.backdrop}`} alt="" fill sizes="(max-width: 1252px) 100vw, 1252px" />
      )}
      <div className="feature-body">
        <div className="feature-copy">
          <h2 dir="auto">{item.title}</h2>
          {item.originalTitle && item.originalTitle !== item.title && <p className="original-title"><bdi>{item.originalTitle}</bdi></p>}
          <div className="feature-meta">
            <span>{item.type === 'movie' ? 'فیلم' : 'سریال'}</span>
            {item.date && <bdi>{item.date.slice(0, 4)}</bdi>}
            {item.rating !== null && <span className="score"><span aria-hidden="true">★</span> {rating.format(item.rating)} <span className="sr-only">امتیاز TMDB</span></span>}
          </div>
          {item.overview && <p className="feature-overview" dir="auto">{item.overview}</p>}
          <Link className="primary-button" href={`/${item.type}/${item.id}`}>جزئیات {item.type === 'movie' ? 'فیلم' : 'سریال'} <Icon name="left" size={17} /></Link>
        </div>
      </div>
    </section>
  );
}

const year = new Intl.NumberFormat('fa', { useGrouping: false });

async function featuredItem(item: Title, images: { poster: string; backdrop: string }): Promise<KenBurnsSlide> {
  const type = item.type === 'movie' ? 'فیلم' : 'سریال';
  const poster = `${images.poster}${item.poster}`;
  const filename = `${item.type}-${item.id}.mp4`;
  const [trailerUrl, backgroundVideo] = await Promise.all([
    getOfficialTrailer(item.type, item.id).catch(() => undefined),
    access(join(process.cwd(), 'public', 'trailers', filename)).then(() => `/trailers/${filename}`, () => undefined),
  ]);

  return {
    id: `${item.type}:${item.id}`,
    title: item.title,
    subtitle: [type, item.date && year.format(Number(item.date.slice(0, 4))), item.rating !== null && `★ ${rating.format(item.rating)}`].filter(Boolean).join(' · '),
    image: item.backdrop ? `${images.backdrop}${item.backdrop}` : poster,
    backgroundVideo,
    href: `/${item.type}/${item.id}`,
    trailerUrl,
  };
}

export default async function HomePage() {
  const today = new Date();
  const genreKeys = Object.keys(genres) as Genre[];
  const [images, trending, movies, series, topMovies, topSeries, recent, upcoming, genreFeeds] = await Promise.all([
    getImageBases().catch(() => null), readFeed(getTrending()), readFeed(getPopularMovies()), readFeed(getPopularSeries()),
    readFeed(getTopRated('movie')), readFeed(getTopRated('tv')), readFeed(getRecentMovies(today)), readFeed(getUpcomingMovies(today)),
    Promise.all(genreKeys.map((genre) => readFeed(discoverTitles('movie', genre)))),
  ]);

  const candidates = [...(trending?.titles ?? []), ...(movies?.titles ?? []), ...(series?.titles ?? [])];
  const withPosters = [...new Map(candidates.filter((item) => item.poster).map((item) => [`${item.type}:${item.id}`, item])).values()];
  const featured = withPosters.slice(0, 5);
  const covers = images ? [...new Set(withPosters.map(item => `${images.poster}${item.poster}`))].slice(0, 36) : [];
  const secondFeature = topMovies?.titles.find((item) => item.backdrop && item.overview && !featured.some((slide) => slide.type === 'movie' && slide.id === item.id));
  const top = topMovies || topSeries ? { titles: interleave(topMovies?.titles ?? [], topSeries?.titles ?? []), pages: 1 } : null;
  const carouselItems = images ? await Promise.all(featured.map(item => featuredItem(item, images))) : [];

  return (
    <main id="main-content" className="home">
      {carouselItems.length ? <KenBurns slides={carouselItems} covers={covers} /> : (
        <section className="hero-empty"><div className="wrap"><h1>سینماسیتی</h1><p>دریافت اثر شاخص ناموفق بود.</p><Link href="/" className="primary-button">تلاش دوباره</Link></div></section>
      )}

      <div className="wrap home-content">
        <MovieRail id="genres" title="کشف براساس ژانر">
          {genreKeys.map((genre, index) => (
            <li className="movie-card" key={genre}>
              <Link className="genre-card" href={`/discover?genre=${genre}`}>
                <div className="genre-art" aria-hidden="true">
                  {images && genreFeeds[index]?.titles.filter(item => item.poster).slice(0, 4).map(item => (
                    <Image key={item.id} src={`${images.poster}${item.poster}`} alt="" width={100} height={112} />
                  ))}
                </div>
                <span>{genres[genre].label}<Icon name="left" size={17} /></span>
              </Link>
            </li>
          ))}
        </MovieRail>

        <div className="home-tools">
          <section className="home-search" aria-labelledby="search-heading">
            <h2 id="search-heading">جست‌وجوی فیلم و سریال</h2>
            <SearchForm />
          </section>

          <section className="filter-panel" id="discover-filters" aria-labelledby="discover-heading">
            <div className="filter-heading"><Icon name="sliders" /><h2 id="discover-heading">جست‌وجوی پیشرفته</h2></div>
            <DiscoverForm />
          </section>
        </div>

        {trending?.titles.length ? (
          <section id="trending" className="movie-section" aria-labelledby="trending-title">
            <div className="movie-section-heading"><h2 id="trending-title">ترند امروز</h2></div>
            <CoverflowCarousel poster locale="fa" label="آثار ترند امروز" cardWidth="clamp(140px, 31vw, 238px)" showCaption showNavigation showPagination
              slides={trending.titles.slice(0, 12).map(item => ({
                id: `${item.type}:${item.id}`,
                src: images?.poster && item.poster ? `${images.poster}${item.poster}` : null,
                alt: item.title,
                title: item.title,
                href: `/${item.type}/${item.id}`,
                subtitle: [item.type === 'movie' ? 'فیلم' : 'سریال', item.date && year.format(Number(item.date.slice(0, 4))), item.rating !== null && `★ ${rating.format(item.rating)}`].filter(Boolean).join(' · '),
              }))}
            />
          </section>
        ) : <TitleRail id="trending" heading="ترند امروز" feed={trending} posterBase={images?.poster} />}
        <TitleRail id="popular-movies" heading="فیلم‌های محبوب" feed={movies} posterBase={images?.poster} />
        <TitleRail id="popular-series" heading="سریال‌های محبوب" feed={series} posterBase={images?.poster} />

        <TitleRail id="top-rated" heading="آثار برتر" feed={top} posterBase={images?.poster} />
        <TitleRail id="new-releases" heading="تازه‌منتشرشده‌ها" feed={recent} posterBase={images?.poster} />
        <TitleRail id="upcoming" heading="به‌زودی در سینما" feed={upcoming} posterBase={images?.poster} />
        {secondFeature && (
          <AnimatedContent data-reveal="feature" distance={24} duration={0.5} initialOpacity={0.45} threshold={0.16}>
            <Feature item={secondFeature} backdropBase={images?.backdrop} />
          </AnimatedContent>
        )}
      </div>
    </main>
  );
}
