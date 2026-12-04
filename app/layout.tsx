import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import '@fontsource-variable/vazirmatn';
import './globals.css';
import { SiteFooter, SiteHeader } from './site-chrome';

export const metadata: Metadata = {
  title: 'CinemaCity',
  description: 'کشف فیلم‌ها و سریال‌ها',
};

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const theme = (await cookies()).get('cinemacity-theme')?.value === 'light' ? 'light' : 'dark';
  return (
    <html lang="fa" dir="rtl" data-theme={theme}>
      <body><SiteHeader theme={theme} />{children}<SiteFooter /></body>
    </html>
  );
}
