import 'server-only';
import { cache } from 'react';
import { localizedText } from './media';
import type { DiscoverFilters } from './discover';

interface Movie {
  id: number;
  title: string;
  original_title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  vote_average: number;
  vote_count: number;
}

export type MediaType = 'movie' | 'tv';

type RawTitle = Pick<Movie, 'id' | 'overview' | 'poster_path' | 'backdrop_path' | 'vote_average' | 'vote_count'> & {
  adult?: boolean;
  media_type?: string;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  release_date?: string;
  first_air_date?: string;
};

export interface Title {
  id: number;
  type: MediaType;
  title: string;
  originalTitle: string;
  overview: string;
  poster: string | null;
  backdrop: string | null;
  date: string;
  rating: number | null;
  popularity: number;
}

interface TitlePage { results: Array<RawTitle & { popularity?: number }>; total_pages: number }

export const genres = {
  action: { label: 'اکشن', movie: 28, tv: 10759 },
  drama: { label: 'درام', movie: 18, tv: 18 },
  comedy: { label: 'کمدی', movie: 35, tv: 35 },
  horror: { label: 'ترسناک', movie: 27, tv: null },
  animation: { label: 'انیمیشن', movie: 16, tv: 16 },
} as const;

export type Genre = keyof typeof genres;

export function isGenre(value: string): value is Genre {
  return Object.hasOwn(genres, value);
}

function toTitle(item: RawTitle & { popularity?: number }, type: MediaType): Title {
  const originalTitle = item.original_title || item.original_name || '';
  return {
    id: item.id,
    type,
    title: item.title?.trim() || item.name?.trim() || originalTitle || 'عنوان در دسترس نیست',
    originalTitle,
    overview: item.overview?.trim() || '',
    poster: item.poster_path,
    backdrop: item.backdrop_path,
    date: item.release_date || item.first_air_date || '',
    rating: item.vote_count > 0 ? item.vote_average : null,
    popularity: item.popularity ?? 0,
  };
}

type TranslationData = { title?: string; name?: string; overview?: string };
type Translations = { translations?: Array<{ iso_639_1: string; iso_3166_1: string; data: TranslationData }> };
type Credit = { id: number; name: string; original_name?: string; profile_path: string | null; character?: string };
type Crew = { name: string; job: string };
type Credits = { cast: Credit[]; crew: Crew[] };
type RawSeason = { id: number; season_number: number; name: string; episode_count?: number; overview?: string };
type RawDetails = RawTitle & {
  genres?: { id: number; name: string }[];
  runtime?: number | null;
  episode_run_time?: number[];
  status?: string;
  created_by?: { name: string }[];
  number_of_episodes?: number;
  number_of_seasons?: number;
  seasons?: RawSeason[];
  translations?: Translations;
};

export type TitleDetails = Title & {
  genres: { id: number; name: string }[];
  runtime?: number;
  status?: string;
  creators: string[];
  votes: number;
  episodeCount?: number;
  seasonCount?: number;
  seasons: RawSeason[];
};

type RawEpisode = {
  id: number; episode_number: number; name?: string; overview?: string; still_path: string | null;
  air_date?: string; runtime?: number | null; vote_count: number; vote_average: number;
};

type RawSeasonDetails = RawSeason & { episodes: RawEpisode[] };

function findTranslation(translations?: Translations) {
  const [language, region] = primaryLanguage.split('-');
  const matches = translations?.translations?.filter(item => item.iso_639_1 === language) ?? [];
  return (matches.find(item => item.iso_3166_1 === region) ?? matches[0])?.data;
}

class TmdbError extends Error {
  constructor(readonly status: number) {
    super(`TMDB returned HTTP ${status}`);
  }
}

const primaryLanguage = process.env.TMDB_LANGUAGE || 'fa-IR';
const fallbackLanguage = process.env.TMDB_FALLBACK_LANGUAGE || 'en-US';
const includeAdult = process.env.TMDB_INCLUDE_ADULT !== 'false';
const acceptsTitle = (item: RawTitle) => includeAdult || item.adult !== true;

