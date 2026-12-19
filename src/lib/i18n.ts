export type Lang = 'es' | 'en';

export const LANG_KEY = 'redd_lang';

export const DICT = {
  es: {
    'nav.home': 'Inicio',
    'nav.categories': 'Categorías',
    'nav.contact': 'Contáctanos',
    'nav.menuOpen': 'Abrir menú',
    'nav.menuClose': 'Cerrar menú',
    'nav.cargadores': 'Cargadores',
    'nav.cables': 'Cables',
    'nav.audifonos': 'Audífonos',
    'nav.skip': 'Ir al contenido',
    'footer.rights': 'Todos los derechos reservados',
    'wa.general': 'Hola REDD, quiero cotizar productos del catálogo.',
    'wa.quoteBtn': 'Cotizar',
    'wa.quoteModel': 'Hola REDD, quiero cotizar el modelo {code} ({name}).',
    'wa.askMissing': 'Hola REDD, ¿tienen "{q}"?',
    'home.title': 'REDD · Cargadores, cables y audífonos',
    'home.heroAria': 'Presentación',
    'home.heroH1':
      '<span class="w"><span>Tecnología</span></span> <span class="w"><span>que</span></span> <span class="w"><span>va</span></span> <span class="w"><span><em>contigo.</em></span></span>',
    'home.heroDesc':
      'Cargadores, cables y audífonos REDD. Elige una categoría y cotiza directo por WhatsApp.',
    'home.viewCats': 'Ver categorías',
    'home.catTitle': 'Elige qué<br />quieres ver.',
    'home.catSub':
      'Cada categoría tiene su propia página con buscador y detalle de cada modelo.',
    'home.models': 'modelos',
    'home.modelCount': '{n} modelos',
    'cat.cargadores.label': 'Cargadores',
    'cat.cargadores.blurb': 'Turbo, PD, de pared y de auto.',
    'cat.cables.label': 'Cables',
    'cat.cables.blurb': 'Tipo C, Lightning, V8 y reforzados.',
    'cat.audifonos.label': 'Audífonos',
    'cat.audifonos.blurb': 'Vincha, inalámbricos y de cuello.',
    'cat.otros.label': 'Otros',
    'cat.otros.blurb': 'Accesorios REDD.',
    'cat.title': '{label} · REDD',
    'cat.searchLabel': 'Buscar por código o nombre',
    'cat.searchPlaceholder': 'Buscar RD-2087C, cable…',
    'cat.badgeNew': 'NUEVO',
    'cat.badgeOut': 'Agotado',
    'cat.emptyPrefix': 'No encontramos “',
    'cat.emptySuffix': '”',
    'cat.emptyDesc':
      'Revisa el código o prueba con una palabra más corta. También podemos avisarte cuando ingrese este modelo.',
    'cat.notifyPlaceholder': 'Tu WhatsApp (ej. +51 999 000 000)',
    'cat.notifyAria': 'Tu número de WhatsApp',
    'cat.notifyBtn': 'Avísame',
    'cat.notifyOk': '¡Anotado! Te avisaremos por WhatsApp si ingresa este modelo.',
    'cat.notifyErr': 'Ingresa un número de WhatsApp válido.',
    'cat.clear': 'Limpiar búsqueda',
    'cat.askWa': 'Preguntar por WhatsApp',
    'cat.viewDetail': 'Ver detalle de {code}',
    'vip.eyebrow': 'Acceso anticipado',
    'vip.title': 'Entérate antes que nadie de los nuevos modelos.',
    'vip.desc':
      'Déjanos tu WhatsApp y sé el primero en recibir fotos, códigos y novedades cuando lleguen nuevos cargadores, cables y audífonos REDD.',
    'vip.perk1': 'Aviso prioritario antes de publicarlos en la web',
    'vip.perk2': 'Fotos y códigos listos para cotizar por WhatsApp',
    'vip.perk3': 'Acceso directo a nuevos lanzamientos y stock',
    'vip.stripTitle':
      '¿Quieres enterarte antes que nadie cuando lleguen nuevos modelos?',
    'vip.stripBtn': 'Unirme a la lista VIP',
    'vip.dialogTitle': 'Recibe los nuevos ingresos antes que nadie.',
    'vip.dialogLead':
      'Déjanos tu WhatsApp y te enviaremos fotos y códigos apenas lleguen.',
    'vip.name': 'Nombre',
    'vip.namePh': 'Ej. Carlos Pérez',
    'vip.country': 'País',
    'vip.countryPh': 'Selecciona tu país',
    'vip.wa': 'WhatsApp',
    'vip.waPh': '+51 999 000 000',
    'vip.email': 'Correo electrónico',
    'vip.emailPh': 'correo@ejemplo.com',
    'vip.city': 'País',
    'vip.optional': '(opcional)',
    'vip.cityPh': 'Ej. Perú',
    'vip.errName': 'Escribe tu nombre para registrarte.',
    'vip.errCountry': 'Selecciona tu país.',
    'vip.errWa': 'Ingresa un número de WhatsApp válido.',
    'vip.errEmail': 'Ingresa un correo electrónico válido.',
    'vip.legend': '¿Qué novedades te interesan?',
    'vip.chip.Todo': 'Todo',
    'vip.chip.Cargadores': 'Cargadores',
    'vip.chip.Cables': 'Cables',
    'vip.chip.Audífonos': 'Audífonos',
    'vip.submit': 'Quiero acceso anticipado',
    'vip.note': 'Solo te escribimos cuando llegan modelos nuevos. Sin spam.',
    'vip.successTitle': '¡Listo! Ya estás en la lista VIP',
    'vip.successDesc':
      'Te avisaremos por WhatsApp antes de publicar los próximos ingresos de REDD.',
    'vip.successQuote': 'Cotizar ahora',
    'vip.successReset': 'Registrar otro número',
    'vip.errorFallback': 'No pudimos guardar tus datos. Intenta nuevamente.',
    'close.homeTitle': '¿Listo para armar tu pedido?',
    'close.homeDesc':
      'Agrega productos a tu lista de cotización o escríbenos directo por WhatsApp para atención inmediata.',
    'close.catTitle': '¿Armando tu pedido?',
    'close.catDesc':
      'Suma los modelos que necesites a tu lista o pregúntanos directo por WhatsApp si buscas un código específico.',
    'close.cta': 'Escribir por WhatsApp',
    'close.eyebrow': 'Contáctanos',
    'close.chip1': 'Venta por caja (PCS)',
    'close.chip2': 'Respuesta directa',
    'close.chip3': 'LatAm, EE. UU. y Europa',
    'close.cartTitle': 'Tu lista de cotización',
    'close.cartEmptyTitle': 'Arma tu cotización aquí',
    'close.cartEmptySub':
      'Agrega modelos desde el catálogo o añade un código rápido para empezar tu lista.',
    'close.openDrawer': 'Ver lista',
    'close.quickAddBtn': 'Añadir a la lista',
    'close.exploreLink': 'Explorar categorías',
    'close.quickTitle': 'Cotización rápida',
    'close.quickSub':
      'Indica un código o cantidad y abrimos WhatsApp con tu mensaje listo.',
    'close.modelLabel': 'Modelo o producto',
    'close.modelPh': 'Ej. RD-6146C o cargador turbo',
    'close.qtyLabel': 'Cantidad aproximada',
    'close.qty1': '1 caja',
    'close.qty3': '3 cajas',
    'close.qty5': '5+ cajas',
    'close.qtyMix': 'Surtido',
    'close.quickCta': 'Cotizar por WhatsApp',
    'close.waWithModel': 'Hola REDD, quiero cotizar {qty} del modelo {model}.',
    'close.waNoModel':
      'Hola REDD, quiero cotizar un pedido de {qty} del catálogo.',
    'cart.navLabel': 'Cotización',
    'cart.openAria': 'Abrir lista de cotización',
    'cart.title': 'Tu cotización',
    'cart.emptyTitle': 'Tu lista está vacía',
    'cart.emptyDesc':
      'Agrega productos del catálogo para enviarlos todos juntos en un solo mensaje por WhatsApp.',
    'cart.browse': 'Explorar categorías',
    'cart.addBtn': 'Añadir',
    'cart.addedBtn': 'En lista ({n})',
    'cart.addSheet': 'Añadir a la cotización',
    'cart.addedSheet': '¡Agregado a tu cotización!',
    'cart.directWa': 'Cotizar solo este modelo por WhatsApp',
    'cart.directWaAria': 'Cotizar {code} directo por WhatsApp',
    'cart.boxesLabel': 'Cajas',
    'cart.boxOne': 'caja',
    'cart.boxMany': 'cajas',
    'cart.modelOne': 'modelo',
    'cart.modelMany': 'modelos',
    'cart.notePh': 'Nota opcional: país, ciudad o consulta...',
    'cart.sendWa': 'Enviar cotización por WhatsApp',
    'cart.clear': 'Vaciar lista',
    'cart.removeAria': 'Quitar {code}',
    'cart.toastAdded': 'Agregado {code} a tu cotización',
    'cart.toastView': 'Ver lista',
    'cart.moreItems': '+ {n} modelos más · Ver lista completa',
    'sheet.close': 'Cerrar',
    'sheet.model': 'Modelo',
    'sheet.type': 'Tipo',
    'sheet.feature': 'Característica',
    'sheet.qty': 'Cantidad',
    'sheet.price': 'Precio',
    'sheet.availability': 'Disponibilidad',
    'sheet.outOfStock': 'Agotado temporalmente',
    'sheet.cta': 'Cotizar este modelo',
    'sheet.note': 'Se abre WhatsApp con el código del modelo ya escrito.',
    'sheet.zoom': 'Ampliar',
    'sheet.zoomAria': 'Ampliar foto en pantalla completa',
  },
  en: {
    'nav.home': 'Home',
    'nav.categories': 'Categories',
    'nav.contact': 'Contact us',
    'nav.menuOpen': 'Open menu',
    'nav.menuClose': 'Close menu',
    'nav.cargadores': 'Chargers',
    'nav.cables': 'Cables',
    'nav.audifonos': 'Headphones',
    'nav.skip': 'Skip to content',
    'footer.rights': 'All rights reserved',
    'wa.general': 'Hello REDD, I would like to quote products from the catalog.',
    'wa.quoteBtn': 'Quote',
    'wa.quoteModel': 'Hello REDD, I would like to quote model {code} ({name}).',
    'wa.askMissing': 'Hello REDD, do you carry "{q}"?',
    'home.title': 'REDD · Chargers, cables & headphones',
    'home.heroAria': 'Showcase',
    'home.heroH1':
      '<span class="w"><span>Tech</span></span> <span class="w"><span>that</span></span> <span class="w"><span>goes</span></span> <span class="w"><span><em>with you.</em></span></span>',
    'home.heroDesc':
      'REDD chargers, cables and headphones. Pick a category and request a quote directly on WhatsApp.',
    'home.viewCats': 'View categories',
    'home.catTitle': 'Choose what<br />you want to see.',
    'home.catSub':
      'Each category has its own page with search and detailed specs for every model.',
    'home.models': 'models',
    'home.modelCount': '{n} models',
    'cat.cargadores.label': 'Chargers',
    'cat.cargadores.blurb': 'Turbo, PD, wall and car chargers.',
    'cat.cables.label': 'Cables',
    'cat.cables.blurb': 'Type-C, Lightning, V8 and reinforced.',
    'cat.audifonos.label': 'Headphones',
    'cat.audifonos.blurb': 'Over-ear, wireless and neckband.',
    'cat.otros.label': 'Other',
    'cat.otros.blurb': 'REDD accessories.',
    'cat.title': '{label} · REDD',
    'cat.searchLabel': 'Search by code or name',
    'cat.searchPlaceholder': 'Search RD-2087C, cable…',
    'cat.badgeNew': 'NEW',
    'cat.badgeOut': 'Out of stock',
    'cat.emptyPrefix': 'We couldn’t find “',
    'cat.emptySuffix': '”',
    'cat.emptyDesc':
      'Double-check the model code or try a shorter word. We can also notify you when it arrives.',
    'cat.notifyPlaceholder': 'Your WhatsApp (e.g. +1 555 000 0000)',
    'cat.notifyAria': 'Your WhatsApp number',
    'cat.notifyBtn': 'Notify me',
    'cat.notifyOk': 'Got it! We will message you on WhatsApp if this model arrives.',
    'cat.notifyErr': 'Please enter a valid WhatsApp number.',
    'cat.clear': 'Clear search',
    'cat.askWa': 'Ask on WhatsApp',
    'cat.viewDetail': 'View details for {code}',
    'vip.eyebrow': 'Early access',
    'vip.title': 'Hear first when new models arrive.',
    'vip.desc':
      'Leave your WhatsApp and be the first to receive photos, codes and updates when new REDD chargers, cables and headphones arrive.',
    'vip.perk1': 'Priority alert before items are published online',
    'vip.perk2': 'Photos and codes ready to quote on WhatsApp',
    'vip.perk3': 'Direct access to new launches and stock',
    'vip.stripTitle': 'Want to hear first when new models arrive?',
    'vip.stripBtn': 'Join the VIP list',
    'vip.dialogTitle': 'Get new arrivals before anyone else.',
    'vip.dialogLead':
      'Leave your WhatsApp and we will send photos and codes as soon as they arrive.',
    'vip.name': 'Name',
    'vip.namePh': 'e.g. Carlos Perez',
    'vip.country': 'Country',
    'vip.countryPh': 'Select your country',
    'vip.wa': 'WhatsApp',
    'vip.waPh': '+1 555 000 0000',
    'vip.email': 'Email',
    'vip.emailPh': 'email@example.com',
    'vip.city': 'Country',
    'vip.optional': '(optional)',
    'vip.cityPh': 'e.g. Peru',
    'vip.errName': 'Please enter your name.',
    'vip.errCountry': 'Please select your country.',
    'vip.errWa': 'Please enter a valid WhatsApp number.',
    'vip.errEmail': 'Please enter a valid email address.',
    'vip.legend': 'Which arrivals interest you?',
    'vip.chip.Todo': 'All',
    'vip.chip.Cargadores': 'Chargers',
    'vip.chip.Cables': 'Cables',
    'vip.chip.Audífonos': 'Headphones',
    'vip.submit': 'Get early access',
    'vip.note': 'We only message you when new models arrive. No spam.',
    'vip.successTitle': 'You’re on the VIP list!',
    'vip.successDesc':
      'We will notify you on WhatsApp before publishing upcoming REDD arrivals.',
    'vip.successQuote': 'Quote now',
    'vip.successReset': 'Register another number',
    'vip.errorFallback': 'We could not save your details. Please try again.',
    'close.homeTitle': 'Ready to build your order?',
    'close.homeDesc':
      'Add products to your quote list or message us directly on WhatsApp for immediate assistance.',
    'close.catTitle': 'Building your order?',
    'close.catDesc':
      'Add the models you need to your quote list or ask us directly on WhatsApp for a specific code.',
    'close.cta': 'Message on WhatsApp',
    'close.eyebrow': 'Contact us',
    'close.chip1': 'Wholesale by box (PCS)',
    'close.chip2': 'Direct response',
    'close.chip3': 'LatAm, US & Europe',
    'close.cartTitle': 'Your quote list',
    'close.cartEmptyTitle': 'Build your quote here',
    'close.cartEmptySub':
      'Add models from the catalog or type a code below to start your quote list.',
    'close.openDrawer': 'View list',
    'close.quickAddBtn': 'Add to list',
    'close.exploreLink': 'Browse categories',
    'close.quickTitle': 'Quick quote',
    'close.quickSub':
      'Enter a model code or quantity and open WhatsApp with your message ready.',
    'close.modelLabel': 'Model or product',
    'close.modelPh': 'e.g. RD-6146C or turbo charger',
    'close.qtyLabel': 'Estimated quantity',
    'close.qty1': '1 box',
    'close.qty3': '3 boxes',
    'close.qty5': '5+ boxes',
    'close.qtyMix': 'Mixed',
    'close.quickCta': 'Quote on WhatsApp',
    'close.waWithModel':
      'Hello REDD, I would like to quote {qty} of model {model}.',
    'close.waNoModel':
      'Hello REDD, I would like to quote an order of {qty} from the catalog.',
    'cart.navLabel': 'Quote',
    'cart.openAria': 'Open quote list',
    'cart.title': 'Your quote list',
    'cart.emptyTitle': 'Your quote list is empty',
    'cart.emptyDesc':
      'Add products from the catalog to send them all together in one WhatsApp message.',
    'cart.browse': 'Browse categories',
    'cart.addBtn': 'Add',
    'cart.addedBtn': 'In list ({n})',
    'cart.addSheet': 'Add to quote list',
    'cart.addedSheet': 'Added to your quote!',
    'cart.directWa': 'Quote only this model on WhatsApp',
    'cart.directWaAria': 'Quote {code} directly on WhatsApp',
    'cart.boxesLabel': 'Boxes',
    'cart.boxOne': 'box',
    'cart.boxMany': 'boxes',
    'cart.modelOne': 'model',
    'cart.modelMany': 'models',
    'cart.notePh': 'Optional note: country, city or question...',
    'cart.sendWa': 'Send quote on WhatsApp',
    'cart.clear': 'Clear list',
    'cart.removeAria': 'Remove {code}',
    'cart.toastAdded': 'Added {code} to your quote',
    'cart.toastView': 'View list',
    'cart.moreItems': '+ {n} more models · View full list',
    'sheet.close': 'Close',
    'sheet.model': 'Model',
    'sheet.type': 'Type',
    'sheet.feature': 'Feature',
    'sheet.qty': 'Quantity',
    'sheet.price': 'Price',
    'sheet.availability': 'Availability',
    'sheet.outOfStock': 'Temporarily out of stock',
    'sheet.cta': 'Quote this model',
    'sheet.note': 'Opens WhatsApp with the model code prefilled.',
    'sheet.zoom': 'Zoom',
    'sheet.zoomAria': 'Open photo fullscreen',
  },
} as const;

