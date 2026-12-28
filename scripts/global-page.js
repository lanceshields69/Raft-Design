/*
 * Global brand launch page (/services/globalization/, /ja/services/globalization/, and any language added later)
 * plus the privacy pages (/privacy/, /ja/privacy/).
 *
 * Called from build-pages.js. Everything on these pages is rendered in full from:
 *   content/global/facts.json   numbers, URLs, images, the language registry
 *   content/global/<lang>.json  every visible string, alt text, form message and
 *                               structured-data field for one language
 * The list of languages is read from the files in content/global/. Adding a
 * language means adding <lang>.json and one entry in facts.json "languages".
 *
 * The build fails on a missing or extra key, an empty string, an em dash, or a
 * [bracket] placeholder that is not on the allowed list. With --release every
 * placeholder fails, allowed or not.
 *
 * Header and footer: a language with a "chrome" block gets a translated nav
 * (Japanese today). A language without one gets the English nav until the
 * whole site is localized in that language (see CLAUDE.md).
 */
const fs = require('fs');
const path = require('path');

const ALLOWED_PLACEHOLDERS = [
];
// Keys that may be an empty string ("" means "not used in this language").
const EMPTY_OK = ['form.furigana', 'form.consentBefore', 'privacy.sections.0.h'];
const OPTIONAL_TOP = ['chrome'];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = (s) => esc(s).replace(/"/g, '&quot;');

function flatten(obj, prefix, out) {
  if (Array.isArray(obj)) obj.forEach((v, i) => flatten(v, prefix + (prefix ? '.' : '') + i, out));
  else if (obj && typeof obj === 'object') Object.keys(obj).forEach((k) => flatten(obj[k], prefix + (prefix ? '.' : '') + k, out));
  else out[prefix] = obj;
  return out;
}

function load(ROOT) {
  const dir = path.join(ROOT, 'content/global');
  const facts = JSON.parse(fs.readFileSync(path.join(dir, 'facts.json'), 'utf8'));
  const langs = {};
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.json') || f === 'facts.json') continue;
    langs[f.replace(/\.json$/, '')] = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  }
  return { facts, langs };
}

function validate(facts, langs, release) {
  const errors = [];
  const registry = facts.languages.map((l) => l.code);
  for (const code of Object.keys(langs)) if (!registry.includes(code)) errors.push(`content/global/${code}.json has no entry in facts.json "languages"`);
  for (const code of registry) if (!langs[code]) errors.push(`facts.json lists "${code}" but content/global/${code}.json is missing`);
  const ref = langs[facts.defaultLang];
  const refKeys = flatten(ref, '', {});
  const isOptional = (k) => OPTIONAL_TOP.includes(k.split('.')[0]);
  for (const [code, L] of Object.entries(langs)) {
    const flat = flatten(L, '', {});
    for (const k of Object.keys(refKeys)) {
      if (isOptional(k) && !L[k.split('.')[0]]) continue;
      if (!(k in flat)) errors.push(`${code}: missing key "${k}"`);
    }
    for (const k of Object.keys(flat)) if (!(k in refKeys) && !(isOptional(k) && !ref[k.split('.')[0]])) errors.push(`${code}: extra key "${k}" (not in ${facts.defaultLang}.json)`);
    for (const [k, v] of Object.entries(flat)) {
      if (typeof v !== 'string') continue;
      if (v.trim() === '' && !EMPTY_OK.includes(k)) errors.push(`${code}: "${k}" is empty`);
      if (/[—–]/.test(v)) errors.push(`${code}: "${k}" contains a dash character (em or en dash)`);
      if (/\[[^\]]*\]/.test(v)) {
        if (release) errors.push(`${code}: open placeholder in "${k}" (release build)`);
        else if (!ALLOWED_PLACEHOLDERS.includes(k)) errors.push(`${code}: unexpected [bracket] placeholder in "${k}"`);
      }
    }
    if (code === 'ja' && !L.form.furigana) errors.push('ja: form.furigana is required for Japanese');
    if (code !== 'ja' && L.form.furigana) errors.push(`${code}: form.furigana is for Japanese only`);
  }
  if (errors.length) throw new Error('global page content:\n  ' + errors.join('\n  '));
}

