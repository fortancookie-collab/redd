import { animate, inView, stagger, spring } from 'motion';
import { categoryHref } from '../lib/cms-defaults';
import { getLang, t, translateProductText } from '../lib/i18n';
import { loadCategories, loadProducts, loadSiteSettings } from '../lib/store';
import { withBase } from '../lib/url';
import { initEarlyAccessForms } from './early-access';

initEarlyAccessForms();

const heroData = window.__REDD.heroData ?? [];
const $ = <T extends HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
const $$ = <T extends HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll(s)) as T[];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const EASE = [0.16, 1, 0.3, 1] as const;

/* ───────── header ───────── */
const header = $('.site-header');
const onScroll = () => header.classList.toggle('is-stuck', scrollY > 24);
onScroll();
addEventListener('scroll', onScroll, { passive: true });

/* ───────── hero ───────── */
const slides = $$('#heroProduct .slide');
const dots = $$('#heroDots button, .hero-dots button');
const heroCode = $('#heroCode');
const heroName = $('#heroName');
let current = 0;
let timer: number | undefined;

slides.forEach((s, i) => {
  if (i !== 0) s.style.opacity = '0';
});

function show(next: number, dir = 1) {
  if (next === current) return;
  const out = slides[current];
  const inn = slides[next];
  slides[current].setAttribute('aria-hidden', 'true');
  inn.setAttribute('aria-hidden', 'false');
  if (reduced) {
    out.style.opacity = '0';
    inn.style.opacity = '1';
  } else {
    animate(out, { opacity: 0, y: -28 * dir, scale: 0.94, filter: 'blur(6px)' }, { duration: 0.5, ease: EASE });
    animate(
      inn,
      { opacity: [0, 1], y: [40 * dir, 0], scale: [0.92, 1], filter: ['blur(8px)', 'blur(0px)'] },
      { duration: 0.9, ease: EASE, delay: 0.1 },
    );
  }
  dots.forEach((d, i) => d.setAttribute('aria-current', String(i === next)));
  const d = heroData[next];
  const lang = getLang();
  heroCode.textContent = d.code;
  heroName.textContent =
    translateProductText(d.name, lang) +
    (d.specs.length ? ' · ' + d.specs.map((s) => translateProductText(s, lang)).join(' · ') : '');
  if (!reduced) animate([heroCode, heroName], { opacity: [0, 1], y: [10, 0] }, { duration: 0.6, ease: EASE, delay: stagger(0.06, { startDelay: 0.15 }) });
  current = next;
}
const cycle = () => {
  clearInterval(timer);
  if (reduced) return;
  timer = window.setInterval(() => show((current + 1) % slides.length), 4800);
};
dots.forEach((d, i) =>
  d.addEventListener('click', () => {
    show(i, i > current ? 1 : -1);
    cycle();
  }),
);
document.addEventListener('visibilitychange', () => (document.hidden ? clearInterval(timer) : cycle()));
cycle();

// entrada
if (!reduced) {
  const words = $$('#heroTitle .w > span');
  words.forEach((w) => (w.style.transform = 'translateY(110%)'));
  const side = $('#heroSide');
  side.style.opacity = '0';
  const hexBig = $('#hexBig');
  const prod = $('#heroProduct');
  const lab = $$('.hero-label, .hero-dots');
  lab.forEach((l) => (l.style.opacity = '0'));
  animate(hexBig, { scale: [0.55, 1], opacity: [0, 1], rotate: [-24, 0] }, { duration: 1.3, ease: EASE });
  animate(prod, { y: [90, 0], opacity: [0, 1], scale: [0.88, 1] }, { type: spring, stiffness: 90, damping: 16, delay: 0.25 });
  animate(words, { transform: ['translateY(110%)', 'translateY(0%)'] }, { duration: 1, ease: EASE, delay: stagger(0.08, { startDelay: 0.35 }) });
  animate(side, { opacity: [0, 1], y: [20, 0] }, { duration: 0.9, ease: EASE, delay: 0.85 });
  animate(lab, { opacity: [0, 1] }, { duration: 0.8, delay: 1.0 });
}