async function tmdb<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const token = process.env.TMDB_READ_ACCESS_TOKEN?.trim();
  const apiKey = process.env.TMDB_API_KEY?.trim();

  if (!token && !apiKey) {
    throw new Error('Missing TMDB credentials');
  }

  const base = (process.env.TMDB_API_BASE_URL || 'https://api.themoviedb.org/3').replace(/\/+$/, '');
  const url = new URL(`${base}/${path}`);
  url.search = new URLSearchParams(params).toString();
  const headers = new Headers({ Accept: 'application/json' });

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  } else if (apiKey) {
    url.searchParams.set('api_key', apiKey);
  }

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url, { headers, next: { revalidate: 300 }, signal: AbortSignal.timeout(5000) });
      if (response.ok) return await response.json() as T;
      if (attempt === 0 && (response.status === 429 || response.status >= 500)) {
        const retryAfter = response.headers.get('retry-after');
        const delay = !retryAfter ? 300 : /^\d+$/.test(retryAfter) ? Number(retryAfter) * 1000 : Math.max(0, Date.parse(retryAfter) - Date.now());
        if (Number.isFinite(delay) && delay <= 1500) {
          await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }
      }
      throw new TmdbError(response.status);
    } catch (error) {
      if (error instanceof TmdbError) throw error;
      if (attempt === 1) throw new Error('TMDB request failed');
    }
  }
  throw new Error('TMDB request failed');
}

async function getTitles(path: string, type?: MediaType, params: Record<string, string> = {}) {
  const { results, total_pages } = await tmdb<TitlePage>(path, { language: primaryLanguage, ...params });
  const titles = results.flatMap((item) => {
    const kind = type ?? item.media_type;
    return acceptsTitle(item) && (kind === 'movie' || kind === 'tv') ? [toTitle(item, kind)] : [];
  });
  return { titles: [...new Map(titles.map(title => [`${title.type}:${title.id}`, title])).values()], pages: Math.min(total_pages, 500) };
}

export function getPopularMovies() { return getTitles('movie/popular', 'movie'); }
export function getPopularSeries() { return getTitles('tv/popular', 'tv'); }
export function getTrending() { return getTitles('trending/all/day'); }
export function getTopRated(type: MediaType) { return getTitles(`${type}/top_rated`, type); }

export async function getOfficialTrailer(type: MediaType, id: number) {
  const { results } = await tmdb<{
    results: Array<{ key: string; site: string; type: string; official: boolean }>;
  }>(`${type}/${id}/videos`, { language: fallbackLanguage });
  const trailer = results.find((video) => (
    video.site === 'YouTube' && video.type === 'Trailer' && video.official && /^[\w-]{11}$/.test(video.key)
  ));
  return trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : undefined;
}