// ------------------------------------------------------------- shared parts

function ctx(facts, langs, code) {
  const reg = facts.languages.find((l) => l.code === code);
  const L = langs[code];
  const EN = langs[facts.defaultLang];
  const localized = !!L.chrome;
  const chrome = L.chrome || EN.chrome;
  const navLang = localized ? code : facts.defaultLang; // language of the nav links
  const picker = L.picker || EN.picker;
  return { facts, langs, code, reg, L, EN, localized, chrome, navLang, picker, site: facts.site };
}

const url = (c, p) => c.site + p;
const link = (c, key) => c.facts.links[key][c.navLang];

// Same language switch as every other page (css/home.css .lang-switch): one button per language.
function switchHtml(c) {
  const btns = c.facts.languages.map((l) => {
    const glyph = `<span><i>${esc(l.glyph)}</i></span>`;
    return l.code === c.code
      ? `<span class="lang-switch__btn is-active" lang="${attr(l.htmlLang)}" aria-current="true">${glyph}</span>`
      : `<a class="lang-switch__btn" lang="${attr(l.htmlLang)}" hreflang="${attr(l.hreflang)}" href="${attr(l.path)}" aria-label="${attr(l.native)}">${glyph}</a>`;
  }).join('');
  return `<div class="lang-switch" role="group" aria-label="${attr(c.picker.label)}">${btns}</div>`;
}

function headerHtml(c, current) {
  const ch = c.chrome;
  const links = [['projects', 'projects'], ['services', 'services'], ['about', 'about']];
  const nav = links.map(([k, key]) => `<a class="nav-link" href="${attr(link(c, key))}"${k === current ? ' aria-current="page"' : ''}>${esc(ch.nav[k])}</a>`).join('\n      ');
  return `<div class="site-header" data-site-header>
  <header class="header">
    <a class="logo" href="${attr(link(c, 'home'))}" aria-label="${attr(ch.logoLabel)}">RAFT</a>
    <nav class="nav-main" aria-label="${attr(ch.navLabel)}">
      ${nav}
    </nav>
    <div class="header__end"><a class="nav-link nav-cta" href="${attr(link(c, 'contact'))}">${esc(ch.nav.contact)}</a>
${switchHtml(c)}</div>
    <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="mobile-nav" aria-label="${attr(ch.openMenu)}" data-menu-toggle><span class="menu-icon" aria-hidden="true"><i></i><i></i></span></button>
  </header>
  <nav class="nav-mobile" id="mobile-nav" aria-label="${attr(ch.mobileNavLabel)}" hidden>
    ${nav}
    <a class="nav-link" href="${attr(link(c, 'contact'))}">${esc(ch.nav.contact)}</a>
    ${switchHtml(c)}
  </nav>
</div>`;
}

function footerHtml(c, privacyPath) {
  const ch = c.chrome;
  return `<footer class="work-footer work-footer--bar" data-bg="#111210" data-fg="#f4f3ed">
  <div class="work-footer__bar">
    <a class="logo" href="#top" aria-label="${attr(ch.footerLogoLabel)}">RAFT</a>
    <span>${esc(ch.copyright)}</span>
    <span>${esc(ch.location)}</span>
    <a class="action" href="${attr(privacyPath)}">${esc(ch.privacy)}</a>
    <a class="action" href="#top">${esc(ch.backToTop)} <span class="icon icon--arrow" aria-hidden="true"></span></a>
  </div>
</footer>`;
}

