(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const G = !!window.gsap && !reduce;
  if (window.gsap) gsap.registerPlugin(ScrollTrigger);

  /* ---------- basics ---------- */
  $('#yr').textContent = new Date().getFullYear();
  const clock = $('#clock');
  const tick = () => clock.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Colombo' }).format(new Date());
  tick(); setInterval(tick, 15000);
  const INDIC = /[஀-௿඀-෿]/; // Tamil, Sinhala: split by word so combining marks stay attached
  const splitChars = el => {
    const t = el.textContent;
    el.innerHTML = INDIC.test(t)
      ? t.split(/(\s+)/).map(w => /^\s+$/.test(w) ? ' ' : `<span class="ch">${w}</span>`).join('')
      : [...t].map(c => `<span class="ch">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
  };
  $$('.nav__links a span').forEach(s => s.dataset.t = s.textContent);
  $$('.split').forEach(splitChars);
  $$('.split-l').forEach(el => el.innerHTML = `<span>${el.innerHTML}</span>`);
  const words = $('[data-words]');
  words.innerHTML = words.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');

  /* ---------- smooth scroll ---------- */
  let lenis;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.085 });
    if (window.gsap) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
    else { const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
    lenis.stop();
  }
  $$('a[href^="#"]:not([data-cal-link])').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); const t = id === '#top' ? 0 : $(id);
    if (t === null) return; e.preventDefault();
    lenis ? lenis.scrollTo(t, { duration: 1.8 }) : (t === 0 ? scrollTo({ top: 0, behavior: 'smooth' }) : t.scrollIntoView({ behavior: 'smooth' }));
  }));
  let lastY = 0; const nav = $('.nav');
  addEventListener('scroll', () => {
    const y = scrollY;
    nav.classList.toggle('is-hidden', y > lastY && y > 300);
    nav.classList.toggle('is-solid', y > innerHeight * .8);
    lastY = y;
  }, { passive: true });

  /* ---------- scramble text ---------- */
  function scramble(el, dur = 1200) {
    if (INDIC.test(el.dataset.scramble)) { el.textContent = el.dataset.scramble; return; }
    const final = el.dataset.scramble, chars = '!<>-_\\/[]{}=+*^?#ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const start = performance.now();
    (function step(now) {
      const p = Math.min((now - start) / dur, 1), n = Math.floor(final.length * p);
      el.textContent = final.slice(0, n) + [...final.slice(n)].map(c => c === ' ' ? ' ' : chars[Math.random() * chars.length | 0]).join('');
      if (p < 1) requestAnimationFrame(step);
    })(start);
  }

  /* ---------- loader → mic drop → hero ---------- */
  const loader = $('.loader'), count = $('#count'), annc = $('#annc');
  if (G) {
    gsap.set('.hero__word .ch', { yPercent: 105 });
    gsap.set('.hero__portrait', { yPercent: 12, opacity: 0, scale: 1.04 });
    gsap.set('.fade, .nav', { y: 20, opacity: 0 });
  }
  let heroShown = false;
  function showHero() {
    if (heroShown) return; heroShown = true;
    if (!G) return;
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.to('.hero__word .ch', { yPercent: 0, duration: 1.4, stagger: { each: .05, from: 'center' } })
      .to('.hero__portrait', { yPercent: 0, opacity: 1, scale: 1, duration: 1.6 }, '-=1.2')
      .to('.nav', { y: 0, opacity: 1, duration: 1 }, '-=1.2')
      .to('.fade', { y: 0, opacity: 1, duration: 1.1, stagger: .08, onStart: () => scramble($('[data-scramble]')) }, '-=1.1');
  }
  function start() {
    document.body.classList.remove('is-loading');
    lenis && lenis.start();
    if (!G) { loader.remove(); window.Stage && Stage.drop(); return; }
    gsap.timeline()
      .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.inOut' })
      .set(loader, { display: 'none' })
      .add(() => {
        if (window.Stage && document.documentElement.classList.contains('has-webgl')) {
          Stage.drop();
          setTimeout(showHero, 1400); // safety if landing event never fires
        } else showHero();
      }, '-=.35');
  }
  document.addEventListener('mic:land', showHero);

  if (!G) { count.textContent = 100; setTimeout(start, 150); }
  else {
    gsap.set(loader, { clipPath: 'inset(0 0 0% 0)' });
    const o = { v: 0 };
    gsap.timeline()
      .from(annc, { yPercent: 120, duration: 1, ease: 'expo.out' })
      .to(o, { v: 100, duration: 1.8, ease: 'power2.inOut', onUpdate: () => count.textContent = Math.round(o.v) }, 0)
      .to(annc, { yPercent: -120, duration: .5, ease: 'expo.in' }, 1.1)
      .add(() => annc.textContent = 'Are you ready?')
      .fromTo(annc, { yPercent: 120 }, { yPercent: 0, duration: .6, ease: 'expo.out' })
      .add(start, '+=.25');
  }

  /* ---------- scroll choreography ---------- */
  if (G) {
    const mm = gsap.matchMedia();

    // hero copy drifts and fades as you leave
    const hs = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
    gsap.to('.hero__inner', { yPercent: 14, opacity: 0, ease: 'none', scrollTrigger: hs });
    gsap.to('.hero__word', { yPercent: 40, scale: .92, opacity: .2, ease: 'none', scrollTrigger: hs });
    gsap.to('.hero__portrait', { yPercent: 10, ease: 'none', scrollTrigger: hs });

    // headings
    $$('.h2').forEach(h => gsap.from($$('.ch', h), { yPercent: 115, rotate: 6, duration: 1.2, ease: 'expo.out', stagger: .025, scrollTrigger: { trigger: h, start: 'top 88%' } }));

    // about: words light up, portrait parallax, ghost text slides
    gsap.to('.about__text .w', { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: '.about__text', start: 'top 80%', end: 'bottom 50%', scrub: true } });
    gsap.fromTo('.portrait', { clipPath: 'inset(18% 18% 18% 18% round 16px)' }, { clipPath: 'inset(0% 0% 0% 0% round 16px)', ease: 'none', scrollTrigger: { trigger: '.portrait', start: 'top 95%', end: 'top 35%', scrub: true } });
    gsap.fromTo('.portrait__img', { yPercent: -12 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.about', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('.portrait__chip', { y: 30, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.portrait', start: 'top 60%' } });
    gsap.fromTo('.about__ghost span', { xPercent: 0 }, { xPercent: -30, ease: 'none', scrollTrigger: { trigger: '.about', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('.facts div', { y: 30, opacity: 0, duration: 1, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: '.facts', start: 'top 90%' } });

    // manifesto: photo reveal + parallax, quote lines rise
    gsap.fromTo('.band__photo', { clipPath: 'inset(14% 10% 14% 10% round 20px)' }, { clipPath: 'inset(0% 0% 0% 0% round 20px)', ease: 'none', scrollTrigger: { trigger: '.band__photo', start: 'top 95%', end: 'top 35%', scrub: true } });
    gsap.fromTo('.band__photo img', { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.band', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('.split-l > span', { yPercent: 110, duration: 1.3, ease: 'expo.out', stagger: .12, scrollTrigger: { trigger: '.band__quote', start: 'top 85%' } });
    gsap.from('.band__sub, .band__sig', { y: 30, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: '.band__sub', start: 'top 90%' } });
    gsap.fromTo('.book__photo img', { yPercent: -10 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.book', start: 'top bottom', end: 'bottom top', scrub: true } });

    // generic rise-in
    $$('.row, .demo, .num, .note, .sec-head > .mono, .label').forEach(el => gsap.from(el, { y: 40, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 92%' } }));
    gsap.from('.tier', { y: 60, opacity: 0, duration: 1.3, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: '.tiers', start: 'top 85%' } });
    gsap.from('.tier__list li', { x: -12, opacity: 0, duration: .9, ease: 'expo.out', stagger: .03, scrollTrigger: { trigger: '.tiers', start: 'top 70%' } });
    gsap.from('.custom', { y: 30, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.custom', start: 'top 92%' } });

    // process: lines fill in sequence
    gsap.to('.step__bar i', { scaleX: 1, duration: 1.4, ease: 'expo.inOut', stagger: .25, scrollTrigger: { trigger: '.steps', start: 'top 80%' } });
    gsap.from('.step > *:not(.step__bar)', { y: 30, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: .05, scrollTrigger: { trigger: '.steps', start: 'top 80%' } });
    gsap.from('.svc__item', { y: 40, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: .07, scrollTrigger: { trigger: '.svc__list', start: 'top 85%' } });
    gsap.fromTo('.svc__frame', { clipPath: 'inset(10% 10% 10% 10% round 18px)' }, { clipPath: 'inset(0% 0% 0% 0% round 18px)', ease: 'none', scrollTrigger: { trigger: '.svc', start: 'top 90%', end: 'top 30%', scrub: true } });

    // counters
    $$('[data-count]').forEach(el => {
      const o = { v: 0 };
      gsap.to(o, { v: +el.dataset.count, duration: 2.2, ease: 'expo.out', onUpdate: () => el.textContent = Math.round(o.v), scrollTrigger: { trigger: el, start: 'top 85%' } });
    });

    // footer
    gsap.from('.foot__giant', { yPercent: 50, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: true } });
    gsap.fromTo('.foot__bg img', { yPercent: -10 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: true } });

    mm.add('(min-width: 1025px)', () => {
      // reel grows to full width
      gsap.fromTo('.reel__video', { width: '62%' }, { width: '100%', borderRadius: 6, ease: 'none', scrollTrigger: { trigger: '.reel__frame', start: 'top 85%', end: 'top 15%', scrub: true } });
      // practice: active service follows scroll
      $$('.svc__item').forEach((it, i) => ScrollTrigger.create({ trigger: it, start: 'top 55%', end: 'bottom 55%', onToggle: s => s.isActive && setSvc(i) }));
    });
  } else {
    $$('.about__text .w').forEach(w => w.style.opacity = 1);
    $$('[data-count]').forEach(el => el.textContent = el.dataset.count);
  }
  addEventListener('load', () => window.ScrollTrigger && ScrollTrigger.refresh());

  /* ---------- lazy reel ---------- */
  const ifr = $('.reel iframe');
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { ifr.src = ifr.dataset.src; o.disconnect(); } }, { rootMargin: '500px' }).observe(ifr);

  /* ---------- clients ---------- */
  const logos = ['c1.jpg', 'c2.png', 'c3.jpg', 'c4.jpg', 'c5.jpg', 'c6.jpg', 'c7.jpg', 'c8.png'];
  const set = logos.map(f => `<span class="logo"><img src="assets/clients/${f}" alt="Client logo" loading="lazy"></span>`).join('');
  $('.marquee__track').innerHTML = set + set.replace(/alt="Client logo"/g, 'alt="" aria-hidden="true"');

  /* ---------- demo players ---------- */
  let current = null;
  $$('.demo').forEach(d => {
    const bars = $('.demo__bars', d), time = $('.demo__time', d);
    const N = 64; let seed = d.dataset.src.length * 7;
    const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    bars.innerHTML = Array.from({ length: N }, (_, i) => `<i style="height:${18 + Math.abs(Math.sin(i * .45)) * 55 + rnd() * 27}%"></i>`).join('');
    const bi = $$('i', bars);
    const audio = new Audio(); audio.preload = 'none';
    const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    audio.addEventListener('timeupdate', () => {
      const p = audio.currentTime / (audio.duration || 1);
      bi.forEach((b, i) => b.classList.toggle('on', i / N < p));
      time.textContent = fmt(audio.currentTime);
    });
    audio.addEventListener('ended', () => { d.classList.remove('is-playing'); bi.forEach(b => b.classList.remove('on')); });
    d.addEventListener('click', e => {
      if (!audio.src) audio.src = d.dataset.src;
      if (e.target.closest('.demo__bars') && audio.duration) {
        const r = bars.getBoundingClientRect(); audio.currentTime = ((e.clientX - r.left) / r.width) * audio.duration;
        if (!audio.paused) return;
      }
      if (audio.paused) {
        if (current && current !== audio) current.pause();
        $$('.demo').forEach(x => x.classList.remove('is-playing'));
        audio.play(); current = audio; d.classList.add('is-playing');
      } else { audio.pause(); d.classList.remove('is-playing'); }
    });
  });

  /* ---------- practice: active service ---------- */
  function setSvc(i) {
    $$('.svc__item').forEach((x, j) => x.classList.toggle('is-on', j === i));
    $$('.svc__frame img').forEach((x, j) => x.classList.toggle('is-on', j === i));
    $('.svc__count b').textContent = String(i + 1).padStart(2, '0');
  }
  $$('.svc__item').forEach((it, i) => { it.addEventListener('pointerenter', () => setSvc(i)); it.addEventListener('click', () => setSvc(i)); });

  /* ---------- theme ---------- */
  const tBtn = $('.theme-btn');
  const syncThemeBtn = () => tBtn.setAttribute('aria-label', document.documentElement.dataset.theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
  syncThemeBtn();
  tBtn.addEventListener('click', () => {
    const light = document.documentElement.dataset.theme !== 'light';
    if (light) document.documentElement.dataset.theme = 'light'; else delete document.documentElement.dataset.theme;
    try { localStorage.setItem('theme', light ? 'light' : 'dark'); } catch (e) {}
    syncThemeBtn();
    window.Cal && Cal.ns && Cal.ns['15min'] && Cal.ns['15min']('ui', { theme: light ? 'light' : 'dark' });
    window.gsap && !reduce && gsap.fromTo(tBtn, { rotate: -90 }, { rotate: 0, duration: .8, ease: 'expo.out' });
  });

  if (!fine) return;

  /* ---------- cursor ---------- */
  const cur = $('.cursor'), lab = $('.cursor__label');
  let cx = innerWidth / 2, cy = innerHeight / 2, tx = cx, ty = cy;
  addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; }, { passive: true });
  (function loop() { cx += (tx - cx) * .2; cy += (ty - cy) * .2; cur.style.transform = `translate(${cx}px,${cy}px)`; requestAnimationFrame(loop); })();
  document.addEventListener('pointerover', e => {
    const c = e.target.closest('[data-cursor]'), a = e.target.closest('a,button');
    cur.classList.toggle('is-big', !!c); cur.classList.toggle('is-hover', !c && !!a);
    lab.textContent = c ? c.dataset.cursor : '';
  });

  /* ---------- work hover preview ---------- */
  const pv = $('.preview'), pvi = $('.preview__inner');
  $$('.row').forEach(r => { const i = new Image(); i.src = r.dataset.img; });
  let px = 0, py = 0, sc = 0, on = false;
  (function pl() {
    px += (tx - px) * .12; py += (ty - py) * .12; sc += ((on ? 1 : 0) - sc) * .14;
    const rot = Math.max(-8, Math.min(8, (tx - px) * .05));
    pv.style.transform = `translate(${px - 170}px,${py - 106}px) rotate(${rot}deg) scale(${sc})`;
    requestAnimationFrame(pl);
  })();
  pv.style.transition = 'opacity .3s';
  $$('.row').forEach(r => {
    r.addEventListener('pointerenter', () => { on = true; pv.style.opacity = 1; pvi.style.backgroundImage = `url(${r.dataset.img})`; });
    r.addEventListener('pointerleave', () => { on = false; pv.style.opacity = 0; });
  });

  /* ---------- magnetic ---------- */
  $$('[data-magnetic]').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .3}px,${(e.clientY - r.top - r.height / 2) * .4}px)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transition = 'transform .6s cubic-bezier(.22,1,.36,1)'; el.style.transform = ''; setTimeout(() => el.style.transition = '', 600); });
  });

  /* ---------- local video modal ---------- */
  const vmodal = $('#videoModal'), vvideo = $('#vmodalVideo'), vtitle = $('#vmodalTitle');
  if (vmodal && vvideo) {
    const closeModal = () => {
      vmodal.hidden = true;
      vmodal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      vvideo.pause();
      vvideo.removeAttribute('src');
      vvideo.load();
    };
    $$('.row[data-video]').forEach(r => {
      r.addEventListener('click', e => {
        e.preventDefault();
        vtitle.textContent = r.dataset.title || '';
        vvideo.src = r.dataset.video;
        vmodal.hidden = false;
        vmodal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        vvideo.play().catch(() => {});
      });
    });
    $$('[data-close]', vmodal).forEach(el => el.addEventListener('click', closeModal));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !vmodal.hidden) closeModal();
    });
  }

})();
