import Image from 'next/image';

export const metadata = { title: 'دربارهٔ سینماسیتی' };

export default function AboutPage() {
  return (
    <main className="wrap catalog-page">
      <h1>دربارهٔ سینماسیتی</h1>
      <p>سینماسیتی برای جست‌وجو و کشف فیلم‌ها و سریال‌هاست.</p>
      <section className="detail-section" aria-labelledby="tmdb-heading">
        <h2 id="tmdb-heading">منبع اطلاعات آثار</h2>
        <a href="https://www.themoviedb.org/" aria-label="The Movie Database" className="tmdb-logo"><Image src="/tmdb-logo.svg" alt="TMDB" width={78} height={36} unoptimized /></a>
        <p lang="en" dir="ltr">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
      </section>
    </main>
  );
}