function headCommon(c, o) {
  const { facts, reg } = c;
  const alts = facts.languages.map((l) => `  <link rel="alternate" hreflang="${attr(l.hreflang)}" href="${attr(url(c, o.pathOf(l)))}">`).join('\n');
  const xdef = facts.languages.find((l) => l.code === facts.defaultLang);
  const css = ['/css/tokens.css', '/css/components.css', '/css/home.css', '/css/projects.css', '/css/studio.css?v=9', '/css/offerings.css?v=3', '/css/about.css']
    .concat(reg.extraCss || [], ['/css/jcta.css', '/css/global.css?v=12', '/css/tnav.css']);
  const fonts = (reg.fontLinks || []).map((h) => `  <link rel="stylesheet" href="${attr(h)}">`).join('\n');
  const self = url(c, o.path);
  const share = attr(c.site + (o.share || '/images/social.jpg'));
  const shareMeta = (name, value) => (o.share ? `\n  <meta property="og:image:${name}" content="${attr(value)}">` : '');
  const ld = o.jsonld.map((j) => `  <script type="application/ld+json">\n${JSON.stringify(j, null, 2)}\n</script>`).join('\n');
  return `<!doctype html>
<html lang="${attr(reg.htmlLang)}">
<head>
  <!-- Google tag (gtag.js) -->
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-RW873N0SWM"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());

    gtag('config', 'G-RW873N0SWM');
  </script>
  <script src="https://analytics.ahrefs.com/analytics.js" data-key="JP3/LvYmI24t5w4Tro8ARQ" async></script>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(o.title)}</title>
  <meta name="description" content="${attr(o.description)}">
  <link rel="canonical" href="${attr(self)}">
${alts}
  <link rel="alternate" hreflang="x-default" href="${attr(url(c, o.pathOf(xdef)))}">
  <meta property="og:site_name" content="Raft Design">
  <meta property="og:title" content="${attr(o.ogTitle)}">
  <meta property="og:description" content="${attr(o.description)}">
  <meta property="og:image" content="${share}">${shareMeta('width', '1200')}${shareMeta('height', '627')}${shareMeta('alt', o.ogTitle)}
  <meta property="og:type" content="website">
  <meta property="og:locale" content="${attr(reg.ogLocale)}">
  <meta property="og:url" content="${attr(self)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${attr(o.ogTitle)}">
  <meta name="twitter:description" content="${attr(o.description)}">
  <meta name="twitter:image" content="${share}">
${ld}
  <link rel="icon" type="image/svg+xml" href="/images/favicon.svg">
  <link rel="apple-touch-icon" href="/images/apple-touch-icon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${fonts ? fonts + '\n' : ''}  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&display=swap">
${css.map((h) => `  <link rel="stylesheet" href="${attr(h)}">`).join('\n')}
</head>`;
}

function breadcrumb(c, name, p) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: c.L.meta.breadcrumbHome, item: url(c, link(c, 'home')) },
      { '@type': 'ListItem', position: 2, name, item: url(c, p) },
    ],
  };
}

// ------------------------------------------------------------------ the page


function sectionHead(n, title) {
  return `<div class="gl-head"><p class="of-label"><span aria-hidden="true">${String(n).padStart(2, '0')} /</span></p><h2 class="of-h2-sm gl-h2">${esc(title)}</h2></div>`;
}

