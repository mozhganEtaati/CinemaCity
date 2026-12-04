import Link from 'next/link';
import Icon from './icons';
import ThemeToggle, { type Theme } from './theme-toggle';

function Brand() {
  return <Link href="/" className="brand"><span className="brand-mark"><Icon name="film" size={22} /></span><span>سینما<span>سیتی</span></span></Link>;
}

export function SiteHeader({ theme }: { theme: Theme }) {
  return (
    <header className="site-header">
      <div className="wrap header-inner">
        <Brand />
        <nav className="site-nav" aria-label="ناوبری اصلی">
          <Link href="/">خانه</Link>
          <Link href="/#popular-movies">فیلم‌ها</Link>
          <Link href="/#popular-series">سریال‌ها</Link>
          <Link href="/discover">کشف آثار</Link>
        </nav>
        <div className="header-actions">
          <Link href="/search" className="icon-button" aria-label="جست‌وجو" title="جست‌وجو"><Icon name="search" /></Link>
          <ThemeToggle initialTheme={theme} />
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-content">
        <div className="footer-main">
          <Brand />
          <nav aria-label="پیوندهای پایین صفحه"><Link href="/search">جست‌وجو</Link><Link href="/discover">کشف آثار</Link><Link href="/about">دربارهٔ سینماسیتی</Link></nav>
        </div>
        <p className="footer-credit" lang="en" dir="ltr">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
      </div>
    </footer>
  );
}
