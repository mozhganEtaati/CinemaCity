import { createServer } from 'node:http';

const movie = { id: 42, title: 'Fixture Film', original_title: 'Fixture Film Original', overview: 'English fallback plot', poster_path: null, backdrop_path: null, release_date: '2024-07-03', vote_average: 8, vote_count: 54, popularity: 60, media_type: 'movie', adult: true };
const series = { id: 42, name: 'مجموعهٔ آزمایشی', original_name: 'Fixture Series Original', overview: 'دربارهٔ سریال', poster_path: null, backdrop_path: null, first_air_date: '2024-06-01', vote_average: 9, vote_count: 150, popularity: 80, media_type: 'tv' };
const seasons = [0, 1, 2, 3].map(number => ({ id: number + 100, season_number: number, name: `Season ${number}` }));
const requests = [];
const failureCounts = new Map();
const list = (results, total_pages = 1) => ({ results, total_pages, page: 1 });
const episode = (number, overrides = {}) => ({ id: 1330 + number, episode_number: number, name: `Episode ${number}`, overview: `English episode ${number}`, still_path: null, air_date: '2024-06-02', runtime: 48, vote_count: 10, vote_average: 7.4, ...overrides });

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const apiPrefix = /^\/[a-f0-9-]+\/3\//;
  const path = url.pathname.replace(apiPrefix, '');
  const q = url.searchParams;
  const send = (body, status = 200) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
  if (path === '/activity') return send(requests);
  if (!apiPrefix.test(url.pathname)) return send({ ready: true });
  requests.push({ path, params: Object.fromEntries(q), authenticated: req.headers.authorization === 'Bearer cinemacity-fixture-credential' });
  if (req.headers.authorization !== 'Bearer cinemacity-fixture-credential') return send({}, 401);
  if (path === 'configuration') return send({ images: { secure_base_url: 'https://image.tmdb.org/t/p/', poster_sizes: ['w342'], backdrop_sizes: ['w1280'], profile_sizes: ['w185'], still_sizes: ['w300'] } });
  if (path === 'configuration/languages') return send([{ iso_639_1: 'en', english_name: 'English' }, { iso_639_1: 'fa', english_name: 'Persian' }]);
  if (path.startsWith('search/') || path.startsWith('discover/')) {
    if (!['true', 'false'].includes(q.get('include_adult'))) return send({}, 400);
    if (path.startsWith('search/')) {
      const query = q.get('query');
      if (query?.startsWith('retry-')) {
        const previous = failureCounts.get(query) ?? 0;
        failureCounts.set(query, previous + 1);
        if (previous < 2) return send({ status_message: 'Temporary' }, 503);
      }
      if (query === 'empty') return send(list([], 0));
      if (q.get('page') === '2') return send(list([{ ...movie, id: 43, title: 'Next Fixture Film' }], 2));
      if (path === 'search/movie') return send(list([movie], 2));
      if (path === 'search/tv') return send(list([series]));
      return send(list([movie, series, { id: 9, name: 'Person Only', media_type: 'person' }], 2));
    }
    if (q.get('with_original_language') === 'fa') return send(list([], 0));
    if (path === 'discover/tv') return send(list([series]));
    if (q.get('sort_by') === 'vote_average.desc') {
      const page = Number(q.get('page'));
      return send(list(Array.from({ length: page === 1 ? 20 : 2 }, (_, i) => ({ ...movie, title: `Rated Film ${page}/${i}`, id: 100 * page + i, vote_average: page === 1 ? 8 : 7.5 })), 2));
    }
    return send(list([movie]));
  }
  if (path === 'movie/42') return send({ ...movie, runtime: 125, genres: [{ id: 18, name: 'Drama' }], status: 'Released', translations: { translations: [{ iso_639_1: 'fa', iso_3166_1: 'IR', data: { title: 'فیلم آزمایشی', overview: ' ' } }] } });
  if (path === 'tv/42') return send({ ...series, episode_run_time: [48], number_of_seasons: 3, number_of_episodes: 3, seasons, created_by: [{ name: 'Sample Creator' }], status: 'Ended' });
  if (path.endsWith('/aggregate_credits')) return send({ crew: [{ name: 'Series Director', jobs: [{ job: 'Director' }] }] });
  if (path.endsWith('/credits')) return send({ cast: [{ id: 1, name: 'Sample Actor', character: 'Sample Role', profile_path: '/unavailable-profile.jpg' }], crew: [{ name: 'Sample Director', job: 'Director' }] });
  if (path.endsWith('/similar')) return send(path.startsWith('movie') ? list([{ ...movie, id: 43, title: 'Similar Fixture Film' }]) : list([]));
  if (path.endsWith('/images')) return send({ backdrops: path.startsWith('movie') ? [
    ...['/one.jpg', '/one.jpg', '/two.jpg', '//invalid.example/photo.jpg'].map(file_path => ({ file_path, iso_639_1: null })),
    { file_path: '/localized.jpg', iso_639_1: 'en' },
  ] : [] });
  if (path.endsWith('/videos')) return send({ results: path.startsWith('movie') ? [{ key: 'abcdefghijk', site: 'YouTube', type: 'Trailer', official: true }] : [] });
  if (/^tv\/42\/season\/[0123]$/.test(path)) {
    const season = Number(path.at(-1));
    if (season === 2) await new Promise(resolve => setTimeout(resolve, 400));
    const episodes = season === 3 ? [] : season === 1 ? [episode(2), episode(1)] : [episode(1, { name: `Season ${season} Episode` })];
    if (season === 1 && q.get('language') === 'fa-IR') episodes[1] = episode(1, { name: 'عنوان فارسی قسمت', overview: '' });
    return send({ ...seasons[season], episodes });
  }
  if (/^(movie|tv)\/\d+/.test(path)) return send({}, 404);
  if (path === 'trending/all/day') return send(list([
    { ...movie, poster_path: '/fixture-movie.jpg' },
    { ...series, poster_path: '/fixture-series.jpg' },
  ]));
  if (path === 'movie/popular') return send(list([movie, ...Array.from({ length: 7 }, (_, index) => ({
    ...movie, id: 200 + index, title: `Popular Fixture ${index + 1}`, adult: false,
  }))]));
  return send(list(path.startsWith('tv') ? [series] : [movie]));
});

server.listen(3031, '127.0.0.1');