function formHtml(c) {
  const F = c.L.form, f = c.facts, ja = !!F.furigana;
  const reply = F.replyOptions;
  const defReply = reply[c.code] ? c.code : 'en';
  const chips = (name, map, type) => Object.keys(map).map((k) => `<label class="jchip"><input type="${type}" name="${name}" value="${attr(map[k])}"><span>${esc(map[k])}</span></label>`).join('');
  const replyChips = Object.keys(reply).map((k) => `<label class="jchip"><input type="radio" name="reply_language" value="${attr(reply[k])}"${k === defReply ? ' checked' : ''} required><span>${esc(reply[k])}</span></label>`).join('');
  const req = '<b aria-hidden="true"> *</b>';
  const nameRow = ja
    ? `<div class="jform__row">
            <div class="jf"><label for="gf-name">${esc(F.name)}${req}</label><input id="gf-name" name="name" type="text" autocomplete="name" required maxlength="200"></div>
            <div class="jf"><label for="gf-kana">${esc(F.furigana)}${req}</label><input id="gf-kana" name="furigana" type="text" autocomplete="off" lang="ja" required maxlength="200"></div>
          </div>`
    : `<div class="jf"><label for="gf-name">${esc(F.name)}${req}</label><input id="gf-name" name="name" type="text" autocomplete="name" required maxlength="200"></div>`;
  return `<form class="jform" action="${attr(f.contact.formAction)}" method="POST" aria-label="${attr(F.aria)}" novalidate data-gform data-msg-topics="${attr(F.topicsInvalid)}" data-msg-sending="${attr(F.sending)}">
          ${nameRow}
          <div class="jform__row">
            <div class="jf"><label for="gf-co">${esc(F.company)}${req}</label><input id="gf-co" name="company" type="text" autocomplete="organization" required maxlength="200"></div>
            <div class="jf"><label for="gf-role">${esc(F.role)}</label><input id="gf-role" name="role" type="text" autocomplete="organization-title" maxlength="200"></div>
          </div>
          <div class="jform__row">
            <div class="jf"><label for="gf-mail">${esc(F.email)}${req}</label><input id="gf-mail" name="email" type="email" autocomplete="email" required maxlength="200"></div>
            <div class="jf"><label for="gf-site">${esc(F.website)}${req}</label><input id="gf-site" name="website" type="text" inputmode="url" autocomplete="url" required maxlength="300"></div>
          </div>
          <fieldset class="jfs"><legend>${esc(F.regionsLegend)}</legend><div class="jchips">${chips('regions', F.regions, 'checkbox')}</div>
            <div class="jf jf--other"><label for="gf-other">${esc(F.marketOther)}</label><input id="gf-other" name="market_other" type="text" maxlength="200"></div></fieldset>
          <fieldset class="jfs" data-gtopics><legend>${esc(F.topicsLegend)}${req}</legend><div class="jchips">${chips('topics', F.topics, 'checkbox')}</div></fieldset>
          <div class="jf"><label for="gf-msg">${esc(F.message)}</label><textarea id="gf-msg" name="message" rows="4" maxlength="10000" aria-describedby="gf-msg-h"></textarea><p class="jf__hint" id="gf-msg-h">${esc(F.messageHint)}</p></div>
          <fieldset class="jfs"><legend>${esc(F.replyLegend)}${req}</legend><div class="jchips">${replyChips}</div></fieldset>
          <label class="jconsent"><input type="checkbox" name="consent" value="agreed" required><span>${esc(F.consentBefore)}<a href="${attr(c.reg.privacyPath)}" target="_blank" rel="noopener">${esc(F.consentLink)}</a>${esc(F.consentAfter)}${req}</span></label>
          <input type="hidden" name="_language" value="${attr(c.code)}">
          <input type="hidden" name="_subject" value="${attr(F.subject)}">
          <input type="hidden" name="source" value="${attr(c.reg.path)}">
          <input type="hidden" name="form" value="global-brand-launch">
          <div class="ct-honey" aria-hidden="true"><label for="gf-honey">${esc(F.honeypot)}</label><input id="gf-honey" name="_gotcha" tabindex="-1" autocomplete="off"></div>
          <p class="jform__err" role="alert" hidden data-gerr>${esc(F.errorBefore)}<a href="mailto:${attr(f.contact.email)}">${esc(f.contact.email)}</a>${esc(F.errorAfter)}</p>
          <p class="jf__hint jform__req"><b aria-hidden="true">*</b> ${esc(F.required)}</p>
          <button class="action jform__submit" type="submit" data-gsubmit><span data-glabel>${esc(F.submit)}</span> <span class="icon icon--arrow" aria-hidden="true"></span></button>
        </form>`;
}

function statValue(f, key) {
  if (key === 'pagespeed') return `${f.numbers.pagespeedMobile} / ${f.numbers.pagespeedDesktop}`;
  return String(f.numbers[key]);
}

