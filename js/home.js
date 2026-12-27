(() => {
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const sections = [...document.querySelectorAll('[data-bg]')];
  let frame = 0;
  let current = null;

  // Scroll-driven page color: the last section whose top has passed 52% of the viewport.
  function update() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      let active = sections[0];
      sections.forEach(s => { if (s.getBoundingClientRect().top <= innerHeight * 0.52) active = s; });
      if (active !== current) {
        current = active;
        const bg = active.dataset.bg, fg = active.dataset.fg || '#171916';
        document.body.style.setProperty('--bg', bg);
        document.body.style.setProperty('--fg', fg);
      }
    });
  }
  // Header color, one rule for every page: look at what is under the bar and pick how to read against it.
  //   [data-nav-blend] image/artwork -> white text with mix-blend-mode: difference, so it inverts per pixel
  //   [data-nav-fg]                  -> that flat color (dark video, etc.)
  //   [data-bg]                      -> the section's own ink
  const header = document.querySelector('[data-site-header]');
  function updateNav() {
    if (!header) return;
    // Solid bar: sample the middle of the 70px bar so the color flips the moment a section boundary crosses it.
    const stack = document.elementsFromPoint(innerWidth / 2, header.classList.contains('is-solid') ? 35 : 55).filter(el => !header.contains(el));
    let hit = null;
    for (const el of stack) { hit = el.closest('[data-nav-blend],[data-nav-fg],[data-bg]'); if (hit) break; }
    if (!hit) hit = sections[0];
    // Once the bar has slid back in (scrolling up) it is a solid bar in the section's own colors, no blending.
    const solid = header.classList.contains('is-solid');
    const blend = hit.hasAttribute('data-nav-blend') && !solid;
    header.classList.toggle('is-blend', blend);
    // Sections with no paint of their own sit on the scroll-driven page color (body --bg, which flips at 52% of the viewport), so the solid bar must follow that, not the section edge.
    const painted = !/^rgba?\(.*?,\s*0\)$|^transparent$/.test(getComputedStyle(hit).backgroundColor);
    const themed = solid && !painted && !hit.dataset.navFg;
    header.classList.toggle('is-themed', themed);
    let themeAct = sections[0];
    if (themed) sections.forEach(x => { if (x.getBoundingClientRect().top <= innerHeight * 0.52) themeAct = x; });
    const flat = themed ? (themeAct.dataset.fg || '#171916') : (hit.dataset.navFg || hit.dataset.fg || '#171916');
    const fg = blend ? '#ffffff' : flat;
    header.style.setProperty('--nav-fg', fg);
    // Non-current links are #888888 on plain sections; over photos, video or blended artwork a fixed gray can vanish, so fade the ink instead.
    header.style.setProperty('--nav-sub', (blend || (hit.dataset.navFg && !solid)) ? 'color-mix(in srgb, ' + fg + ' 55%, transparent)' : '#888888');
    // Active language glyph: the opposite of the circle. Over blended artwork the circle is white and inverts, so the glyph is black (difference with black shows the page through it).
    const lum = c => { const m = /^#?([0-9a-f]{6})$/i.exec((c || '').trim()); return m ? (parseInt(m[1].slice(0, 2), 16) * .299 + parseInt(m[1].slice(2, 4), 16) * .587 + parseInt(m[1].slice(4), 16) * .114) : 0; };
    header.style.setProperty('--nav-glyph', blend ? '#000000' : (lum(fg) > 140 ? '#111210' : '#ffffff'));
    if (themed) header.style.setProperty('--nav-bg', 'var(--bg)');
    else if (solid) header.style.setProperty('--nav-bg', hit.dataset.navFg ? (lum(flat) > 140 ? '#111210' : '#ffffff') : (hit.dataset.bg || '#ffffff'));
  }

  // Hide on scroll down, slide back in on scroll up with a solid background that follows the section underneath.
  let lastY = Math.max(0, scrollY);
  // Pages with in-page links (css/tnav.css): while that bar is at the top of the window, the header stays out of its way.
  const pageNav = document.querySelector('[data-tnav]');
  const pageNavOnTop = () => { if (!pageNav) return false; const r = pageNav.getBoundingClientRect(); return r.top < 70 && r.bottom > 0; };
  function navScroll() {
    if (!header) return;
    const y = Math.max(0, scrollY), dy = y - lastY;
    if (Math.abs(dy) < 4 && y > 8) return;      // ignore jitter
    lastY = y;
    const menuOpen = header.classList.contains('is-menu-open');
    let hidden = header.classList.contains('is-hidden'), solid = header.classList.contains('is-solid');
    if (y <= 8) { hidden = false; solid = false; }
    else if (pageNavOnTop() && !menuOpen) { hidden = true; solid = true; }
    else if (dy > 0 && y > 80 && !menuOpen) { hidden = true; solid = true; }
    else if (dy < 0) { hidden = false; solid = true; }
    header.classList.toggle('is-hidden', hidden);
    header.classList.toggle('is-solid', solid);
  }
  function onNavScroll() { navScroll(); updateNav(); }
  if (header) header.addEventListener('focusin', () => { if (header.classList.contains('is-hidden')) { header.classList.remove('is-hidden'); header.classList.add('is-solid'); updateNav(); } });
  addEventListener('scroll', onNavScroll, { passive: true });
  addEventListener('resize', updateNav);
  updateNav();

  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();

  // Expose where the "Projects" nav link starts so page headlines can line up with it.
  const mainNav = document.querySelector('.nav-main');
  if (mainNav) {
    const align = () => {
      if (!mainNav.getBoundingClientRect().width) return;
      // Page headlines align to where the first nav links used to sit (centred at 58% of the width, three links, wide gaps). Keep those anchors even though the links now sit on the right.
      const W = innerWidth, kids = [...mainNav.children].slice(0, 3);
      if (kids.length < 3) return;
      const gap = Math.min(160, Math.max(24, W * .125 - 80)) + Math.max(0, W * .15517241 - 297.93);
      const w = kids.reduce((n, k) => n + k.getBoundingClientRect().width, 0) + 2 * gap;
      const left = W * .58 - w / 2;
      root.style.setProperty('--projects-left', left + 'px');
      root.style.setProperty('--offerings-left', (left + kids[0].getBoundingClientRect().width + gap) + 'px');
    };
    if (window.ResizeObserver) new ResizeObserver(align).observe(mainNav);
    addEventListener('resize', align);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(align);
    align();
  }

  // Reel grows from the page margins to full bleed (square corners) as it scrolls up the screen
  const reelEl = document.querySelector('[data-reel]');
  if (reelEl && !reduced.matches) {
    let rf = 0;
    const grow = () => {
      cancelAnimationFrame(rf);
      rf = requestAnimationFrame(() => {
        const top = reelEl.getBoundingClientRect().top;
        const p = Math.min(1, Math.max(0, (innerHeight * 0.5 - top) / (innerHeight * 0.4)));
        reelEl.style.setProperty('--reel-p', p.toFixed(3));
      });
    };
    addEventListener('scroll', grow, { passive: true });
    addEventListener('resize', grow);
    grow();
  }

  // Pause / play the looping reel video
  const video = document.querySelector('[data-reel-video]');
  const pause = document.querySelector('[data-pause]');
  if (video && reduced.matches) video.pause();
  const syncPause = () => {
    const paused = video.paused;
    pause.setAttribute('aria-pressed', String(paused));
    pause.setAttribute('aria-label', paused ? 'Play video' : 'Pause video');
    pause.querySelector('[data-pause-label]').textContent = paused ? 'Play' : 'Pause';
  };
  if (pause && video) {
    pause.addEventListener('click', () => { video.paused ? video.play() : video.pause(); });
    video.addEventListener('play', syncPause);
    video.addEventListener('pause', syncPause);
    syncPause();
  }

  // Audio toggle: the video always starts muted; the visitor opts in.
  const audio = document.querySelector('[data-audio]');
  if (audio && video) {
    const syncAudio = () => {
      const on = !video.muted;
      audio.setAttribute('aria-pressed', String(on));
      audio.setAttribute('aria-label', on ? 'Turn audio off' : 'Turn audio on');
    };
    video.muted = true;
    audio.addEventListener('click', () => { video.muted = !video.muted; if (!video.muted && video.paused && !reduced.matches) video.play(); syncAudio(); });
    video.addEventListener('volumechange', syncAudio);
    syncAudio();
  }

  // Showreel: the reel morphs into a fullscreen Vimeo player (ported from the current site)
  const VIDEO_URL = 'https://player.vimeo.com/video/1228470639?h=9fcbf52f7b&badge=0&autopause=0&player_id=showreel&app_id=58479&muted=0&autoplay=1&loop=0&title=0&byline=0&portrait=0&controls=0';
  const PLAY = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4 2.5L13.5 8L4 13.5V2.5Z" fill="currentColor"/></svg>';
  const PAUSE = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="3" y="2" width="4" height="12" rx="1" fill="currentColor"/><rect x="9" y="2" width="4" height="12" rx="1" fill="currentColor"/></svg>';
  const SOUND = '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7.5H6L10 4V16L6 12.5H3V7.5Z"/><path d="M13 6.5C14 7.5 14.5 8.7 14.5 10C14.5 11.3 14 12.5 13 13.5"/><path d="M15.3 4.2C17 5.8 18 7.8 18 10C18 12.2 17 14.2 15.3 15.8"/></svg>';
  const MUTE = '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7.5H6L10 4V16L6 12.5H3V7.5Z"/><path d="M14 7.5L18 13.5"/><path d="M18 7.5L14 13.5"/></svg>';

  const launch = document.querySelector('[data-showreel-open]');
  const overlay = document.getElementById('showreel-overlay');
  if (launch && overlay) {
    const morph = document.getElementById('showreel-morph');
    const iframe = document.getElementById('showreel-iframe');
    const playBtn = document.getElementById('showreel-playpause');
    const muteBtn = document.getElementById('showreel-mute');
    const progress = document.getElementById('showreel-progress');
    const bar = document.getElementById('showreel-progress-bar');
    const frameEl = launch.parentElement; // the reel frame
    let player = null, isOpen = false, closeTimer = null, wasPlaying = false;
    const setPlay = playing => { playBtn.innerHTML = playing ? PAUSE : PLAY; playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play'); };
    const setMute = muted => { muteBtn.innerHTML = muted ? MUTE : SOUND; muteBtn.setAttribute('aria-label', muted ? 'Unmute' : 'Mute'); };
    setPlay(true); setMute(false);
    const onKey = e => { if (e.key === 'Escape') close(); };
    const boxFrom = r => { morph.style.top = r.top + 'px'; morph.style.left = r.left + 'px'; morph.style.width = r.width + 'px'; morph.style.height = r.height + 'px'; };

    function open() {
      if (isOpen) return;
      isOpen = true;
      clearTimeout(closeTimer);
      wasPlaying = video && !video.paused;
      if (video) { video.pause(); video.muted = true; }
      morph.style.transition = 'none';
      boxFrom(frameEl.getBoundingClientRect());
      overlay.classList.add('active');
      overlay.setAttribute('aria-hidden', 'false');
      iframe.src = VIDEO_URL;
      void morph.offsetHeight;
      requestAnimationFrame(() => {
        morph.style.transition = 'top .6s var(--showreel-ease), left .6s var(--showreel-ease), width .6s var(--showreel-ease), height .6s var(--showreel-ease)';
        morph.style.top = '0px'; morph.style.left = '0px'; morph.style.width = '100vw'; morph.style.height = '100vh';
      });
      document.body.style.overflow = 'hidden';
      document.addEventListener('keydown', onKey);
      if (window.Vimeo) {
        player = new Vimeo.Player(iframe);
        player.on('timeupdate', d => { bar.style.width = (d.percent * 100) + '%'; });
        player.on('play', () => setPlay(true));
        player.on('pause', () => setPlay(false));
        player.on('ended', () => { player.getDuration().then(d => player.setCurrentTime(Math.max(0, d - 0.05))); setPlay(false); });
      }
      playBtn.focus({ preventScroll: true });
    }

    function close() {
      if (!isOpen) return;
      isOpen = false;
      morph.style.transition = 'top .5s var(--showreel-ease), left .5s var(--showreel-ease), width .5s var(--showreel-ease), height .5s var(--showreel-ease)';
      boxFrom(frameEl.getBoundingClientRect());
      overlay.classList.remove('active');
      overlay.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
      launch.focus({ preventScroll: true });
      closeTimer = setTimeout(() => {
        if (isOpen) return;
        iframe.src = ''; player = null; bar.style.width = '0%'; setPlay(true); setMute(false);
        if (video && wasPlaying && !reduced.matches) video.play();
      }, 500);
    }

    launch.addEventListener('click', open);
    document.getElementById('showreel-close').addEventListener('click', close);
    playBtn.addEventListener('click', () => { if (player) player.getPaused().then(p => p ? player.play() : player.pause()); });
    muteBtn.addEventListener('click', () => { if (player) player.getVolume().then(v => { player.setVolume(v > 0 ? 0 : 1); setMute(v > 0); }); });
    progress.addEventListener('click', e => {
      if (!player) return;
      const r = progress.getBoundingClientRect();
      player.getDuration().then(d => player.setCurrentTime(((e.clientX - r.left) / r.width) * d));
    });
  }

  // Latest articles carousel
  const track = document.querySelector('[data-press-track]');
  if (track) {
    const prev = document.querySelector('[data-press-prev]'), next = document.querySelector('[data-press-next]');
    const step = () => { const s = track.firstElementChild; return s ? s.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0) : track.clientWidth; };
    const sync = () => { prev.disabled = track.scrollLeft < 4; next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4; };
    prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: reduced.matches ? 'auto' : 'smooth' }));
    next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: reduced.matches ? 'auto' : 'smooth' }));
    track.addEventListener('scroll', sync, { passive: true });
    addEventListener('resize', sync);
    sync();
  }

  // Mobile menu
  const toggle = document.querySelector('[data-menu-toggle]');
  const menu = document.getElementById('mobile-nav');
  if (toggle && menu) {
    const set = open => {
      menu.hidden = !open; toggle.setAttribute('aria-expanded', String(open)); toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      if (header) header.classList.toggle('is-menu-open', open);
      document.documentElement.style.overflow = open ? 'hidden' : '';
    };
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) set(false); });
    addEventListener('resize', () => { if (innerWidth >= 800 && !menu.hidden) set(false); });
    toggle.addEventListener('click', () => set(menu.hidden));
    menu.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  }

  // Offerings accordion (one open at a time within each accordion)
  document.querySelectorAll('[data-accordion] .accordion__button').forEach(btn => {
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.closest('[data-accordion]').querySelectorAll('.accordion__button').forEach(b => {
        b.setAttribute('aria-expanded', 'false');
        document.getElementById(b.getAttribute('aria-controls')).hidden = true;
      });
      if (open) {
        btn.setAttribute('aria-expanded', 'true');
        document.getElementById(btn.getAttribute('aria-controls')).hidden = false;
      }
    });
  });

  // Hover cursor (Figma 31:47): a frosted-glass circle replaces the pointer over linked images, growing from 0 to 120px
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const ring = document.createElement('div');
    ring.className = 'hover-cursor';
    ring.setAttribute('aria-hidden', 'true');
    ring.innerHTML = '<span class="hover-cursor__disc">' + (root.lang === 'ja' ? '見る' : 'VIEW') + '</span>';
    document.body.appendChild(ring);
    const SEL = '.work .project-card__media, .work-card__media, .press-slide__img';
    let x = 0, y = 0, raf = 0;
    const show = on => ring.classList.toggle('is-on', on);
    const place = () => { ring.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'; };
    const check = () => { const el = document.elementFromPoint(x, y); show(!!(el && el.closest(SEL))); };
    document.addEventListener('pointermove', e => {
      x = e.clientX; y = e.clientY; place();
      show(!!(e.target.closest && e.target.closest(SEL)));
    }, { passive: true });
    // the page can scroll under a still pointer
    addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(check); }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => show(false));
    addEventListener('blur', () => show(false));
  }
})();