// parallax con el puntero + scroll
const hero = $('#hero');
const hexBig = $('#hexBig');
const prod = $('#heroProduct');
let tx = 0,
  ty = 0,
  cx = 0,
  cy = 0,
  raf = 0;
function loop() {
  cx += (tx - cx) * 0.08;
  cy += (ty - cy) * 0.08;
  const sy = Math.min(scrollY, 900);
  prod.style.translate = `${cx * 18}px ${cy * 12 - sy * 0.08}px`;
  hexBig.style.translate = `calc(-50% + ${-cx * 26}px) calc(-50% + ${-cy * 18 + sy * 0.05}px)`;
  hexBig.style.rotate = `${sy * 0.02}deg`;
  raf = Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001 || scrollY < 900 ? requestAnimationFrame(loop) : 0;
}
if (!reduced) {
  if (finePointer) {
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - 0.5;
      ty = (e.clientY - r.top) / r.height - 0.5;
      if (!raf) raf = requestAnimationFrame(loop);
    });
    hero.addEventListener('pointerleave', () => {
      tx = ty = 0;
      if (!raf) raf = requestAnimationFrame(loop);
    });
  }
  addEventListener('scroll', () => !raf && (raf = requestAnimationFrame(loop)), { passive: true });
}

/* ───────── aparición lenta y escalonada al hacer scroll ───────── */
let categoriesRevealed = false;
let catsObserver: IntersectionObserver | null = null;

function observeCategoryCards() {
  const catsWrap = document.querySelector<HTMLElement>('.cats');
  const cards = $$('.cats .cat-card');
  if (!catsWrap || !cards.length) return;

  if (catsObserver) {
    catsObserver.disconnect();
    catsObserver = null;
  }

  if (reduced || categoriesRevealed) {
    cards.forEach((c) => {
      c.style.opacity = '';
      c.style.transform = '';
    });
    return;
  }

  cards.forEach((c) => {
    c.style.opacity = '0';
    c.style.transform = 'translateY(46px) scale(0.95)';
  });

  const revealAll = () => {
    if (categoriesRevealed) return;
    categoriesRevealed = true;
    catsObserver?.disconnect();
    catsObserver = null;
    cards.forEach((c, idx) => {
      const anim = animate(
        c,
        { opacity: [0, 1], y: [46, 0], scale: [0.95, 1] },
        { duration: 1.1, ease: EASE, delay: idx * 0.14 },
      );
      anim.finished
        .then(() => {
          c.style.opacity = '';
          c.style.transform = '';
        })
        .catch(() => {
          c.style.opacity = '';
          c.style.transform = '';
        });
    });
  };

  const rect = catsWrap.getBoundingClientRect();
  if (rect.top < innerHeight * 0.92 && rect.bottom > 0) {
    revealAll();
    return;
  }

  catsObserver = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        revealAll();
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
  );
  catsObserver.observe(catsWrap);
}

observeCategoryCards();

if (!reduced) {
  const cl = $$('.vip-card, .closing h2, .closing p, .closing .btn, .catalog-head > *');
  cl.forEach((e) => {
    e.style.opacity = '0';
    e.style.transform = 'translateY(34px)';
  });
  inView(
    cl,
    (el) => {
      const anim = animate(
        el,
        { opacity: [0, 1], y: [34, 0] },
        { duration: 1.1, ease: EASE, delay: 0.06 },
      );
      anim.finished
        .then(() => {
          (el as HTMLElement).style.opacity = '';
          (el as HTMLElement).style.transform = '';
        })
        .catch(() => {});
    },
    { margin: '0px 0px -8% 0px' },
  );

  const perks = $$('.vip-perks li');
  perks.forEach((p) => {
    p.style.opacity = '0';
    p.style.transform = 'translateY(18px)';
  });
  const perksWrap = document.querySelector<HTMLElement>('.vip-perks');
  if (perksWrap && perks.length) {
    inView(
      perksWrap,
      () => {
        perks.forEach((p, idx) => {
          const anim = animate(
            p,
            { opacity: [0, 1], y: [18, 0] },
            { duration: 0.9, ease: EASE, delay: 0.18 + idx * 0.1 },
          );
          anim.finished
            .then(() => {
              p.style.opacity = '';
              p.style.transform = '';
            })
            .catch(() => {});
        });
      },
      { margin: '0px 0px -8% 0px' },
    );
  }
}