export type I18nKey = keyof typeof DICT.es;

export function getLang(): Lang {
  if (typeof window === 'undefined') return 'es';
  try {
    const saved = localStorage.getItem(LANG_KEY);
    return saved === 'en' ? 'en' : 'es';
  } catch {
    return 'es';
  }
}

export function t(
  key: I18nKey,
  vars?: Record<string, string | number>,
  lang: Lang = getLang(),
): string {
  const table = DICT[lang] ?? DICT.es;
  let str: string = table[key] ?? DICT.es[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replaceAll(`{${k}}`, String(v));
    }
  }
  return str;
}

const PRODUCT_PHRASES: [RegExp, string][] = [
  [/\bCuellera sport con doble batería\b/gi, 'Sport neckband with dual battery'],
  [/\bCigarrera con doble salida\b/gi, 'Dual-output car charger'],
  [/\bCargador turbo\b/gi, 'Turbo charger'],
  [/\bCargador rápido\b/gi, 'Fast charger'],
  [/\bCarga rápida\b/gi, 'Fast charging'],
  [/\bCable reforzado\b/gi, 'Reinforced cable'],
  [/\bDoble salida\b/gi, 'Dual output'],
  [/\bDoble batería\b/gi, 'Dual battery'],
  [/\bDe pared\b/gi, 'Wall'],
  [/\bDe auto\b/gi, 'Car'],
  [/\bAudífonos\b/gi, 'Headphones'],
  [/\bAudífono\b/gi, 'Headphones'],
  [/\bVincha\b/gi, 'Over-ear'],
  [/\bCuellera\b/gi, 'Neckband'],
  [/\bCigarrera\b/gi, 'Car charger'],
  [/\bCargador\b/gi, 'Charger'],
  [/\bDado\b/gi, 'Wall adapter'],
  [/\bChupón\b/gi, 'In-ear'],
  [/\bInalámbricos\b/gi, 'Wireless'],
  [/\bInalámbrico\b/gi, 'Wireless'],
  [/\bReforzado\b/gi, 'Reinforced'],
  [/\bTipo c-c\b/gi, 'Type-C to C'],
  [/\bTipo C\b/gi, 'Type-C'],
  [/\bTipo V8\b/gi, 'Micro-USB V8'],
  [/\bTipo iPhone\b/gi, 'Lightning (iPhone)'],
  [/\bHoras\b/gi, 'Hours'],
  [/\bSalida\b/gi, 'Output'],
  [/\bCon\b/gi, 'With'],
  [/\bPara\b/gi, 'For'],
];

