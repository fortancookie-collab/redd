import { animate } from 'motion';
import { getCountryGroups } from '../lib/countries';
import { getLang, t, type Lang } from '../lib/i18n';
import { submitLead, type LeadSource } from '../lib/store';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE = [0.16, 1, 0.3, 1] as const;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function populateCountrySelect(select: HTMLSelectElement, lang: Lang) {
  const prevIso = select.selectedOptions[0]?.dataset.iso2 || '';
  const groups = getCountryGroups(lang);

  const ph = document.createElement('option');
  ph.value = '';
  ph.disabled = true;
  ph.selected = !prevIso;
  ph.dataset.i18n = 'vip.countryPh';
  ph.textContent = t('vip.countryPh', undefined, lang);

  const frag = document.createDocumentFragment();
  frag.appendChild(ph);

  for (const g of groups) {
    const og = document.createElement('optgroup');
    og.label = g.label;
    og.dataset.groupId = g.id;
    for (const c of g.countries) {
      const opt = document.createElement('option');
      opt.value = c.label;
      opt.dataset.iso2 = c.iso2;
      opt.dataset.dial = c.dialCode;
      opt.textContent = c.dialCode ? `${c.label} (${c.dialCode})` : c.label;
      if (prevIso && c.iso2 === prevIso) opt.selected = true;
      og.appendChild(opt);
    }
    frag.appendChild(og);
  }

  select.replaceChildren(frag);
}

export function initEarlyAccessForms(root: ParentNode = document): void {
  const forms = Array.from(root.querySelectorAll<HTMLFormElement>('[data-vip-form]'));
  for (const form of forms) {
    if (form.dataset.bound === '1') continue;
    form.dataset.bound = '1';

    const source = (form.dataset.source as LeadSource) || 'acceso_anticipado';
    const errorEl = form.querySelector<HTMLElement>('[data-vip-error]');
    const successEl = form.querySelector<HTMLElement>('[data-vip-success]');
    const submitBtn = form.querySelector<HTMLButtonElement>('.vip-submit');
    const resetBtn = form.querySelector<HTMLButtonElement>('[data-vip-reset]');
    const countrySelect = form.querySelector<HTMLSelectElement>('[data-vip-country]');
    const waInput = form.querySelector<HTMLInputElement>('input[name="whatsapp"]');

    let lastDialPrefix = '';

    if (countrySelect) {
      populateCountrySelect(countrySelect, getLang());
      countrySelect.addEventListener('change', () => {
        const dial = countrySelect.selectedOptions[0]?.dataset.dial || '';
        if (waInput && dial) {
          waInput.placeholder = `${dial} 999 000 000`;
          const cur = waInput.value.trim();
          if (!cur || cur === lastDialPrefix || cur === `${lastDialPrefix} `) {
            waInput.value = `${dial} `;
          }
          lastDialPrefix = dial;
        }
      });
    }

    window.addEventListener('redd:langchange', () => {
      if (countrySelect) {
        populateCountrySelect(countrySelect, getLang());
      }
    });

    const showError = (msg: string) => {
      if (!errorEl) return;
      errorEl.textContent = msg;
      errorEl.hidden = false;
    };
    const clearError = () => {
      if (!errorEl) return;
      errorEl.textContent = '';
      errorEl.hidden = true;
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearError();

      const lang = getLang();
      const fd = new FormData(form);
      // Campo trampa invisible contra bots
      const honeypot = String(fd.get('company_website') ?? '').trim();
      if (honeypot) {
        form.classList.add('is-done');
        if (successEl) successEl.hidden = false;
        return;
      }
      const name = String(fd.get('name') ?? '').trim();
      const country = String(fd.get('country') ?? '').trim();
      const whatsapp = String(fd.get('whatsapp') ?? '').trim();
      const email = String(fd.get('email') ?? '').trim();

      if (name.length < 2) {
        showError(t('vip.errName', undefined, lang));
        return;
      }
      if (!country) {
        showError(t('vip.errCountry', undefined, lang));
        return;
      }
      if (whatsapp.replace(/\D/g, '').length < 7) {
        showError(t('vip.errWa', undefined, lang));
        return;
      }
      if (!EMAIL_RE.test(email)) {
        showError(t('vip.errEmail', undefined, lang));
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.classList.add('is-loading');
      }

      try {
        await submitLead({
          name,
          whatsapp,
          email,
          city: country,
          interests: ['Todo'],
          source,
        });

        form.classList.add('is-done');
        if (successEl) {
          successEl.hidden = false;
          if (!reduced) {
            animate(
              successEl,
              { opacity: [0, 1], y: [14, 0] },
              { duration: 0.45, ease: EASE },
            );
          }
        }
        form.dispatchEvent(new CustomEvent('vip:submitted', { bubbles: true }));
      } catch (err) {
        showError(
          err instanceof Error
            ? err.message
            : t('vip.errorFallback', undefined, lang),
        );
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.classList.remove('is-loading');
        }
      }
    });

    resetBtn?.addEventListener('click', () => {
      form.reset();
      lastDialPrefix = '';
      if (countrySelect) populateCountrySelect(countrySelect, getLang());
      if (waInput) waInput.placeholder = t('vip.waPh', undefined, getLang());
      form.classList.remove('is-done');
      if (successEl) successEl.hidden = true;
      clearError();
    });
  }
}