// Services menu: opens under the "Services" nav link on hover or keyboard focus.
// It sits outside the header so the header's photo blend mode does not invert it.
(() => {
  const nav = document.querySelector('[data-site-header] .nav-main');
  const trigger = nav && [...nav.querySelectorAll('a.nav-link')].find(a => /^(\/ja)?\/services\/(index\.html)?$/.test(a.pathname));
  if (!trigger || !window.matchMedia('(hover: hover)').matches) return;
  const header = document.querySelector('[data-site-header]');
  const ja = trigger.pathname.startsWith('/ja/');
  const base = ja ? '/ja/services/' : '/services/';
  const items = [
    ['branding', 'Branding', 'ブランディング'],
    ['websites', 'Websites', 'ウェブサイト'],
    ['digital-products', 'Digital Product Design', 'デジタルプロダクトデザイン'],
    ['design-systems', 'Design Systems', 'デザインシステム'],
    ['marketing', 'Marketing', 'マーケティング'],
    ['ai-interfaces-agents', 'AI Interfaces & Agents', 'AIインターフェースとエージェント'],
    ['globalization', 'Globalization', 'グローバル展開'],
  ];
  // Pages under /services/. Anything not listed jumps to its section on the Services page.
  const root = ja ? '/ja/services/' : '/services/';
  const pages = {
    branding: root + 'branding/',
    'digital-products': root + 'digital-product-design/',
    marketing: root + 'marketing/',
    'ai-interfaces-agents': root + 'ai-interfaces-agents/',
    globalization: root + 'globalization/',
  };
  if (!ja) { pages['design-systems'] = '/services/design-systems/'; pages.websites = '/services/websites/'; }

  const menu = document.createElement('nav');
  menu.className = 'services-menu';
  menu.id = 'services-menu';
  menu.setAttribute('aria-label', ja ? 'サービス一覧' : 'Services');
  menu.innerHTML = '<ul>' + items.map(([id, en, jp]) =>
    `<li><a href="${pages[id] || base + '#' + id}"><img class="services-menu__dot" src="/images/menu/dot-${id}.svg" alt="" width="8" height="8">${(ja ? jp : en).replace('&', '&amp;')}</a></li>`).join('') + '</ul>';
  header.after(menu);
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-controls', menu.id);
  trigger.insertAdjacentHTML('beforeend', '<svg class="services-caret" width="10" height="6" viewBox="0 0 10 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 1l4 4 4-4"/></svg>');

  const links = [...menu.querySelectorAll('a')];
  let timer;
  const isOpen = () => menu.classList.contains('is-open');
  function open() {
    clearTimeout(timer);
    const r = trigger.getBoundingClientRect();
    menu.style.left = Math.max(8, Math.min(r.left - 36, innerWidth - menu.offsetWidth - 8)) + 'px';
    menu.style.top = r.bottom + 'px';
    menu.classList.add('is-open');
    trigger.setAttribute('aria-expanded', 'true');
  }
  function close() {
    clearTimeout(timer);
    menu.classList.remove('is-open');
    trigger.setAttribute('aria-expanded', 'false');
  }
  // A short delay lets the pointer cross from the link to the menu.
  const closeSoon = () => { clearTimeout(timer); timer = setTimeout(close, 180); };

  [trigger, menu].forEach(el => {
    el.addEventListener('pointerenter', open);
    el.addEventListener('pointerleave', closeSoon);
    el.addEventListener('focusin', open);
    el.addEventListener('focusout', e => { if (e.relatedTarget !== trigger && !menu.contains(e.relatedTarget)) closeSoon(); });
  });
  menu.addEventListener('click', close);

  // Keyboard: Tab goes from "Services" through the menu, then on to the next nav link.
  trigger.addEventListener('keydown', e => {
    if (isOpen() && (e.key === 'ArrowDown' || (e.key === 'Tab' && !e.shiftKey))) { e.preventDefault(); links[0].focus(); }
  });
  menu.addEventListener('keydown', e => {
    const i = links.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      links[(i + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length].focus();
    } else if (e.key === 'Tab' && e.shiftKey && i === 0) { e.preventDefault(); trigger.focus(); }
    else if (e.key === 'Tab' && !e.shiftKey && i === links.length - 1) {
      const next = trigger.nextElementSibling;
      if (next) { e.preventDefault(); close(); next.focus(); }
    }
  });
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !isOpen()) return;
    if (menu.contains(document.activeElement)) trigger.focus();
    close();
  });
  addEventListener('scroll', close, { passive: true });
  addEventListener('resize', close);
})();
