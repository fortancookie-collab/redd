import { getCountryDataList } from 'countries-list';
import type { Lang } from './i18n';

export interface CountryItem {
  iso2: string;
  label: string;
  dialCode: string;
}

export interface CountryGroup {
  id: 'latam' | 'north' | 'europe';
  label: string;
  countries: CountryItem[];
}

const GROUP_LABELS: Record<Lang, Record<CountryGroup['id'], string>> = {
  es: {
    latam: 'Latinoamérica y Caribe',
    north: 'Norteamérica',
    europe: 'Europa',
  },
  en: {
    latam: 'Latin America & Caribbean',
    north: 'North America',
    europe: 'Europe',
  },
};

const NORTH_AMERICA_CODES = new Set(['US', 'CA']);

function getLocalizedName(iso2: string, fallback: string, lang: Lang): string {
  try {
    const dn = new Intl.DisplayNames([lang], { type: 'region' });
    return dn.of(iso2) || fallback;
  } catch {
    return fallback;
  }
}

export function getCountryGroups(lang: Lang = 'es'): CountryGroup[] {
  const latam: CountryItem[] = [];
  const north: CountryItem[] = [];
  const europe: CountryItem[] = [];

  for (const c of getCountryDataList()) {
    if (c.continent !== 'NA' && c.continent !== 'SA' && c.continent !== 'EU') {
      continue;
    }
    const dial = c.phone?.[0] ? `+${c.phone[0]}` : '';
    const item: CountryItem = {
      iso2: c.iso2,
      label: getLocalizedName(c.iso2, c.name, lang),
      dialCode: dial,
    };

    if (c.continent === 'EU') {
      europe.push(item);
    } else if (NORTH_AMERICA_CODES.has(c.iso2)) {
      north.push(item);
    } else {
      latam.push(item);
    }
  }

  const byLabel = (a: CountryItem, b: CountryItem) => a.label.localeCompare(b.label, lang);
  latam.sort(byLabel);
  north.sort(byLabel);
  europe.sort(byLabel);

  const labels = GROUP_LABELS[lang];
  return [
    { id: 'latam', label: labels.latam, countries: latam },
    { id: 'north', label: labels.north, countries: north },
    { id: 'europe', label: labels.europe, countries: europe },
  ];
}