function renderGlobal(c) {
  const { facts: f, L, reg } = c;
  const e = esc, a = attr;
  const pageUrl = url(c, reg.path);
  const tridentHref = f.links.trident[c.code] || f.links.trident[c.navLang];
  const legalonHref = f.links.legalon[c.code] || f.links.legalon[c.navLang];

  const hero = `  <section class="st-hero gl-hero" id="hero" data-bg="#fcefec" data-fg="#171916">
    <div class="header-spacer" aria-hidden="true"></div>
    <div class="st-hero__grid gl-hero__grid">
      <div>
        <h1><span class="gl-tag">${e(L.hero.tag)}</span> <span class="gl-hero__title">${e(L.hero.h1)}</span></h1>
        <p class="st-hero__lead gl-hero__lead">${e(L.hero.lead)}</p>
      </div>
    </div>
  </section>

  <section class="st-photo gl-photo" data-nav-blend data-bg="#fcefec" data-fg="#171916">
    <div class="st-slides gl-fade" role="group" aria-label="${a(L.hero.imageGroup)}" data-gl-fade data-interval="${f.hero.intervalMs}">
${f.hero.images.map((im, i) => `      <img${i === 0 ? ' class="is-active" fetchpriority="high"' : ' loading="lazy"'} src="${a(im.src)}" alt="${a(L.hero.images[i].alt)}" width="${im.width}" height="${im.height}" style="object-position:${a(im.position)}">`).join('\n')}
    </div>
    <button class="gl-fade__btn" type="button" data-gl-pause aria-label="${a(L.hero.pause)}" data-label-pause="${a(L.hero.pause)}" data-label-play="${a(L.hero.play)}">
      <svg class="gl-fade__ico gl-fade__ico--pause" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="currentColor" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>
      <svg class="gl-fade__ico gl-fade__ico--play" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg>
    </button>
  </section>`;

  const anchors = `  <nav class="tnav" aria-labelledby="tnav-t" data-tnav><div class="tnav__in"><p class="tnav__t" id="tnav-t">${e(L.anchors.title)}</p><ol>${Object.keys(L.anchors.items).map((id, i) => `<li><a href="#${id}"><span class="n">${String(i + 1).padStart(2, '0')}</span>${e(L.anchors.items[id])}</a></li>`).join('')}</ol><span class="tnav__bar" aria-hidden="true"></span></div></nav>`;

  const problem = `  <section class="of-section gl-sec" id="problem" data-bg="#fcefec" data-fg="#171916">
    <div class="of-split gl-split">
      ${sectionHead(1, L.problem.title)}
      <div class="gl-body">
        <p class="gl-lead">${e(L.problem.intro)}</p>
        <ul class="gl-list">
${L.problem.bullets.map((b) => `          <li>${e(b)}</li>`).join('\n')}
        </ul>
      </div>
    </div>
  </section>`;

  const ai = `  <section class="of-section gl-sec" id="ai" data-bg="#fcefec" data-fg="#171916">
    <div class="of-split gl-split">
      ${sectionHead(2, L.ai.title)}
      <div class="gl-body">
${L.ai.paragraphs.map((p) => `        <p class="gl-p">${e(p)}</p>`).join('\n')}
        <p class="gl-statement">${e(L.ai.closing)}</p>
      </div>
    </div>
  </section>`;

  const how = `  <section class="of-section gl-sec" id="how" data-bg="#fcefec" data-fg="#171916">
    <div class="of-split gl-split gl-split--head">
      ${sectionHead(3, L.how.title)}
    </div>
    <div class="gl-diagram">
      <ol class="gl-stages" aria-label="${a(L.how.stagesLabel)}">
${L.how.stages.map((s, i) => `        <li class="gl-stage"><div class="gl-stage__top"><span class="gl-stage__n" aria-hidden="true">${i + 1}</span><img class="gl-icon" src="${a(f.diagramIcons.stages[i])}" alt="" width="32" height="32" loading="lazy"></div><h3 class="gl-stage__t">${e(s.title)}</h3><p class="gl-stage__p">${e(s.text)}</p></li>`).join('\n')}
      </ol>
      <span class="gl-trunk" aria-hidden="true"></span>
      <ul class="gl-channels" aria-label="${a(L.how.channelsLabel)}">
${L.how.channels.map((ch, i) => `        <li class="gl-channel"><img class="gl-icon" src="${a(f.diagramIcons.channels[i])}" alt="" width="32" height="32" loading="lazy"><span>${e(ch)}</span></li>`).join('\n')}
      </ul>
    </div>
    <p class="gl-caption">${e(L.how.caption)}</p>
  </section>`;

  const get = `  <section class="of-section gl-sec" id="get" data-bg="#fcefec" data-fg="#171916">
    <div class="of-split gl-split">
      ${sectionHead(4, L.get.title)}
      <div class="gl-body">
        <ul class="gl-caps">
${L.get.items.map((it, i) => `          <li><span class="gl-caps__n" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><span>${e(it)}</span></li>`).join('\n')}
        </ul>
      </div>
    </div>
  </section>`;

  const about = `  <section class="of-section gl-sec" id="about" data-bg="#fcefec" data-fg="#171916">
    <div class="of-split gl-split">
      ${sectionHead(5, L.about.title)}
      <div class="gl-body"><p class="gl-statement">${e(L.about.text)}</p></div>
    </div>
  </section>`;

  const T = L.trident;
  const slides = f.trident.slides[c.code] || f.trident.slides[f.defaultLang];
  const proof = `  <section class="of-section gl-sec" id="proof" data-bg="#fcefec" data-fg="#171916">
    <div class="of-split gl-split">
      ${sectionHead(6, L.proof.title)}
      <div class="gl-body">
        <p class="gl-p"><strong>${e(L.proof.legalonName)}</strong> ${e(L.proof.legalonText)}</p>
        <a class="action gl-link" href="${a(legalonHref)}">${e(L.proof.legalonLink)} <span class="icon icon--arrow" aria-hidden="true"></span></a>
      </div>
    </div>
    <article class="gl-case" id="trident" aria-labelledby="trident-h">
      <h3 class="gl-case__label" id="trident-h">${e(T.title)}</h3>
      <p class="gl-case__headline">${e(T.headline)}</p>
      <dl class="detail-stats gl-stats" aria-label="${a(T.statsLabel)}">
${T.stats.map((s) => `        <div><dt class="label">${e(s.label)}</dt><dd class="num">${e(statValue(f, s.fact))}</dd></div>`).join('\n')}
      </dl>
      <div class="of-service gl-case__grid">
        <div class="gl-case__text">
          <p class="gl-p">${e(T.intro)}</p>
          <p class="gl-p"><strong>${e(T.challengeLabel)}</strong> ${e(T.challenge)}</p>
          <p class="gl-p"><strong>${e(T.didLabel)}</strong></p>
          <ul class="gl-bullets">
${T.did.map((d) => `            <li>${e(d)}</li>`).join('\n')}
          </ul>
          <p class="gl-p"><strong>${e(T.resultLabel)}</strong> ${e(T.result)}</p>
          <a class="action gl-link" href="${a(tridentHref)}">${e(T.link)} <span class="icon icon--arrow" aria-hidden="true"></span></a>
        </div>
        <div class="of-service__slides gl-case__slides" data-slides role="group" aria-label="${a(T.slidesLabel)}">
${slides.map((s, i) => `          <img src="${a(s.src)}" alt="${a(T.slides[i].alt)}" width="${s.width}" height="${s.height}"${i ? ' loading="lazy"' : ''}>`).join('\n')}
        </div>
      </div>
    </article>
  </section>`;

  const team = `  <section class="of-section gl-sec" id="team" data-bg="#fcefec" data-fg="#171916">
    <div class="of-split gl-split">
      ${sectionHead(7, L.team.title)}
      <div class="gl-body">
        <div class="gl-people">
${f.team.map((p, i) => `          <figure class="gl-person">
            <div class="gl-person__img"><img src="${a(p.image)}" alt="${a(L.team.cards[i].alt)}" width="${p.width}" height="${p.height}" loading="lazy"></div>
            <figcaption><h3 class="ab-lead__name"><span>${e(p.name)}</span><span class="ab-lead__role">${e(L.team.cards[i].role)}</span></h3>
              <p class="gl-person__bio">${e(L.team.cards[i].bio)}</p>
              <a class="ab-lead__li" href="${a(p.linkedin)}" target="_blank" rel="noopener" aria-label="${a(L.team.cards[i].linkedin)}"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"/></svg></a>
            </figcaption>
          </figure>`).join('\n')}
        </div>
      </div>
    </div>
  </section>`;

  const ways = `  <section class="of-section gl-sec" id="ways" data-bg="#fcefec" data-fg="#171916">
    <div class="of-split gl-split">
      ${sectionHead(8, L.ways.title)}
      <div class="gl-body">
        <p class="gl-lead">${e(L.ways.intro)}</p>
        <ol class="gl-ways">
${L.ways.items.map((w, i) => `          <li class="gl-way"><span class="gl-way__n" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><div><h3 class="gl-way__t">${e(w.title)}</h3><p class="gl-way__p">${e(w.text)}</p></div></li>`).join('\n')}
        </ol>
      </div>
    </div>
  </section>`;

  const teardown = `  <section class="work-footer jcta gl-form" id="goglobal" aria-labelledby="goglobal-h" data-bg="#111210" data-fg="#f4f3ed">
    <div class="jcta__grid">
      <div class="jcta__intro">
        <p class="of-label"><span aria-hidden="true">09 /</span></p>
        <h2 id="goglobal-h">${e(L.teardown.title)}</h2>
        <p class="jcta__sub">${e(L.teardown.text)}</p>
        <a class="action gl-book" href="${a(f.contact.calendly)}" target="_blank" rel="noopener">${e(L.teardown.bookCall)} <span class="icon icon--arrow" aria-hidden="true"></span></a>
      </div>
      <div class="jcta__body">
        <div class="jcta__ok" role="status" tabindex="-1" hidden data-gok><p>${e(L.form.success)}</p></div>
        ${formHtml(c)}
      </div>
    </div>
  </section>`;

  const faq = `  <section class="of-section of-collab of-faq gl-faq" id="faq" data-bg="#111210" data-fg="#f4f3ed">
    <div class="of-split of-split--collab">
      <div>
        <p class="of-label"><span aria-hidden="true">10 /</span></p>
        <h2 class="of-h2-sm gl-h2">${e(L.faq.title)}</h2>
      </div>
      <div>
        <div class="accordion of-accordion" data-accordion>
${L.faq.items.map((it, i) => `          <div class="accordion__item">
            <h3 class="gl-faq__h"><button class="accordion__button" type="button" aria-expanded="${i === 0}" aria-controls="faq-${i + 1}"><span class="accordion__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><span class="accordion__title">${e(it.q)}</span><span class="icon icon--plus" aria-hidden="true"></span></button></h3>
            <div class="accordion__panel of-panel" id="faq-${i + 1}"${i === 0 ? '' : ' hidden'}>
              <p>${e(it.a)}</p>
            </div>
          </div>`).join('\n')}
        </div>
      </div>
    </div>
  </section>`;

  const org = { '@id': f.organizationId };
  const people = f.team.map((p, i) => ({
    '@context': 'https://schema.org', '@type': 'Person', '@id': p.personId, name: p.name,
    jobTitle: L.team.cards[i].role, image: c.site + p.image, sameAs: [p.linkedin], worksFor: org,
  }));
  const jsonld = [
    {
      '@context': 'https://schema.org', '@type': 'WebPage', '@id': pageUrl + '#webpage', url: pageUrl,
      name: L.meta.pageName, description: L.meta.description, inLanguage: reg.htmlLang,
      isPartOf: { '@type': 'WebSite', name: 'Raft Design', url: c.site + '/' },
      about: org, publisher: org, author: org,
      datePublished: f.dates.published, dateModified: f.dates.modified,
      breadcrumb: { '@id': pageUrl + '#breadcrumb' },
    },
    Object.assign({ '@id': pageUrl + '#breadcrumb' }, breadcrumb(c, L.meta.pageName, reg.path)),
    ...people,
    {
      '@context': 'https://schema.org', '@type': 'FAQPage', '@id': pageUrl + '#faq', inLanguage: reg.htmlLang,
      mainEntity: L.faq.items.map((it) => ({ '@type': 'Question', name: it.q, acceptedAnswer: { '@type': 'Answer', text: it.a } })),
    },
  ];

  const head = headCommon(c, {
    pathOf: (l) => l.path, path: reg.path, title: L.meta.title, description: L.meta.description, ogTitle: L.meta.ogTitle, jsonld,
    // The share image has English text on it, so other languages keep the default.
    share: c.code === 'en' ? '/images/share/globalization.jpg' : c.code === 'ja' ? '/images/share/ja/globalization.jpg' : undefined,
  });

  return `${head}
<body class="page-work page-offerings page-global" id="top">
${headerHtml(c, 'services')}
<main>
${[hero, anchors, problem, ai, how, get, about, proof, team, ways, teardown, faq].join('\n\n')}
</main>
${footerHtml(c, reg.privacyPath)}
<script src="/js/home.js" defer></script>
<script src="/js/tnav.js" defer></script>
<script src="/js/service-slides.js" defer></script>
<script src="/js/global-hero.js" defer></script>
<script src="/js/global-form.js" defer></script>
</body>
</html>
`;
}

