'use client';

import Image from 'next/image';
import { useState } from 'react';

const imageLabels = { poster: 'پوستر', backdrop: 'تصویر پس‌زمینه', profile: 'تصویر بازیگر', still: 'تصویر قسمت', gallery: 'تصویر' };

export default function Poster({ src, title, kind = 'poster', preload = false }: { src: string | null; title: string; kind?: keyof typeof imageLabels; preload?: boolean }) {
  const [failedSource, setFailedSource] = useState<string | null>(null);

  return (
    <div className={`poster poster-${kind}`}>
      {src && src !== failedSource ? (
        <Image
          src={src}
          alt={`${imageLabels[kind]} ${title}`}
          fill
          preload={preload}
          sizes={kind === 'backdrop' ? '100vw' : kind === 'gallery' ? '(max-width: 640px) 45vw, 30vw' : kind === 'still' ? '(max-width: 640px) 100vw, 240px' : '(max-width: 640px) 150px, 225px'}
          onError={() => setFailedSource(src)}
        />
      ) : (
        <span>{imageLabels[kind]} در دسترس نیست</span>
      )}
    </div>
  );
}
