import { expect, test } from '@playwright/test';
import { discoverYear, mergeDiscover, readCursor, writeCursor } from '../lib/discover';
import { localizedText, routeNumber } from '../lib/media';

test('normalizes localized fields, identifiers and cursors', () => {
  expect(localizedText('  فارسی  ', 'English')).toBe('فارسی');
  expect(localizedText(' ', 'English')).toBe('English');
  expect(localizedText(null, '')).toBe('');
  expect(routeNumber('0', true)).toBe(0);
  expect(routeNumber('0')).toBeNull();
  expect(routeNumber('9007199254740992')).toBeNull();
  expect(discoverYear('۲۰۲۴')).toBe('2024');
  expect(readCursor(writeCursor([{ page: 4, offset: 3 }, { page: 501, offset: 0 }]))).toEqual([{ page: 4, offset: 3 }, { page: 501, offset: 0 }]);
});

test('merges independent streams by metric, keeps type:id and retains partial results', async () => {
  const entry = (id: number, type: 'movie' | 'tv', rating: number) => ({ id, type, rating, date: '', popularity: 0 });
  const loadMovies = async (page: number) => ({ titles: page === 1 ? [entry(1, 'movie', 9)] : [entry(2, 'movie', 5)], pages: 2 });
  const loadSeries = async () => ({ titles: [entry(1, 'tv', 8)], pages: 1 });
  const first = await mergeDiscover([loadMovies, loadSeries], readCursor(''), 'rating', 2);
  expect(first.titles.map(item => `${item.type}:${item.id}`)).toEqual(['movie:1', 'tv:1']);
  const next = await mergeDiscover([loadMovies, loadSeries], first.next!, 'rating', 2);
  expect(next.titles.map(item => item.id)).toEqual([2]);
  expect(next.next).toBeNull();
  const partial = await mergeDiscover([loadMovies, async () => { throw new Error('Unavailable stream'); }], readCursor(''), 'rating');
  expect(partial.failed).toBe(true);
  expect(partial.titles).toHaveLength(2);
  expect(partial.next).toBeNull();
});

test('home, search filtering, empty results and the server credential boundary', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('#trending a[href="/tv/42"]')).toHaveCount(1);
  await expect(page.locator('#popular-movies a[href^="/tv/"]')).toHaveCount(0);
  await expect(page.locator('#popular-series a[href^="/movie/"]')).toHaveCount(0);
  await page.getByRole('searchbox').fill('عنوان فارسی');
  await page.getByRole('search').getByRole('button').click();
  await expect(page.locator('.results-grid a[href="/movie/42"]')).toBeVisible();
  await expect(page.locator('.results-grid a[href="/tv/42"]')).toBeVisible();
  await expect(page.getByText('Person Only')).toHaveCount(0);
  await page.getByLabel('نوع اثر').selectOption('movie');
  await page.getByRole('searchbox').fill('Fixture');
  await page.getByRole('search').getByRole('button').click();
  await expect(page.locator('.results-grid a[href^="/tv/"]')).toHaveCount(0);
  await page.getByRole('link', { name: 'صفحهٔ بعد' }).click();
  await expect(page.getByText('Next Fixture Film', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'صفحهٔ بعد' })).toHaveCount(0);
  await page.goto('/search?q=empty');
  await expect(page.getByText('اثری با این عنوان پیدا نشد.')).toBeVisible();
  await page.goto('/search?q=%20%20');
  await expect(page.locator('.results-grid')).toHaveCount(0);
  expect((await (await request.get('/movie/42')).text()).includes('cinemacity-fixture-credential')).toBe(false);
  const requests = await (await request.get('http://127.0.0.1:3031/activity')).json();
  expect(requests).toEqual(expect.arrayContaining([expect.objectContaining({ path: 'search/multi', authenticated: true, params: expect.objectContaining({ query: 'عنوان فارسی', include_adult: 'true' }) })]));
  expect(requests.some((entry: { path: string; params: { query?: string } }) => entry.path.startsWith('search/') && !entry.params.query?.trim())).toBe(false);
});