export function translateProductText(text: string, lang: Lang = getLang()): string {
  if (!text || lang === 'es') return text;
  let out = text;
  for (const [re, to] of PRODUCT_PHRASES) {
    out = out.replace(re, (match) => {
      const isAllUpper = match === match.toUpperCase() && /[A-Z]/.test(match);
      const isCap = match[0] === match[0].toUpperCase();
      if (isAllUpper && match.length <= 4) return to.toUpperCase();
      if (isCap) return to.charAt(0).toUpperCase() + to.slice(1);
      return to.charAt(0).toLowerCase() + to.slice(1);
    });
  }
  return out;
}

export function applyTranslations(lang: Lang = getLang()): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;

  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n as I18nKey | undefined;
    if (!key || !(key in DICT.es)) return;
    el.textContent = t(key, undefined, lang);
  });

  document.querySelectorAll<HTMLElement>('[data-i18n-html]').forEach((el) => {
    const key = el.dataset.i18nHtml as I18nKey | undefined;
    if (!key || !(key in DICT.es)) return;
    el.innerHTML = t(key, undefined, lang);
  });

  document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-i18n-placeholder]').forEach((el) => {
    const key = el.dataset.i18nPlaceholder as I18nKey | undefined;
    if (!key || !(key in DICT.es)) return;
    el.placeholder = t(key, undefined, lang);
  });

  document.querySelectorAll<HTMLElement>('[data-i18n-aria]').forEach((el) => {
    const key = el.dataset.i18nAria as I18nKey | undefined;
    if (!key || !(key in DICT.es)) return;
    el.setAttribute('aria-label', t(key, undefined, lang));
  });

  document.querySelectorAll<HTMLElement>('[data-cat-count]').forEach((el) => {
    const n = el.dataset.catCount ?? '0';
    const textNode = el.firstChild;
    const label = t('home.modelCount', { n }, lang) + ' ';
    if (textNode && textNode.nodeType === Node.TEXT_NODE) {
      textNode.textContent = label;
    } else {
      el.prepend(document.createTextNode(label));
    }
  });

  const waNumber = window.__REDD?.WA;
  if (waNumber) {
    const href = `https://wa.me/${waNumber}?text=${encodeURIComponent(t('wa.general', undefined, lang))}`;
    document.querySelectorAll<HTMLAnchorElement>('[data-wa-general]').forEach((a) => {
      a.href = href;
    });
  }

  document.querySelectorAll<HTMLButtonElement>('[data-set-lang]').forEach((btn) => {
    const active = btn.dataset.setLang === lang;
    btn.setAttribute('aria-pressed', String(active));
  });
}

export function setLang(lang: Lang): void {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // ignore storage errors
  }
  applyTranslations(lang);
  window.dispatchEvent(new CustomEvent('redd:langchange', { detail: { lang } }));
}
