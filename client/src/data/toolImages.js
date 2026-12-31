/**
 * Јавни алатки — one stock photo per public /alatki page (hero + og:image).
 * Plain data (no imports) so client/scripts/seo-prerender.mjs can read it.
 *
 * Photos are Unsplash, hotlinked from images.unsplash.com as the Unsplash API terms
 * require, with the photographer credited on the page. `src` is the base URL without
 * query; size/crop params are added by unsplashUrl().
 *
 * Two kinds of entry:
 *  - { local: '/images/x.jpg', alt }            — a photo in client/public/images
 *  - { src, alt, credit, creditUrl }            — Unsplash (hotlinked, credited)
 *
 * Keys: 'hub' · 'page:<path>' · 'group:<groupId>' · 'doccat:<categoryId>' · 'doc:<slug>' · 'peek:<group>/<slug>' · 'tool:<toolId>'.
 * A page without its own photo falls back to its section's photo (see toolImage()).
 */
const L = (file, alt) => ({ local: `/images/${file}`, alt });
const IMG = {
  files: L('documents1.jpg', 'Полици со подредени фасцикли и регистратори'),
  binders: L('documents2.jpg', 'Наредени регистратори со документи'),
  signing: L('documents3.jpg', 'Двајца луѓе прегледуваат и потпишуваат документ на маса'),
  papers: L('documents4.jpg', 'Куп документи и фасцикли во боја'),
  reading: L('documents5.jpg', 'Лице чита деловен документ на работна маса'),
  calculator: L('employment2.jpg', 'Калкулатор, документи и очила на работна маса'),
  office: L('employment3.jpg', 'Празна канцеларија со работни места'),
  hiring: L('employment4.jpg', 'Машина за пишување со лист „Job application"'),
  walking: L('employment1.jpg', 'Деловен човек со книга и торба'),
  idea: L('business1.jpg', 'Рака држи светилка — идеја'),
  towers: L('business2.jpg', 'Деловни згради од стакло'),
};