test('the footer fills the remaining viewport on short pages and follows long content', async ({ page }) => {
  const footer = page.getByRole('contentinfo');

  for (const viewport of [{ width: 1440, height: 893 }, { width: 430, height: 932 }]) {
    await page.setViewportSize(viewport);
    await page.goto('/search');
    await expect.poll(() => footer.evaluate(element =>
      Math.abs(document.documentElement.clientHeight - element.getBoundingClientRect().bottom),
    )).toBeLessThan(1);
  }

  await page.goto('/');
  await expect(page.locator('#popular-movies')).toBeVisible();
  await expect.poll(() => footer.evaluate(element =>
    element.getBoundingClientRect().top - document.documentElement.clientHeight,
  )).toBeGreaterThan(0);
});

test('Discover combines filters, retains the cursor, resets and rejects reversed years', async ({ page, request }) => {
  await page.goto('/discover?type=all&genre=action&from=2024&to=2024&score=7&language=en&sort=rating');
  const cards = page.locator('.results-grid a');
  await expect(cards.first()).toHaveAttribute('href', '/tv/42');
  await expect(cards).toHaveCount(20);
  const firstLinks = await cards.evaluateAll(elements => elements.map(element => element.getAttribute('href')));
  await page.getByRole('link', { name: 'صفحهٔ بعد' }).click();
  await expect(page).toHaveURL(/cursor=/);
  await expect(cards).toHaveCount(3);
  const secondLinks = await cards.evaluateAll(elements => elements.map(element => element.getAttribute('href')));
  expect(secondLinks.some(link => firstLinks.includes(link))).toBe(false);
  await expect(page.getByLabel('زبان اصلی')).toHaveValue('en');
  const requests = await (await request.get('http://127.0.0.1:3031/activity')).json();
  for (const [type, genreId, dateField] of [['movie', '28', 'primary_release_date'], ['tv', '10759', 'first_air_date']]) {
    expect(requests).toEqual(expect.arrayContaining([expect.objectContaining({ path: `discover/${type}`, params: expect.objectContaining({ with_genres: genreId, [`${dateField}.gte`]: '2024-01-01', [`${dateField}.lte`]: '2024-12-31', 'vote_average.gte': '7', with_original_language: 'en', sort_by: 'vote_average.desc', include_adult: 'true' }) })]));
  }
  await page.getByRole('link', { name: 'بازنشانی' }).click();
  await expect(page).toHaveURL('/discover');
  await page.goto('/discover?from=2025&to=2000');
  await expect(page.locator('main').getByRole('alert')).toContainText('بازهٔ سال را اصلاح کنید');
  await page.goto('/discover?language=fa');
  await expect(page.getByText('اثری با این فیلترها پیدا نشد.', { exact: false })).toBeVisible();
});

