import { asciiDigits } from './media';

export type DiscoverSort = 'popularity' | 'rating' | 'date';
export type DiscoverFilters = { from?: string; to?: string; score?: string; language?: string; sort: DiscoverSort };
export type StreamCursor = { page: number; offset: number };
export type DiscoverCursor = [StreamCursor, StreamCursor];
type Ranked = { id: number; type: 'movie' | 'tv'; rating: number | null; popularity: number; date: string };

export function discoverYear(raw: string) {
  const year = asciiDigits(raw);
  return /^\d{4}$/.test(year) && Number(year) >= 1874 && Number(year) <= 2100 ? year : undefined;
}

export function readCursor(raw: string): DiscoverCursor {
  const match = /^(\d{1,3})\.(\d{1,3})~(\d{1,3})\.(\d{1,3})$/.exec(raw);
  const first = { page: Number(match?.[1]), offset: Number(match?.[2]) };
  const second = { page: Number(match?.[3]), offset: Number(match?.[4]) };
  const valid = (cursor: StreamCursor) => cursor.page >= 1 && cursor.page <= 501 && cursor.offset >= 0 && cursor.offset <= 100;
  return valid(first) && valid(second) ? [first, second] : [{ page: 1, offset: 0 }, { page: 1, offset: 0 }];
}

export function writeCursor(cursor: DiscoverCursor) {
  return cursor.map(({ page, offset }) => `${page}.${offset}`).join('~');
}

function compare(a: Ranked, b: Ranked, sort: DiscoverSort) {
  if (sort === 'date') return b.date.localeCompare(a.date);
  if (sort === 'rating') return (b.rating ?? -1) - (a.rating ?? -1);
  return b.popularity - a.popularity;
}

export async function mergeDiscover<T extends Ranked>(
  loaders: [(page: number) => Promise<{ titles: T[]; pages: number }>, (page: number) => Promise<{ titles: T[]; pages: number }>],
  cursor: DiscoverCursor,
  sort: DiscoverSort,
  limit = 20,
) {
  const streams = loaders.map((load, index) => ({ load, ...cursor[index], rows: undefined as T[] | undefined, end: 500, failed: false }));
  async function head(stream: typeof streams[number]) {
    if (stream.failed) return undefined;
    while (stream.page <= stream.end) {
      if (!stream.rows) {
        try {
          const data = await stream.load(stream.page);
          stream.rows = data.titles;
          stream.end = Math.min(data.pages, 500);
        } catch {
          stream.failed = true;
          return undefined;
        }
      }
      const row = stream.rows[stream.offset];
      if (row) return row;
      stream.page++;
      stream.offset = 0;
      stream.rows = undefined;
    }
    stream.page = 501;
    stream.offset = 0;
  }

  const titles: T[] = [];
  const seen = new Set<string>();
  const heads: (T | undefined)[] = await Promise.all(streams.map(head));
  while (titles.length < limit && (heads[0] || heads[1])) {
    const index = !heads[1] || (heads[0] && compare(heads[0], heads[1], sort) <= 0) ? 0 : 1;
    const title = heads[index]!;
    const key = `${title.type}:${title.id}`;
    if (!seen.has(key)) titles.push(title);
    seen.add(key);
    streams[index].offset++;
    heads[index] = await head(streams[index]);
  }

  const failed = streams.some(stream => stream.failed);
  const next: DiscoverCursor | null = failed || !heads.some(Boolean) ? null : [
    { page: streams[0].page, offset: streams[0].offset },
    { page: streams[1].page, offset: streams[1].offset },
  ];
  return { titles, next, failed };
}
