const films = [
  { title: 'تل ماسه: قسمت سوم', meta: 'فیلم · ۲۰۲۶', image: 'dune', path: '/movie/1170608', trailer: 'uJqaGLmZpGo' },
  { title: 'Trinity', meta: 'سریال · ۲۰۲۶', image: 'trinity', path: '/tv/294607', trailer: 'oMeVvhr7GZw' },
  { title: 'سقوط نهنگ', meta: 'فیلم · ۲۰۲۶', image: 'whale', path: '/movie/1255833', trailer: '1dyCLoB0-nA' },
];

const motion = window.Motion;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const tabs = [...document.querySelectorAll('[role="tab"]')];
const feature = document.querySelector('#featured');
const title = document.querySelector('#feature-title');
const meta = document.querySelector('#feature-meta');
const watch = document.querySelector('#watch');
const dialog = document.querySelector('dialog');
const player = document.querySelector('.player');
let current = 0;
let featureAnimation;

function select(index, focus = false) {
  const film = films[index];
  if (focus) tabs[index].focus();
  if (current === index) return;
  current = index;
  tabs.forEach((tab, i) => {
    tab.setAttribute('aria-selected', String(i === index));
    tab.tabIndex = i === index ? 0 : -1;
  });
  feature.setAttribute('aria-labelledby', tabs[index].id);
  document.querySelector('#feature-image').src = 'assets/' + film.image + '.jpg';
  title.textContent = film.title;
  title.href = new URL(film.path, title.href).href;
  meta.textContent = film.meta;
  watch.href = 'https://www.youtube.com/watch?v=' + film.trailer;
  featureAnimation?.cancel();
  if (!reduced.matches) {
    featureAnimation = motion?.animate(feature.querySelectorAll('img, .feature-content'), { opacity: [0.55, 1] }, { duration: 0.36 });
  }
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => select(index));
  tab.addEventListener('keydown', event => {
    const targets = { ArrowLeft: (index + 1) % tabs.length, ArrowRight: (index + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 };
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    select(targets[event.key], true);
  });
});

watch.addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const film = films[current];
  document.querySelector('#trailer-name').textContent = 'تریلر ' + film.title;
  document.querySelector('#youtube').href = watch.href;
  const iframe = document.createElement('iframe');
  iframe.title = 'تریلر ' + film.title;
  iframe.src = 'https://www.youtube-nocookie.com/embed/' + film.trailer + '?autoplay=1&rel=0';
  iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  iframe.allowFullscreen = true;
  player.replaceChildren(iframe);
  dialog.showModal();
});
dialog.addEventListener('close', () => {
  player.replaceChildren();
  watch.focus({ preventScroll: true });
});

if (motion && !reduced.matches) {
  const hero = document.querySelector('[data-enter]');
  hero.classList.add('is-entering');
  motion.animate(document.querySelectorAll('[data-enter] .story > *, [data-enter] .feature'),
    { opacity: [0, 1], y: [12, 0] }, { duration: 0.48, delay: motion.stagger(0.06), ease: 'easeOut' })
    .then(() => hero.classList.replace('is-entering', 'is-entered'));
}
