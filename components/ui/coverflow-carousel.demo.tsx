'use client';

import { CoverflowCarousel, type CoverflowSlide } from './coverflow-carousel';

const R2 = 'https://pub-940ccf6255b54fa799a9b01050e6c227.r2.dev/stock-images';
const unsplash = (id: string) => `https://images.unsplash.com/photo-${id}?w=640&h=640&fit=crop&q=70&auto=format`;
const samples = [
  [`${R2}/767d99bb371a54d0d36751e8cecae43c.jpg`, 'Diver silhouetted inside a sunset seascape shaped like a profile', 'Tidewater', 'Long Player', '2019', 'Ada Ferrow', '3:42'],
  [`${R2}/821d815affa6496c39cbdeeec7a84603.jpg`, 'Double-exposure portrait blended with a city skyline at dusk', 'Nightshift', 'Long Player', '2021', 'Kell Mora', '4:08'],
  [`${R2}/937438c560ada1c83317f2c11b3454b0.jpg`, 'Motion-blurred side-profile portrait against a deep orange backdrop', 'Overexposed', 'Single', '2018', 'Juno Vale', '2:57'],
  [`${R2}/98f89cb9994f5c382ab964062c4039db.jpg`, 'Figure holding a racket that dissolves into a swirling cloud at dusk', 'Slow Bloom', 'EP', '2022', 'Rue Alcott', '3:15'],
  [`${R2}/ddcbee38be8b7274e19e132d7ab35b53.jpg`, 'Hand gesture with a cutout of a bird flying through the fingers', 'Open Palm', 'Single', '2020', 'Ada Ferrow', '3:01'],
  [unsplash('1470071459604-3b5ec3a7fe05'), 'Fog rolling through a forested valley at first light', 'Low Country', 'Long Player', '2017', 'Sim Oyo', '5:20'],
  [unsplash('1500534314209-a25ddb2bd429'), 'Sunlit dune ridge under a hard blue sky', 'Dry Season', 'EP', '2016', 'Juno Vale', '2:44'],
  [unsplash('1441974231531-c6227db76b6e'), 'Sunlight breaking through a dense stand of trees', 'Understory', 'Single', '2023', 'Kell Mora', '3:38'],
  [unsplash('1493246507139-91e8fad9978e'), 'Pastel abstract of coloured smoke against a pale ground', 'Paper Lantern', 'Single', '2021', 'Rue Alcott', '2:19'],
  [unsplash('1501785888041-af3ef285b470'), 'Mountain lake mirroring a ridgeline at dusk', 'Still Water', 'Long Player', '2015', 'Ada Ferrow', '4:51'],
  [unsplash('1465101162946-4377e57745c3'), 'Long exposure of light trails over a dark landscape', 'Third Rail', 'EP', '2024', 'Sim Oyo', '3:07'],
  [unsplash('1519681393784-d120267933ba'), 'Snow-covered peak lit by a cold morning sun', 'Undertow', 'Single', '2020', 'Juno Vale', '3:29'],
] as const;

const slides: CoverflowSlide[] = samples.map(([src, alt, title, subtitle, year, producer, length]) => ({
  id: title, src, alt, title, subtitle,
  meta: [{ label: 'Year', value: year }, { label: 'Producer', value: producer }, { label: 'Length', value: length }],
}));

export default function CoverflowDemo() {
  return <div className="w-full overflow-hidden bg-background py-6"><CoverflowCarousel slides={slides} showCaption /></div>;
}