export const TOOL_IMAGES = {
  hub: IMG.towers,
  // Groups
  // Public pages outside /alatki (key = 'page:<path>').
  'page:/proverka': IMG.binders,
  'page:/proverka-rabotodavac': IMG.hiring,
  'page:/procenka-biznis': IMG.towers,
  'page:/test-biznis': IMG.idea,
  'page:/test-rabota': IMG.walking,
  'page:/contact': IMG.office,
  'page:/smetkovoditeli': IMG.calculator,
  'page:/blog': IMG.reading,
  'page:/topics': IMG.files,
  'page:/employment': IMG.hiring,
  'page:/corporate': IMG.towers,
  'page:/trademark': IMG.idea,
  'page:/residence': IMG.walking,

  'group:kalkulatori': IMG.calculator,
  'group:dokumenti': IMG.files,
  'group:ai-tim': IMG.idea,
  'group:usoglasenost': IMG.binders,
  'group:proverki': IMG.office,
  'group:kursevi': IMG.walking,
  'group:vo-terminalot': IMG.reading,
  // Calculators
  'tool:neto-plata': IMG.calculator,
  'tool:kaznena-kamata': IMG.signing,
  'tool:danok-na-dobivka': IMG.papers,
  'tool:dnevnici-stranstvo': IMG.walking,
  // Document categories (each document falls back to its category)
  'doccat:labourLaw': IMG.office,
  'doccat:rulebooks': IMG.binders,
  'doccat:personalDataProtection': IMG.files,
  'doccat:contracts': IMG.signing,
  'doccat:accounting': IMG.calculator,
  'doccat:other': IMG.reading,
  'doccat:centralRegister': IMG.towers,
  // Labour documents: hiring vs. the rest
  'doc:dogovor-za-vrabotuvanje': IMG.hiring,
  'doc:aneks-na-dogovor-za-vrabotuvanje': IMG.signing,
  'doc:potvrda-za-vrabotuvanje': IMG.hiring,
  'doc:reshenie-za-godishen-odmor': IMG.walking,
  'doc:odluka-za-neplateno-otsustvo': IMG.walking,
  'doc:odluka-za-isplata-na-regres-za-godishen-odmor': IMG.calculator,
  'doc:regres-za-godishen-odmor-multidokument': IMG.calculator,
  'doc:odluka-za-bonus': IMG.calculator,
  'doc:odluka-za-bonus-plakjanje': IMG.calculator,
  'doc:spogodba-za-prestanok-na-raboten-odnos': IMG.signing,
  'doc:opomena-do-vraboten': IMG.reading,
  'doc:predupreduvanje-pred-otkazhuvanje': IMG.reading,
  'doc:opomena-pred-tuzhba': IMG.papers,
  'doc:odluka-za-usvojuvanje-na-godishnata-smetka': IMG.binders,
  'doc:osnovanje-na-firma': IMG.idea,
  // Compliance checks
  'peek:usoglasenost/brz-pregled': IMG.papers,
  'peek:usoglasenost/vrabotuvanje-i-dogovori': IMG.hiring,
  'peek:usoglasenost/zashtita-i-prestanok': IMG.signing,
  'peek:usoglasenost/rabotno-vreme-i-odmor': IMG.office,
  'peek:usoglasenost/posebna-zashtita': IMG.walking,
  'peek:usoglasenost/lichni-podatoci': IMG.files,
  'peek:usoglasenost/arhivsko-rabotenje': IMG.files,
  'peek:usoglasenost/danok-na-dobivka': IMG.calculator,
  'peek:usoglasenost/ddv': IMG.calculator,
  'peek:usoglasenost/plati-i-pridonesi': IMG.calculator,
  'peek:usoglasenost/danochna-disciplina': IMG.reading,
  // Checks, courses, Terminal
  'peek:proverki/marketing': IMG.idea,
  'peek:proverki/intervju-sken': IMG.hiring,
  'peek:proverki/procenka-na-karakter': IMG.hiring,
  'peek:proverki/analiza-na-dogovor': IMG.reading,
  'peek:kursevi/udel-vo-trgovsko-drushtvo': IMG.towers,
  'peek:kursevi/lokalno-seo': IMG.idea,
  'peek:vo-terminalot/vraboteni': IMG.office,
  'peek:vo-terminalot/dogovori': IMG.signing,
  'peek:vo-terminalot/klienti-i-ponudi': IMG.idea,
  'peek:vo-terminalot/nabavki': IMG.papers,
  'peek:vo-terminalot/profil-i-objavi': IMG.towers,
};

const UTM = 'utm_source=nexa&utm_medium=referral';

/** Sized Unsplash URL (crop to w×h). */
export function unsplashUrl(src, w, h, q = 70) {
  return `${src}?auto=format&fit=crop&w=${w}&h=${h}&q=${q}`;
}

/** Photo for a page key, falling back to `fallbackKey` (its group). Null when none. */
export function toolImage(key, fallbackKey) {
  const img = TOOL_IMAGES[key] || (fallbackKey && TOOL_IMAGES[fallbackKey]) || null;
  if (!img) return null;
  if (img.local) {
    return { ...img, hero: img.local, heroSet: undefined, thumb: img.local, og: img.local, ogW: 640, ogH: 427, creditHref: null, unsplashHref: null };
  }
  return {
    ...img,
    hero: unsplashUrl(img.src, 960, 720),
    heroSet: `${unsplashUrl(img.src, 640, 480)} 640w, ${unsplashUrl(img.src, 960, 720)} 960w, ${unsplashUrl(img.src, 1280, 960)} 1280w`,
    thumb: unsplashUrl(img.src, 480, 270),
    og: unsplashUrl(img.src, 1200, 630, 75),
    ogW: 1200,
    ogH: 630,
    creditHref: img.creditUrl ? `${img.creditUrl}${img.creditUrl.includes('?') ? '&' : '?'}${UTM}` : null,
    unsplashHref: `https://unsplash.com/?${UTM}`,
  };
}

/** Month shown as „Ажурирано" on pages with legal explanations. */
export const CONTENT_UPDATED = 'декември 2026';