/* ───────── actualización por idioma ───────── */
function syncHomeLang() {
  const lang = getLang();
  document.title = t('home.title', undefined, lang);
  const d = heroData[current];
  if (d && heroName) {
    heroName.textContent =
      translateProductText(d.name, lang) +
      (d.specs.length ? ' · ' + d.specs.map((s) => translateProductText(s, lang)).join(' · ') : '');
  }
}
syncHomeLang();
window.addEventListener('redd:langchange', syncHomeLang);

/* ───────── sincronización CMS en inicio ───────── */
const esc = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const HEX_HOME = '100,45 75,88 25,88 0,45 25,2 75,2';

(async () => {
  try {
    const [categories, settings, products] = await Promise.all([
      loadCategories(),
      loadSiteSettings(),
      loadProducts(),
    ]);

    // 1. Orden y visibilidad de secciones de inicio
    const mainEl = document.getElementById('main');
    const sectionMap: Record<string, HTMLElement | null> = {
      hero: document.getElementById('hero'),
      categories: document.getElementById('categorias'),
      vip: document.getElementById('novedades'),
      closing: document.getElementById('contacto'),
    };
    if (mainEl && Array.isArray(settings.homeSections)) {
      for (const block of settings.homeSections) {
        const el = sectionMap[block.id];
        if (!el) continue;
        el.hidden = !block.visible;
        mainEl.appendChild(el);
      }
    }

    // 2. Renderizar tarjetas de categorías dinámicas
    const catsUl = document.querySelector<HTMLElement>('.cats');
    const totalEl = document.querySelector<HTMLElement>('.catalog-head .count b');
    if (catsUl && categories.length > 0) {
      const counts = new Map<string, number>();
      for (const p of products) {
        counts.set(p.cat, (counts.get(p.cat) ?? 0) + 1);
      }
      if (totalEl && products.length > 0) {
        totalEl.textContent = String(products.length);
      }

      const renderCats = () => {
        const lang = getLang();
        catsUl.innerHTML = categories
          .map((c) => {
            const label = lang === 'en' ? c.labelEn || c.label : c.label;
            const blurb = lang === 'en' ? c.blurbEn || c.blurb : c.blurb;
            const img = c.coverUrl || withBase(c.coverImage || '/logo.svg');
            const n = counts.get(c.slug) ?? 0;
            return `
              <li>
                <a class="cat-card" href="${esc(categoryHref(c.slug))}">
                  <span class="hexbg" aria-hidden="true">
                    <svg viewBox="-4 -4 108 98"><polygon points="${HEX_HOME}" fill="#fdeced" stroke="#fdeced" stroke-width="6" stroke-linejoin="round" /></svg>
                  </span>
                  <span class="photo">
                    <img src="${esc(img)}" alt="${esc(label)}" loading="lazy" decoding="async" width="500" height="500" />
                  </span>
                  <span class="cat-info">
                    <span class="cat-name">${esc(label)}</span>
                    <span class="cat-blurb">${esc(blurb)}</span>
                    <span class="cat-count" data-cat-count="${n}">${esc(t('home.modelCount', { n }, lang))}
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                    </span>
                  </span>
                </a>
              </li>
            `;
          })
          .join('');
        observeCategoryCards();
      };

      renderCats();
      window.addEventListener('redd:langchange', renderCats);
    }
  } catch {
    // Mantener HTML estático si hay error
  }
})();