test('home Hero opens the active trailer and hides the action for an item without a trailer', async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 850 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('https://www.youtube-nocookie.com/**', route => route.fulfill({ contentType: 'text/html', body: '<html lang="en"><body>Controlled trailer</body></html>' }));
  await page.goto('/');
  const hero = page.getByRole('region', { name: 'آثار شاخص' });
  const trailer = hero.getByRole('button', { name: 'تماشای تریلر' });
  await expect(hero).toHaveAttribute('dir', 'rtl');
  await expect(hero.getByRole('button', { name: 'پخش اسلایدشو' })).toBeDisabled();
  await expect(hero.locator('img').first()).toHaveCSS('animation-name', 'none');
  await expect(hero.getByRole('link', { name: 'Fixture Film', exact: true })).toHaveAttribute('href', '/movie/42');
  await trailer.click();
  const dialog = hero.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('iframe')).toHaveAttribute('src', /embed\/abcdefghijk/);
  await page.keyboard.press('Escape');
  await expect(hero.locator('iframe')).toHaveCount(0);
  await expect(trailer).toBeFocused();
  await hero.getByRole('button', { name: 'اثر بعدی' }).click();
  await expect(hero.getByRole('link', { name: 'مجموعهٔ آزمایشی' })).toHaveAttribute('href', '/tv/42');
  await expect(trailer).toHaveCount(0);
  await hero.getByRole('button', { name: 'اثر بعدی' }).press('ArrowRight');
  await expect(trailer).toBeVisible();
  await hero.getByRole('button', { name: 'اسلاید ۲' }).click();
  await expect(hero.getByRole('button', { name: 'اسلاید ۲' })).toHaveAttribute('aria-current', 'true');
  await expect(hero.getByRole('link', { name: 'مجموعهٔ آزمایشی' })).toBeVisible();
  for (const width of [430, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test('home Ken Burns advances automatically and pauses image motion on request', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.install();
  await page.goto('/');
  const hero = page.getByRole('region', { name: 'آثار شاخص' });
  const first = hero.getByRole('button', { name: 'اسلاید ۱' });
  const second = hero.getByRole('button', { name: 'اسلاید ۲' });
  await expect(first).toHaveAttribute('aria-current', 'true');
  await expect(hero.locator('[data-active] img')).toHaveCSS('animation-play-state', 'running');
  await page.clock.fastForward(13000);
  await expect(second).toHaveAttribute('aria-current', 'true');
  await hero.getByRole('button', { name: 'مکث اسلایدشو' }).click();
  await page.mouse.move(2, 2);
  await expect(hero.locator('[data-active] img')).toHaveCSS('animation-play-state', 'paused');
  await page.clock.fastForward(13000);
  await expect(second).toHaveAttribute('aria-current', 'true');
});

test('popular movie cards wrap automatically in RTL and still scroll with reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 850 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const section = page.getByRole('region', { name: 'فیلم‌های محبوب' });
  const rail = section.locator('#popular-movies-rail');
  await rail.scrollIntoViewIfNeeded();
  await expect(rail).toHaveAttribute('data-loop', 'true');
  await expect(section.getByRole('link')).toHaveCount(8);
  await expect(rail.locator('ul[aria-hidden] a').first()).toHaveAttribute('tabindex', '-1');
  await expect.poll(() => rail.evaluate(node => node.scrollLeft)).toBeLessThan(-5);
  await rail.evaluate(node => { node.scrollLeft = -node.firstElementChild!.getBoundingClientRect().width + 3; });
  await expect.poll(() => rail.evaluate(node => Math.abs(node.scrollLeft))).toBeLessThan(140);
  await section.getByRole('button', { name: 'مکث حرکت خودکار' }).click();
  await expect(section.getByRole('button', { name: 'پخش حرکت خودکار' })).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(rail.locator('ul[aria-hidden]')).toHaveCount(0);
  await section.getByRole('button', { name: 'بعدی در فیلم‌های محبوب' }).click();
  await expect.poll(() => rail.evaluate(node => node.scrollLeft)).toBeLessThan(-100);
  await expect(section.getByRole('link').first()).toHaveAttribute('href', '/movie/42');
});

test('Trending Coverflow navigates in RTL, loops and keeps the active title link', async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 850 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const carousel = page.getByRole('region', { name: 'آثار ترند امروز' });
  const active = carousel.locator('[data-active] a');
  await expect(active).toHaveAttribute('href', '/movie/42');
  await carousel.getByRole('button', { name: 'اسلاید بعدی' }).click();
  await expect(active).toHaveAttribute('href', '/tv/42');
  await carousel.locator('[data-coverflow-frame]').press('ArrowLeft');
  await expect(active).toHaveAttribute('href', '/movie/42');
  await carousel.getByRole('button', { name: 'اسلاید ۲', exact: true }).click();
  await expect(active).toHaveAttribute('href', '/tv/42');
  await active.click();
  await expect(page).toHaveURL('/tv/42');
});

