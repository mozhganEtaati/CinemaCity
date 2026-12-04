'use client';

import { useState } from 'react';
import Icon from './icons';

export type Theme = 'dark' | 'light';

export default function ThemeToggle({ initialTheme }: { initialTheme: Theme }) {
  const [theme, setTheme] = useState(initialTheme);
  const next = theme === 'dark' ? 'light' : 'dark';
  const label = next === 'light' ? 'تم روشن' : 'تم تاریک';

  function toggle() {
    document.documentElement.dataset.theme = next;
    document.cookie = `cinemacity-theme=${next}; Path=/; Max-Age=31536000; SameSite=Lax`;
    setTheme(next);
  }

  return (
    <button type="button" className="icon-button theme-button" onClick={toggle} aria-label={label} title={label}>
      <Icon name={next === 'light' ? 'sun' : 'moon'} />
    </button>
  );
}
