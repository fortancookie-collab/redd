import { applyTranslations, getLang, setLang, type Lang } from '../lib/i18n';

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

    drop.querySelectorAll<HTMLAnchorElement>('.nav-menu-item').forEach((link) => {
      link.addEventListener('click', () => closeAll());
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

initLang();
initDropdowns();