function calendarDay(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function getRecentMovies(today: Date) {
  return getTitles('discover/movie', 'movie', {
    include_adult: String(includeAdult),
    'primary_release_date.gte': calendarDay(new Date(today.getTime() - 30 * 86400000)),
    'primary_release_date.lte': calendarDay(today),
    sort_by: 'popularity.desc',
  });
}

export function getUpcomingMovies(today: Date) {
  const end = new Date(today.getTime() + 90 * 86400000);
  const tomorrow = new Date(today.getTime() + 86400000);
  return getTitles('discover/movie', 'movie', {
    include_adult: String(includeAdult),
    'primary_release_date.gte': calendarDay(tomorrow),
    'primary_release_date.lte': calendarDay(end),
    sort_by: 'popularity.desc',
  });
}

export function searchTitles(query: string, type: MediaType | 'all', page: number) {
  return getTitles(`search/${type === 'all' ? 'multi' : type}`, type === 'all' ? undefined : type, {
    query, page: String(page), include_adult: String(includeAdult),
  });
}

export function discoverTitles(type: MediaType, genre?: Genre, filters: DiscoverFilters = { sort: 'popularity' }, page = 1) {
  const genreId = genre ? genres[genre][type] : undefined;
  if (genreId === null) return Promise.resolve({ titles: [], pages: 0 });
  const dateField = type === 'movie' ? 'primary_release_date' : 'first_air_date';
  const { from, to, score, language, sort } = filters;
  const sortBy = sort === 'rating' ? 'vote_average.desc' : sort === 'date' ? `${dateField}.desc` : 'popularity.desc';
  return getTitles(`discover/${type}`, type, {
    include_adult: String(includeAdult),
    page: String(page),
    sort_by: sortBy,
    ...(genreId ? { with_genres: String(genreId) } : {}),
    ...(from ? { [`${dateField}.gte`]: `${from}-01-01` } : {}),
    ...(to ? { [`${dateField}.lte`]: `${to}-12-31` } : {}),
    ...(score ? { 'vote_average.gte': score } : {}),
    ...(language ? { with_original_language: language } : {}),
    ...(sort === 'rating' ? { 'vote_count.gte': '1' } : {}),
    ...(sort === 'date' ? { [type === 'movie' ? 'include_null_release_dates' : 'include_null_first_air_dates']: 'false' } : {}),
  });
}

export async function getLanguages() {
  return tmdb<Array<{ iso_639_1: string; english_name: string }>>('configuration/languages');
}

export const getTitleDetails = cache(async (type: MediaType, id: number): Promise<TitleDetails | null> => {
  try {
    const item = await tmdb<RawDetails>(`${type}/${id}`, {
      language: fallbackLanguage,
      append_to_response: 'translations',
    });
    if (!acceptsTitle(item)) return null;
    const local = findTranslation(item.translations);
    const title = toTitle(item, type);
    return {
      ...title,
      title: localizedText(local?.title ?? local?.name, title.title),
      overview: localizedText(local?.overview, title.overview),
      genres: item.genres ?? [],
      runtime: (item.runtime && item.runtime > 0 ? item.runtime : item.episode_run_time?.find(runtime => runtime > 0)) ?? undefined,
      status: item.status,
      creators: item.created_by?.map(creator => creator.name) ?? [],
      votes: item.vote_count,
      episodeCount: item.number_of_episodes,
      seasonCount: item.number_of_seasons,
      seasons: [...(item.seasons ?? [])].sort((a, b) => a.season_number - b.season_number),
    };
  } catch (error) {
    if (error instanceof TmdbError && error.status === 404) return null;
    throw error;
  }
});

export function getCredits(type: MediaType, id: number) {
  return tmdb<Credits>(`${type}/${id}/credits`, { language: primaryLanguage });
}

export async function getSeriesDirectors(id: number) {
  const result = await tmdb<{ crew: Array<{ name: string; jobs: Array<{ job: string }> }> }>(`tv/${id}/aggregate_credits`, { language: primaryLanguage });
  return result.crew.filter(person => person.jobs.some(job => job.job === 'Director')).map(person => person.name);
}

export function getSimilarTitles(type: MediaType, id: number) {
  return getTitles(`${type}/${id}/similar`, type);
}

export async function getBackdropPaths(type: MediaType, id: number) {
  const { backdrops } = await tmdb<{ backdrops: { file_path: string; iso_639_1: string | null }[] }>(`${type}/${id}/images`);
  const valid = backdrops.filter(({ file_path }) => /^\/[\w.-]+\.(?:jpg|png|webp)$/i.test(file_path));
  const textless = valid.filter(image => image.iso_639_1 === null);
  return [...new Set((textless.length ? textless : valid).map(image => image.file_path))];
}

export async function getSeason(id: number, seasonNumber: number) {
  const path = `tv/${id}/season/${seasonNumber}`;
  const [original, localized] = await Promise.allSettled([
    tmdb<RawSeasonDetails>(path, { language: fallbackLanguage }),
    tmdb<RawSeasonDetails>(path, { language: primaryLanguage }),
  ]);

  const fallback = original.status === 'fulfilled' ? original.value : null;
  const primary = localized.status === 'fulfilled' ? localized.value : null;
  const base = fallback ?? primary;
  if (!base) {
    if ([original, localized].every(result => result.status === 'rejected' && result.reason instanceof TmdbError && result.reason.status === 404)) return null;
    throw new Error('TMDB season request failed');
  }

  const localizedEpisodes = new Map(primary?.episodes.map(episode => [episode.episode_number, episode]));
  const episodeNumbers = new Set([...base.episodes, ...(primary?.episodes ?? [])].map(episode => episode.episode_number));
  const episodesByNumber = new Map(base.episodes.map(episode => [episode.episode_number, episode]));
  const episodes = [...episodeNumbers].sort((a, b) => a - b).map(number => {
    const local = localizedEpisodes.get(number);
    const episode = episodesByNumber.get(number) ?? local!;
    return {
      ...episode,
      name: localizedText(local?.name, episode.name),
      overview: localizedText(local?.overview, episode.overview),
    };
  });

  return { ...base, name: localizedText(primary?.name, base.name), overview: localizedText(primary?.overview, base.overview), episodes };
}

export async function getImageBases() {
  const { images } = await tmdb<{
    images: { secure_base_url: string; poster_sizes: string[]; backdrop_sizes: string[]; profile_sizes: string[]; still_sizes: string[] };
  }>('configuration');
  return {
    poster: `${images.secure_base_url}${images.poster_sizes.find((value) => value === 'w342') ?? images.poster_sizes[0]}`,
    backdrop: `${images.secure_base_url}${images.backdrop_sizes.find((value) => value === 'w1280') ?? images.backdrop_sizes[0]}`,
    profile: `${images.secure_base_url}${images.profile_sizes.find((value) => value === 'w185') ?? images.profile_sizes[0]}`,
    still: `${images.secure_base_url}${images.still_sizes.find((value) => value === 'w300') ?? images.still_sizes[0]}`,
  };
}

export async function getPosterBase() {
  return (await getImageBases()).poster;
}