test('movie details preserve Persian fields, render actors and dispose the trailer', async ({ page, request }) => {
  await page.route('**/_next/image?**', route => route.abort());
  await page.route('https://www.youtube-nocookie.com/**', route => route.fulfill({ contentType: 'text/html', body: '<html lang="en"><body>Controlled trailer</body></html>' }));
  await page.goto('/movie/42');
  await expect(page.getByRole('heading', { name: 'فیلم آزمایشی' })).toBeVisible();
  await expect(page.getByText('English fallback plot')).toBeVisible();
  await expect(page.getByText('۵۴ رأی')).toBeVisible();
  await expect(page.getByRole('region', { name: 'تصاویر اثر' }).getByRole('listitem')).toHaveCount(2);
  await expect(page.getByText('Sample Director')).toBeVisible();
  await expect(page.getByText('Sample Role')).toBeVisible();
  await expect(page.getByText('تصویر بازیگر در دسترس نیست')).toBeVisible();
  await expect(page.locator('#similar a')).toHaveAttribute('href', '/movie/43');
  const launch = page.getByRole('button', { name: 'تماشای تریلر' });
  await launch.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('dialog iframe')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog iframe')).toHaveCount(0);
  await expect(launch).toBeFocused();
  await page.unroute('https://www.youtube-nocookie.com/**');
  await page.route('https://www.youtube-nocookie.com/**', route => route.abort());
  await launch.click();
  await expect(page.getByRole('dialog').getByRole('link', { name: 'تماشا در YouTube' })).toBeVisible();
  await page.getByRole('button', { name: 'بستن تریلر' }).click();
  await expect(page.locator('dialog iframe')).toHaveCount(0);
  for (const width of [430, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
  expect((await request.get('/movie/999')).status()).toBe(404);
  expect((await request.get('/movie/abc')).status()).toBe(404);
});

test('the mobile series route lists special, regular and empty seasons with sorted episodes', async ({ page, request }) => {
  await page.setViewportSize({ width: 430, height: 850 });
  await page.goto('/tv/42');
  await expect(page.getByText('Sample Creator')).toBeVisible();
  await expect(page.getByText('Series Director')).toBeVisible();
  await expect(page.getByRole('button', { name: 'تماشای تریلر' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'آثار مشابه' })).toHaveCount(0);
  await page.getByRole('link', { name: 'فصل ویژه' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('فصل ویژه');
  await page.getByRole('link', { name: 'فصل ۱' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('فصل ۱');
  await expect(page.locator('.episode-card h3')).toHaveText(['عنوان فارسی قسمت', 'Episode 2']);
  await expect(page.getByText('English episode 1')).toBeVisible();
  await expect(page.getByText('تصویر قسمت در دسترس نیست').first()).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  expect(overflow).toBe(false);
  await page.getByRole('link', { name: 'فصل ۲' }).click();
  await page.getByRole('link', { name: 'فصل ۳' }).click();
  await expect(page.getByText('قسمتی برای این فصل در TMDB ثبت نشده است.')).toBeVisible();
  await page.getByRole('link', { name: 'فصل ۲' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('فصل ۲');
  expect((await request.get('/tv/42/season/999')).status()).toBe(404);
});

test('temporary server errors can be retried and approved attribution is visible', async ({ page }) => {
  await page.goto(`/search?q=retry-${Date.now()}`);
  await expect(page.getByRole('heading', { name: 'دریافت اطلاعات با خطا روبه‌رو شد' })).toBeVisible();
  await page.getByRole('button', { name: 'تلاش دوباره' }).click();
  await expect(page.locator('.results-grid .movie-card').first()).toBeVisible();
  await page.getByRole('link', { name: 'دربارهٔ سینماسیتی' }).click();
  await expect(page.getByRole('img', { name: 'TMDB' })).toBeVisible();
  await expect(page.locator('main')).toContainText('This product uses the TMDB API but is not endorsed or certified by TMDB.');
});

test('public mode excludes adult-marked titles from lists and direct detail routes', async ({ request }) => {
  const origin = 'http://127.0.0.1:3032';
  const search = await request.get(`${origin}/search?q=public-filter-check`);
  expect(search.ok()).toBe(true);
  const html = await search.text();
  expect(html).not.toContain('/movie/42');
  expect(html).toContain('/tv/42');
  expect((await request.get(`${origin}/movie/42`)).status()).toBe(404);
  const home = await request.get(origin);
  expect(await home.text()).not.toContain('/movie/42');
  const discover = await request.get(`${origin}/discover?type=all&sort=rating`);
  expect(await discover.text()).not.toContain('Rated Film');
  const activity = await (await request.get('http://127.0.0.1:3031/activity')).json();
  expect(activity).toEqual(expect.arrayContaining([expect.objectContaining({ path: 'search/multi', params: expect.objectContaining({ query: 'public-filter-check', include_adult: 'false' }) }), expect.objectContaining({ path: 'discover/movie', params: expect.objectContaining({ sort_by: 'vote_average.desc', include_adult: 'false' }) })]));
});