function renderPrivacy(c) {
  const { facts: f, L, reg } = c;
  const P = L.privacy;
  const pageUrl = url(c, reg.privacyPath);
  const mail = `<a href="mailto:${attr(f.contact.email)}">${esc(f.contact.email)}</a>`;
  const para = (t) => esc(t).split('{email}').join(mail);
  const sections = P.sections.map((s) => `    <section class="gl-pv__sec">${s.h ? `<h2 class="gl-pv__h">${esc(s.h)}</h2>` : ''}
${s.p.map((p) => `      <p>${para(p)}</p>`).join('\n')}
    </section>`).join('\n');
  const jsonld = [
    {
      '@context': 'https://schema.org', '@type': 'WebPage', '@id': pageUrl + '#webpage', url: pageUrl,
      name: P.title, description: P.metaDescription, inLanguage: reg.htmlLang,
      isPartOf: { '@type': 'WebSite', name: 'Raft Design', url: c.site + '/' }, publisher: { '@id': f.organizationId },
      dateModified: f.dates.modified,
    },
    breadcrumb(c, P.title, reg.privacyPath),
  ];
  const head = headCommon(c, { pathOf: (l) => l.privacyPath, path: reg.privacyPath, title: P.metaTitle, description: P.metaDescription, ogTitle: P.metaTitle, jsonld });
  return `${head}
<body class="page-work page-offerings page-global" id="top">
${headerHtml(c)}
<main>
  <section class="st-hero gl-pv" data-bg="#ffffff" data-fg="#171916">
    <div class="header-spacer" aria-hidden="true"></div>
    <div class="st-hero__grid gl-hero__grid">
      <div>
        <h1>${esc(P.title)}</h1>
        <p class="gl-pv__date">${esc(P.updated)}</p>
      </div>
    </div>
    <div class="gl-pv__body">
${sections}
    </div>
  </section>
</main>
${footerHtml(c, reg.privacyPath)}
<script src="/js/home.js" defer></script>
</body>
</html>
`;
}

function build(opts) {
  const { facts, langs } = load(opts.ROOT);
  validate(facts, langs, !!opts.release);
  const out = [];
  for (const reg of facts.languages) {
    const c = ctx(facts, langs, reg.code);
    out.push([path.posix.join(reg.path.replace(/^\//, ''), 'index.html'), renderGlobal(c)]);
    out.push([path.posix.join(reg.privacyPath.replace(/^\//, ''), 'index.html'), renderPrivacy(c)]);
  }
  return out;
}

module.exports = { build };
