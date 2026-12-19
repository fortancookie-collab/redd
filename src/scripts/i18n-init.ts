import { categoryHref } from '../lib/cms-defaults';
import { applyTranslations, getLang, setLang, t, type I18nKey, type Lang } from '../lib/i18n';
import { loadCategories, loadProducts, loadSiteSettings } from '../lib/store';

const esc = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const initLang = () => {
  applyTranslations(getLang());
  document.querySelectorAll<HTMLButtonElement>('[data-set-lang]').forEach((btn) => {
    if (btn.dataset.langBound === '1') return;
    btn.dataset.langBound = '1';
    btn.addEventListener('click', () => {
      const target = btn.dataset.setLang === 'en' ? 'en' : 'es';
      setLang(target as Lang);
    });
  });
};

const initDropdowns = () => {
  const drops = Array.from(document.querySelectorAll<HTMLElement>('[data-nav-drop]'));
  const closeAll = () => {
    drops.forEach((drop) => {
      drop.classList.remove('is-open');
      drop.querySelector<HTMLButtonElement>('.nav-drop-btn')?.setAttribute('aria-expanded', 'false');
    });
  };

  drops.forEach((drop) => {
    if (drop.dataset.dropBound === '1') return;
    drop.dataset.dropBound = '1';
    const trigger = drop.querySelector<HTMLButtonElement>('.nav-drop-btn');
    if (!trigger) return;

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !drop.classList.contains('is-open');
      closeAll();
      if (willOpen) {
        drop.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
      }
    });

    drop.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('.nav-menu-item')) {
        closeAll();
      }
    });
  });

  document.addEventListener('click', (e) => {
    if (!(e.target as HTMLElement | null)?.closest('[data-nav-drop]')) {
      closeAll();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAll();
  });
};

const initMobileMenu = () => {
  const btn = document.getElementById('mobMenuBtn') as HTMLButtonElement | null;
  const menu = document.getElementById('mobileMenu') as HTMLElement | null;
  const backdrop = document.getElementById('mobMenuBackdrop') as HTMLElement | null;
  if (!btn || !menu || !backdrop || btn.dataset.mobBound === '1') return;
  btn.dataset.mobBound = '1';

  const setOpen = (open: boolean) => {
    btn.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', t(open ? 'nav.menuClose' : 'nav.menuOpen'));
    menu.hidden = !open;
    backdrop.hidden = !open;
  };

  btn.addEventListener('click', () => {
    const isOpen = btn.getAttribute('aria-expanded') === 'true';
    setOpen(!isOpen);
  });

  backdrop.addEventListener('click', () => setOpen(false));

  menu.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a')) setOpen(false);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) setOpen(false);
  });

  window.addEventListener('redd:langchange', () => {
    const isOpen = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-label', t(isOpen ? 'nav.menuClose' : 'nav.menuOpen'));
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 760 && !menu.hidden) setOpen(false);
  });
};

const refreshClosingQuotes = () => {
  const lang = getLang();
  const waNum = window.__REDD?.WA || '8619550553332';
  document.querySelectorAll<HTMLFormElement>('form[data-closing-quote]').forEach((form) => {
    const activeBtn =
      form.querySelector<HTMLButtonElement>('.cq-qty.is-active') ??
      form.querySelector<HTMLButtonElement>('.cq-qty');
    const qtyKey = (activeBtn?.dataset.qtyKey || 'close.qty1') as I18nKey;
    const qty = t(qtyKey, undefined, lang);
    const modelInput = form.querySelector<HTMLInputElement>('input[name="model"]');
    const model = modelInput?.value.trim() || '';
    const msg = model
      ? t('close.waWithModel', { qty, model }, lang)
      : t('close.waNoModel', { qty }, lang);

    const preview = form.querySelector<HTMLElement>('[data-cq-preview]');
    if (preview) preview.textContent = `“${msg}”`;

    const link = form.querySelector<HTMLAnchorElement>('[data-cq-link]');
    if (link) {
      link.href = `https://wa.me/${waNum}?text=${encodeURIComponent(msg)}`;
    }
  });
};

const initClosingQuote = () => {
  const forms = Array.from(document.querySelectorAll<HTMLFormElement>('form[data-closing-quote]'));
  if (!forms.length) return;

  forms.forEach((form) => {
    if (form.dataset.cqBound === '1') return;
    form.dataset.cqBound = '1';

    const qtyBtns = Array.from(form.querySelectorAll<HTMLButtonElement>('.cq-qty'));
    qtyBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        qtyBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        refreshClosingQuotes();
      });
    });

    const modelInput = form.querySelector<HTMLInputElement>('input[name="model"]');
    modelInput?.addEventListener('input', refreshClosingQuotes);
    modelInput?.addEventListener('change', refreshClosingQuotes);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      refreshClosingQuotes();
      const link = form.querySelector<HTMLAnchorElement>('[data-cq-link]');
      link?.click();
    });
  });

  window.addEventListener('redd:langchange', refreshClosingQuotes);
  refreshClosingQuotes();
};

const syncDynamicNav = async () => {
  try {
    const [categories, settings, products] = await Promise.all([
      loadCategories(),
      loadSiteSettings(),
      loadProducts(window.__REDD?.SEED ?? []),
    ]);

    if (settings.whatsappNumber && window.__REDD) {
      window.__REDD.WA = settings.whatsappNumber;
      applyTranslations(getLang());
      refreshClosingQuotes();
    }

    if (products.length) {
      const optionsHtml = products
        .map((p) => `<option value="${esc(p.code)}">${esc(p.code)} · ${esc(p.name)}</option>`)
        .join('');
      document.querySelectorAll<HTMLDataListElement>('datalist[data-cq-codes]').forEach((dl) => {
        dl.innerHTML = optionsHtml;
      });
    }

    const counts = new Map<string, number>();
    for (const p of products) {
      counts.set(p.cat, (counts.get(p.cat) ?? 0) + 1);
    }

    const params = new URLSearchParams(location.search);
    const activeSlug = window.__REDD?.CAT_ID || params.get('cat') || '';

    const renderMenus = () => {
      const lang = getLang();
      const html = categories
        .map((c) => {
          const label = lang === 'en' ? c.labelEn || c.label : c.label;
          const blurb = lang === 'en' ? c.blurbEn || c.blurb : c.blurb;
          const isCurrent = activeSlug && activeSlug === c.slug;
          const count = counts.get(c.slug) ?? 0;
          return `
            <a class="nav-menu-item" role="menuitem" href="${esc(categoryHref(c.slug))}"${isCurrent ? ' aria-current="page"' : ''}>
              <span class="nav-menu-txt">
                <b>${esc(label)}</b>
                <small>${esc(blurb)}</small>
              </span>
              <span class="nav-menu-count">${count}</span>
            </a>
          `;
        })
        .join('');

      document.querySelectorAll<HTMLElement>('.nav-menu, .mob-cat-list').forEach((el) => {
        el.innerHTML = html;
      });
    };

    renderMenus();
    window.addEventListener('redd:langchange', renderMenus);
  } catch {
    // Mantener menú estático si no hay red
  }
};

initLang();
initDropdowns();
initMobileMenu();
initClosingQuote();
syncDynamicNav();
