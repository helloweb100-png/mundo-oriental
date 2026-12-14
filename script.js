/* ==========================================================
   MUNDO ORIENTAL · «Amanecer»
   JS sin librerías: canvas 2D, Web Animations API e IntersectionObserver.
   Si algo falla, la página queda completa y estática (todo el CSS parte del estado final).
   ========================================================== */

// Única fuente del número de WhatsApp (formato internacional sin "+"). Vacío = se ocultan los botones.
const WHATSAPP_NUMBER = "523951347469";

const tasks = []; // tareas por cuadro (cursor, etc.)

(function () {
  'use strict';

  const root = document.documentElement;
  root.classList.add('alive', 'scrub');

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeIO = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const EASE = 'cubic-bezier(.16,1,.3,1)';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const isMobile = () => innerWidth < 768;
  const pad = (n) => String(n).padStart(2, '0');

  /* ---------------- WhatsApp ---------------- */
  const waUrl = (t) => 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(t);
  const hasWA = !!WHATSAPP_NUMBER;
  function setupWA() {
    const els = $$('[data-wa]');
    if (!hasWA) {
      els.forEach((e) => e.classList.add('no-wa'));
      const sub = $('#formBtn'); if (sub) sub.classList.add('no-wa');
      const note = $('#formNote'); if (note) note.textContent = 'Por ahora el envío por WhatsApp no está disponible.';
      return;
    }
    els.forEach((e) => { e.href = waUrl(e.dataset.wa); e.target = '_blank'; e.rel = 'noopener'; });
  }
  setupWA();

  /* ---------------- Cargador ---------------- */
  (function loader() {
    const num = $('#ldNum');
    const t0 = performance.now();
    if (reduce) { if (num) num.textContent = '100'; }
    else {
      const step = (now) => {
        const k = clamp((now - t0) / 1400);
        if (num) num.textContent = Math.round(easeIO(k) * 100);
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
    setTimeout(() => root.classList.add('is-ready'), reduce ? 500 : 1900);
    setTimeout(() => { const l = $('#loader'); if (l) l.remove(); }, reduce ? 900 : 2250);
  })();

  /* ---------------- Revelados con respaldo por geometría ---------------- */
  const revealEls = $$('.reveal');
  function countUp(box) {
    $$('[data-count]', box).forEach((b) => {
      const end = +b.dataset.count; const t0 = performance.now(); const dur = 1600;
      if (reduce) { b.textContent = end; return; }
      b.textContent = '0';
      const tick = (now) => {
        const k = clamp((now - t0) / dur);
        b.textContent = Math.round(easeOut(k) * end);
        if (k < 1) requestAnimationFrame(tick); else b.textContent = end;
      };
      requestAnimationFrame(tick);
    });
  }
  function show(el) {
    if (el.classList.contains('in')) return;
    el.classList.add('in');
    if (el.id === 'counters') countUp(el);
  }
  let io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach((el) => io.observe(el));
  }
  function geoReveal() {
    const h = innerHeight;
    revealEls.forEach((el) => {
      if (el.classList.contains('in')) return;
      const r = el.getBoundingClientRect();
      if (r.top < h * .94 && r.bottom > 0) show(el);
    });
  }
  setTimeout(geoReveal, 2000);
  setTimeout(geoReveal, 4000);

  /* ---------------- Manifiesto: palabras ---------------- */
  (function splitWords() {
    const el = $('#manifTxt'); if (!el) return;
    const frag = document.createDocumentFragment(); const words = [];
    (function walk(node, isEm) {
      node.childNodes.forEach((n) => {
        if (n.nodeType === 3) {
          n.textContent.split(/(\s+)/).forEach((tok) => {
            if (!tok) return;
            if (/^\s+$/.test(tok)) frag.appendChild(document.createTextNode(' '));
            else { const s = document.createElement('span'); s.className = 'w' + (isEm ? ' em' : ''); s.textContent = tok; frag.appendChild(s); words.push(s); }
          });
        } else if (n.nodeName === 'EM') walk(n, true);
      });
    })(el, false);
    el.textContent = ''; el.appendChild(frag);
    words.forEach((w, i) => { w.style.setProperty('--s', (.04 + .72 * i / words.length).toFixed(3)); w.style.setProperty('--k', '10'); });
  })();

  /* ---------------- Motor de scroll con lerp ---------------- */
  const scrubs = [];
  function addScrub(el, mode, fn) { if (el) scrubs.push({ el, mode, fn, cur: null, last: -1 }); }
  function targetOf(s) {
    const r = s.el.getBoundingClientRect(); const vh = innerHeight;
    switch (s.mode) {
      case 'sticky': { const span = r.height - vh; return span > 0 ? clamp(-r.top / span) : 0; }
      case 'enter': return clamp((vh - r.top) / (vh * .9));
      case 'draw': return clamp((vh * .78 - r.top) / (r.height * .95));
      case 'foot': return clamp((vh - r.top - 40) / (r.height * .7));
      default: return clamp((vh - r.top) / (vh + r.height));
    }
  }

  /* ---------------- Manifiesto: enso + hanko ---------------- */
  const manifSec = $('#esencia');
  const ensoPath = $('.enso-path');
  const hankoS = $('.hanko-s');
  addScrub(manifSec, 'sticky', (p) => {
    if (ensoPath) ensoPath.style.strokeDashoffset = (1 - clamp(p / .7) * .94).toFixed(4);
    if (hankoS) { const on = p > .5; hankoS.style.opacity = on ? 1 : 0; hankoS.style.transform = 'rotate(-6deg) scale(' + (on ? 1 : .6) + ')'; }
  });

  /* ---------------- Colección: scroll horizontal ---------------- */
  const colSec = $('#coleccion');
  const track = $('#track');
  const cards = $$('.card');
  let colDist = 0; let colH = false;
  function layoutCol() {
    if (!colSec || !track) return;
    const want = innerWidth >= 900;
    if (want) {
      colSec.classList.add('hscroll');
      colDist = Math.max(0, track.offsetWidth - innerWidth);
      colSec.style.height = (innerHeight + colDist) + 'px';
      colH = true;
    } else {
      colSec.classList.remove('hscroll'); colSec.style.height = ''; track.style.transform = ''; colH = false; colDist = 0;
    }
  }
  const colNow = $('#colNow');
  addScrub(colSec, 'sticky', (p) => {
    if (colH) track.style.transform = 'translate3d(' + (-p * colDist).toFixed(1) + 'px,0,0)';
  });
  function updateCards() {
    if (!colSec) return;
    const r = colSec.getBoundingClientRect();
    if (r.bottom < -200 || r.top > innerHeight + 200) return;
    const vw = innerWidth; let best = 0; let bestD = 1e9;
    cards.forEach((c, i) => {
      const ph = c.querySelector('.ph'); const b = ph.getBoundingClientRect();
      const cx = b.left + b.width / 2; const off = (cx - vw / 2) / vw;
      ph.style.setProperty('--ox', (-off * 60).toFixed(1) + 'px');
      const d = Math.abs(cx - vw / 2); if (d < bestD) { bestD = d; best = i; }
    });
    if (colNow) colNow.textContent = pad(best + 1);
  }
  cards.forEach((c, i) => {
    c.addEventListener('click', () => openV(i));
    c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openV(i); } });
    if (finePointer) {
      c.addEventListener('pointermove', (e) => {
        const b = c.getBoundingClientRect(); const px = (e.clientX - b.left) / b.width; const py = (e.clientY - b.top) / b.height;
        c.style.setProperty('--rx', ((py - .5) * -12).toFixed(2) + 'deg');
        c.style.setProperty('--ry', ((px - .5) * 12).toFixed(2) + 'deg');
        c.style.setProperty('--gx', (px * 100).toFixed(0) + '%'); c.style.setProperty('--gy', (py * 100).toFixed(0) + '%');
      });
      c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
    }
  });

  /* ---------------- Visor ampliado (FLIP) ---------------- */
  const dlg = $('#viewer'); const vPhoto = $('#vPhoto'); const vImg = $('#vImg'); const vInfo = $('#vInfo');
  let cur = -1; let closing = false;
  function fillV(i) {
    const c = cards[i]; const img = $('img', c);
    vImg.src = img.currentSrc || img.src; vImg.alt = img.alt; vImg.style.objectPosition = img.style.objectPosition || '50% 50%';
    $('#vName').textContent = c.dataset.name; $('#vDesc').textContent = c.dataset.desc; $('#vCat').textContent = c.dataset.cat;
    $('#vNum').textContent = pad(i + 1) + ' / ' + pad(cards.length);
    const w = $('#vWa'); const msg = 'Hola, me interesa la pieza «' + c.dataset.name + '» que vi en su página.';
    w.dataset.wa = msg; if (hasWA) w.href = waUrl(msg);
  }
  function openV(i) {
    if (!dlg || !dlg.showModal) return;
    cur = i; closing = false; fillV(i);
    if (!dlg.open) dlg.showModal();
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => {
      if (reduce) return;
      const to = vPhoto.getBoundingClientRect(); const from = cards[i].querySelector('.ph').getBoundingClientRect();
      if (!to.width || !from.width) return;
      vPhoto.animate([
        { transform: 'translate(' + (from.left - to.left) + 'px,' + (from.top - to.top) + 'px) scale(' + (from.width / to.width) + ',' + (from.height / to.height) + ')' },
        { transform: 'none' }
      ], { duration: 700, easing: EASE });
      vInfo.animate([{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 250, easing: EASE, fill: 'backwards' });
    });
  }
  function closeV() {
    if (!dlg || !dlg.open || closing) return;
    closing = true;
    const finish = () => { dlg.close(); closing = false; };
    if (reduce) return finish();
    const b = cards[cur].querySelector('.ph').getBoundingClientRect(); const to = vPhoto.getBoundingClientRect();
    const visible = b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth && to.width;
    vInfo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' });
    const a = visible
      ? vPhoto.animate([{ transform: 'none' }, { transform: 'translate(' + (b.left - to.left) + 'px,' + (b.top - to.top) + 'px) scale(' + (b.width / to.width) + ',' + (b.height / to.height) + ')' }], { duration: 600, easing: EASE, fill: 'forwards' })
      : vPhoto.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
    a.onfinish = finish;
  }
  function stepV(d) {
    cur = (cur + d + cards.length) % cards.length; fillV(cur);
    if (!reduce) { vPhoto.animate([{ opacity: .2, transform: 'translateX(' + (d * 30) + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: EASE }); vInfo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 }); }
  }
  if (dlg) {
    $('#vClose').addEventListener('click', closeV);
    $('#vPrev').addEventListener('click', () => stepV(-1));
    $('#vNext').addEventListener('click', () => stepV(1));
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); closeV(); });
    dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target === $('#vWrap')) closeV(); });
    dlg.addEventListener('close', () => { document.body.style.overflow = ''; });
    dlg.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') stepV(1); if (e.key === 'ArrowLeft') stepV(-1); });
  }

  /* ---------------- Destello: el sol se abre ---------------- */
  const destSec = $('#destello'); const destText = $('#destText');
  addScrub(destSec, 'sticky', (p) => {
    const e = easeIO(clamp(p / .55)); const t = clamp((p - .55) / .25);
    destSec.style.setProperty('--e', e.toFixed(4)); destSec.style.setProperty('--t', t.toFixed(4));
  });

  /* ---------------- Cómo funciona: hilo de oro ---------------- */
  const stepsBox = $('#steps'); const stepEls = $$('.step');
  const tLine = $('#tLine'), tChain = $('#tChain'), tProg = $('#tProg'), tBead = $('#tBead'), thread = $('#thread');
  let tLen = 0; let stepLens = [];
  function buildThread() {
    if (!stepsBox || !tProg) return;
    try {
      const box = stepsBox.getBoundingClientRect();
      thread.setAttribute('width', box.width); thread.setAttribute('height', box.height); thread.setAttribute('viewBox', '0 0 ' + box.width + ' ' + box.height);
      const pts = $$('.sdot', stepsBox).map((d) => { const r = d.getBoundingClientRect(); return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top }; });
      if (pts.length < 3) return;
      const desk = innerWidth >= 768;
      const all = desk
        ? [{ x: Math.max(0, pts[0].x - 90), y: pts[0].y }, ...pts, { x: Math.min(box.width, pts[2].x + 90), y: pts[2].y }]
        : [{ x: pts[0].x, y: Math.max(0, pts[0].y - 50) }, ...pts, { x: pts[2].x, y: Math.min(box.height, pts[2].y + 70) }];
      let d = 'M' + all[0].x.toFixed(1) + ' ' + all[0].y.toFixed(1);
      for (let i = 1; i < all.length; i++) {
        const a = all[i - 1], b = all[i];
        if (desk) { const dx = (b.x - a.x) / 2; d += ' C' + (a.x + dx).toFixed(1) + ' ' + a.y.toFixed(1) + ',' + (b.x - dx).toFixed(1) + ' ' + b.y.toFixed(1) + ',' + b.x.toFixed(1) + ' ' + b.y.toFixed(1); }
        else { const dy = (b.y - a.y) / 2; const w = i % 2 ? -16 : 16; d += ' C' + (a.x + w).toFixed(1) + ' ' + (a.y + dy).toFixed(1) + ',' + (b.x - w).toFixed(1) + ' ' + (b.y - dy).toFixed(1) + ',' + b.x.toFixed(1) + ' ' + b.y.toFixed(1); }
      }
      [tLine, tChain, tProg].forEach((p) => p.setAttribute('d', d));
      tLen = tProg.getTotalLength();
      tProg.style.strokeDasharray = tLen; tProg.style.strokeDashoffset = tLen;
      stepLens = pts.map((pt) => {
        let best = 0, bd = 1e9;
        for (let l = 0; l <= tLen; l += tLen / 240) { const q = tProg.getPointAtLength(l); const dd = Math.hypot(q.x - pt.x, q.y - pt.y); if (dd < bd) { bd = dd; best = l; } }
        return best;
      });
      threadOk = true;
      if (scrubs.length) { const s = scrubs.find((x) => x.el === stepsBox); if (s) s.last = -1; }
    } catch (e) { threadOk = false; stepEls.forEach((s) => s.classList.add('on')); }
  }
  let threadOk = false;
  addScrub(stepsBox, 'draw', (p) => {
    if (!threadOk) return;
    const len = p * tLen;
    tProg.style.strokeDashoffset = (tLen - len).toFixed(1);
    const q = tProg.getPointAtLength(len); tBead.setAttribute('cx', q.x.toFixed(1)); tBead.setAttribute('cy', q.y.toFixed(1));
    stepEls.forEach((s, i) => s.classList.toggle('on', len >= (stepLens[i] || 0) - 6));
  });
  if (stepsBox) stepEls.forEach((s) => s.classList.remove('on'));

  /* ---------------- Dos puertas ---------------- */
  addScrub($('#doors'), 'enter', null);
  if (finePointer) $$('.door-in').forEach((d) => {
    d.addEventListener('pointermove', (e) => {
      const b = d.getBoundingClientRect(); const px = (e.clientX - b.left) / b.width; const py = (e.clientY - b.top) / b.height;
      d.style.setProperty('--rx', ((py - .5) * -8).toFixed(2) + 'deg'); d.style.setProperty('--ry', ((px - .5) * 8).toFixed(2) + 'deg');
      d.style.setProperty('--gx', (px * 100).toFixed(0) + '%'); d.style.setProperty('--gy', (py * 100).toFixed(0) + '%');
    });
    d.addEventListener('pointerleave', () => { d.style.setProperty('--rx', '0deg'); d.style.setProperty('--ry', '0deg'); });
  });

  /* ---------------- Pie ---------------- */
  const pie = $('#pie');
  addScrub($('#giant'), 'foot', (p) => { if (pie) pie.style.setProperty('--p', p.toFixed(4)); });

  /* ---------------- Tu tono ---------------- */
  (function tono() {
    const sec = $('#tono'); const gem = $('#gemWrap'); const sws = $$('.sw');
    const nameEl = $('#toneName'); const phrase = $('#tonePhrase'); const cta = $('#tonoCta'); const ctaTxt = $('#tonoCtaTxt');
    if (!sec) return;
    function pick(b) {
      if (b.classList.contains('is-on')) return;
      sws.forEach((s) => { s.classList.toggle('is-on', s === b); s.setAttribute('aria-checked', s === b ? 'true' : 'false'); });
      const color = b.dataset.color; gem.style.setProperty('--c', color);
      const tint = 'color-mix(in srgb, ' + color + ' 17%, #F7F3EC)';
      if (reduce || !sec.animate) sec.style.setProperty('--tint', tint);
      else {
        const sr = sec.getBoundingClientRect(); const br = b.getBoundingClientRect();
        const x = br.left + br.width / 2 - sr.left, y = br.top + br.height / 2 - sr.top;
        const R = Math.hypot(Math.max(x, sr.width - x), Math.max(y, sr.height - y)) + 10;
        const rip = document.createElement('div'); rip.className = 'rip'; rip.style.background = tint; sec.prepend(rip);
        const a = rip.animate([{ clipPath: 'circle(0px at ' + x + 'px ' + y + 'px)' }, { clipPath: 'circle(' + R + 'px at ' + x + 'px ' + y + 'px)' }], { duration: 900, easing: EASE });
        a.onfinish = () => { sec.style.setProperty('--tint', tint); rip.remove(); };
      }
      nameEl.textContent = b.dataset.tono; phrase.textContent = b.dataset.frase;
      if (!reduce) {
        nameEl.animate([{ transform: 'translateY(100%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 650, easing: EASE });
        phrase.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: EASE });
      }
      const msg = 'Hola Mundo Oriental, me interesan piezas en tono ' + b.dataset.tono + '.';
      cta.dataset.wa = msg; if (hasWA) cta.href = waUrl(msg);
      ctaTxt.textContent = 'Quiero piezas en tono ' + b.dataset.tono;
    }
    sws.forEach((b) => b.addEventListener('click', () => pick(b)));
    $('.swatches').addEventListener('keydown', (e) => {
      const i = sws.findIndex((s) => s.classList.contains('is-on'));
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); const n = sws[(i + 1) % sws.length]; pick(n); n.focus(); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); const n = sws[(i - 1 + sws.length) % sws.length]; pick(n); n.focus(); }
    });
  })();

  /* ---------------- FAQ ---------------- */
  $$('.acc-i').forEach((it) => {
    const b = $('button', it);
    b.addEventListener('click', () => {
      const open = !it.classList.contains('open');
      $$('.acc-i.open').forEach((o) => { o.classList.remove('open'); $('button', o).setAttribute('aria-expanded', 'false'); });
      if (open) { it.classList.add('open'); b.setAttribute('aria-expanded', 'true'); }
    });
  });

  /* ---------------- Horario y «abierto ahora» ---------------- */
  function mxNow() {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Mexico_City', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
    const g = (t) => parts.find((p) => p.type === t).value;
    const dow = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[g('weekday')];
    return { dow, mins: (parseInt(g('hour'), 10) % 24) * 60 + parseInt(g('minute'), 10) };
  }
  function updateOpen() {
    try {
      const { dow, mins } = mxNow();
      const sch = dow >= 1 && dow <= 5 ? [540, 1260] : dow === 6 ? [540, 840] : null;
      const open = sch && mins >= sch[0] && mins < sch[1];
      $$('.hours tr').forEach((tr) => tr.classList.toggle('hoy', tr.dataset.dias.split(',').includes(String(dow))));
      $$('[data-open]').forEach((pill) => {
        const long = !!pill.closest('.visit'); const t = $('[data-open-txt]', pill);
        pill.classList.toggle('is-open', !!open); pill.classList.toggle('is-closed', !open && !!sch);
        if (open) t.textContent = 'Abierto ahora' + (long ? ' · cierra a las ' + (sch[1] / 60) + ':00' : '');
        else if (!sch) t.textContent = long ? 'Domingo: escríbenos para confirmar horario' : 'Escríbenos para confirmar';
        else {
          let when = '';
          if (long) {
            if (mins < sch[0]) when = ' · abre hoy a las 9:00';
            else if (dow >= 1 && dow <= 4) when = ' · abre mañana a las 9:00';
            else if (dow === 5) when = ' · abre el sábado a las 9:00';
          }
          t.textContent = 'Cerrado ahora' + when;
        }
      });
    } catch (e) { /* sin Intl: la pastilla queda con su texto base */ }
  }
  updateOpen(); setInterval(updateOpen, 60000);

  /* ---------------- Formulario → WhatsApp ---------------- */
  (function form() {
    const f = $('#form'); if (!f) return;
    const btn = $('#formBtn'); const txt = $('.btn-t', btn); const base = txt.textContent;
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const err = $('#err-nombre'); const nombre = f.nombre.value.trim();
      if (!nombre) { err.textContent = 'Escribe tu nombre para saludarte.'; f.nombre.focus(); return; }
      err.textContent = '';
      if (!hasWA) return;
      const tipo = f.tipo.value || 'menudeo';
      const cats = $$('input[name="cat"]:checked', f).map((c) => c.value);
      let msg = 'Hola Mundo Oriental, soy ' + nombre + '. Me interesa ' + tipo + '.';
      if (cats.length) msg += ' Busco: ' + cats.join(', ') + '.';
      const extra = f.mensaje.value.trim(); if (extra) msg += ' ' + extra;
      txt.textContent = 'Abriendo WhatsApp…'; btn.classList.add('is-ok');
      window.open(waUrl(msg), '_blank', 'noopener');
      setTimeout(() => { txt.textContent = base; btn.classList.remove('is-ok'); }, 4000);
    });
    f.nombre.addEventListener('input', () => { $('#err-nombre').textContent = ''; });
  })();

  /* ---------------- Menú móvil ---------------- */
  (function menu() {
    const m = $('#menu'); const b = $('#burger'); if (!m || !b) return;
    let isOpen = false;
    function set(v) {
      isOpen = v; m.classList.toggle('is-open', v); root.classList.toggle('menu-open', v); document.body.classList.toggle('menu-open', v);
      b.setAttribute('aria-expanded', v ? 'true' : 'false'); b.setAttribute('aria-label', v ? 'Cerrar menú' : 'Abrir menú');
      document.body.style.overflow = v ? 'hidden' : '';
      if (v) { const first = $('a', m); if (first) setTimeout(() => first.focus(), 400); } else b.focus({ preventScroll: true });
    }
    b.addEventListener('click', () => set(!isOpen));
    $$('a', m).forEach((a) => a.addEventListener('click', () => set(false)));
    document.addEventListener('keydown', (e) => {
      if (!isOpen) return;
      if (e.key === 'Escape') { set(false); return; }
      if (e.key === 'Tab') {
        const f = [b, ...$$('a', m)].filter((x) => x.offsetParent !== null || x === b);
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    addEventListener('resize', () => { if (isOpen && innerWidth >= 1024) set(false); });
  })();

  /* ---------------- Botón magnético, cursor, globo ---------------- */
  if (finePointer && !reduce) {
    $$('[data-magnetic]').forEach((el) => {
      el.addEventListener('pointermove', (e) => { const b = el.getBoundingClientRect(); el.style.transform = 'translate(' + ((e.clientX - b.left - b.width / 2) * .25).toFixed(1) + 'px,' + ((e.clientY - b.top - b.height / 2) * .25).toFixed(1) + 'px)'; });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }
  let curX = -100, curY = -100, ringX = -100, ringY = -100; let cursorOn = false;
  if (finePointer) {
    const dot = document.createElement('div'); dot.className = 'cur-dot';
    const ring = document.createElement('div'); ring.className = 'cur-ring'; ring.innerHTML = '<span>VER</span>';
    document.body.append(dot, ring);
    addEventListener('pointermove', (e) => { curX = e.clientX; curY = e.clientY; if (!cursorOn) { cursorOn = true; root.classList.add('cur-on'); ringX = curX; ringY = curY; } dot.style.transform = 'translate(' + curX + 'px,' + curY + 'px)'; }, { passive: true });
    document.addEventListener('pointerleave', () => { cursorOn = false; root.classList.remove('cur-on'); });
    document.addEventListener('pointerover', (e) => { root.classList.toggle('cur-ver', !!(e.target.closest && e.target.closest('[data-cursor="ver"]'))); });
    tasks.push(() => { ringX = lerp(ringX, curX, .18); ringY = lerp(ringY, curY, .18); ring.style.transform = 'translate(' + ringX.toFixed(1) + 'px,' + ringY.toFixed(1) + 'px)'; });
  }
  if (hasWA) {
    const bub = $('#waBubble');
    if (bub) { setTimeout(() => bub.classList.add('show'), 5000); setTimeout(() => bub.classList.remove('show'), 11500); }
  }

  /* ==========================================================
     HERO: pulsera orbital 3D (canvas), chispas y parallax
     ========================================================== */
  const hero = $('#inicio'); let heroVis = true;
  if ('IntersectionObserver' in window && hero) new IntersectionObserver((e) => { heroVis = e[0].isIntersecting; }).observe(hero);

  const stage = $('#stage'); const cB = $('#orbit-back'); const cF = $('#orbit-front');
  const xB = cB && cB.getContext('2d'); const xF = cF && cF.getContext('2d');
  let S = 440, W = 0, dpr = 1;
  const COLORS = ['#F6A5BC', '#A8DDC6', '#F8DC83', '#8FCBEA', '#F4967C', '#C8AEF2', '#FFFFFF'];
  const rings = [
    { n: 44, nm: 32, R: .455, inc: 68, roll: -16, sp: .24, white: false },
    { n: 28, nm: 20, R: .56, inc: 74, roll: -32, sp: -.17, white: true }
  ];
  rings.forEach((r) => { r.cos = Math.cos(r.inc * Math.PI / 180); r.rr = r.roll * Math.PI / 180; r.hit = []; });
  const sparks = [];
  function sizeOrbit() {
    if (!stage || !cB) return;
    dpr = Math.min(devicePixelRatio || 1, 2); S = stage.offsetWidth || 440; W = S * 1.28;
    [cB, cF].forEach((c) => { c.width = Math.round(W * dpr); c.height = Math.round(W * dpr); });
  }
  function star(ctx, x, y, r, alpha, color) {
    ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill(); ctx.globalAlpha = 1;
  }
  function gem(ctx, x, y, s, color, white, alpha) {
    const g = ctx.createRadialGradient(x - s * .3, y - s * .3, s * .08, x, y, s);
    if (white) { g.addColorStop(0, '#ffffff'); g.addColorStop(.5, '#e4ebf6'); g.addColorStop(1, '#a9b6cf'); }
    else { g.addColorStop(0, '#ffffff'); g.addColorStop(.35, color); g.addColorStop(1, color); }
    ctx.globalAlpha = alpha; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, s, 0, 6.2832); ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(201,162,75,.9)'; ctx.stroke(); ctx.globalAlpha = 1;
  }
  function drawOrbit(t) {
    if (!xB || !W) return;
    xB.setTransform(dpr, 0, 0, dpr, 0, 0); xF.setTransform(dpr, 0, 0, dpr, 0, 0);
    xB.clearRect(0, 0, W, W); xF.clearRect(0, 0, W, W);
    const c0 = W / 2; const k = clamp(S / 440, .8, 1.5); const mob = isMobile();
    rings.forEach((r) => {
      const n = mob ? r.nm : r.n; const pts = [];
      for (let i = 0; i < n; i++) {
        const th = i / n * 6.2832 + r.sp * t; const s = Math.sin(th), c = Math.cos(th);
        const x = c * r.R * S, y = s * r.R * S * r.cos;
        pts.push({ x: c0 + x * Math.cos(r.rr) - y * Math.sin(r.rr), y: c0 + x * Math.sin(r.rr) + y * Math.cos(r.rr), z: s, i });
      }
      for (let i = 0; i < n; i++) {
        const a = pts[i], b = pts[(i + 1) % n];
        if ((a.z >= 0) !== (b.z >= 0)) continue;
        const ctx = a.z >= 0 ? xF : xB;
        ctx.strokeStyle = 'rgba(201,162,75,' + (.2 + .5 * ((a.z + b.z) / 2 + 1) / 2).toFixed(2) + ')'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      pts.sort((p, q) => p.z - q.z);
      pts.forEach((p) => {
        const ctx = p.z >= 0 ? xF : xB; const size = (7.5 + 1.5 * p.z) * k * (r.white ? .9 : 1);
        gem(ctx, p.x, p.y, size, COLORS[p.i % 7], r.white, .55 + .45 * (p.z + 1) / 2);
        if (p.z > .985 && !r.hit[p.i]) { r.hit[p.i] = true; sparks.push({ x: p.x, y: p.y, t0: t, s: size * 3.4 }); }
        else if (p.z < .85) r.hit[p.i] = false;
      });
    });
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i]; const age = (t - sp.t0) / .9;
      if (age >= 1) { sparks.splice(i, 1); continue; }
      star(xF, sp.x, sp.y, sp.s * (.35 + age), 1 - age, '#fff7d6');
    }
  }

  // Chispas del hero
  const fx = $('#fx'); const fxc = fx && fx.getContext('2d'); let FW = 0, FH = 0; const parts = [];
  let pX = -999, pY = -999;
  function sizeFx() {
    if (!fx || !hero) return;
    const dp = Math.min(devicePixelRatio || 1, 2); FW = hero.offsetWidth; FH = hero.offsetHeight;
    fx.width = FW * dp; fx.height = FH * dp; fxc.setTransform(dp, 0, 0, dp, 0, 0);
    parts.length = 0; const total = isMobile() ? 22 : 40; const petals = isMobile() ? 4 : 6;
    for (let i = 0; i < total; i++) {
      const petal = i < petals;
      parts.push({ petal, x: Math.random() * FW, y: Math.random() * FH, s: petal ? 0 : 3 + Math.random() * 5, ph: Math.random() * 6.28, sp: .6 + Math.random() * 1.0,
        col: Math.random() < .6 ? '#C9A24B' : '#ffffff', vy: 12 + Math.random() * 14, ox: 0, oy: 0, rot: Math.random() * 6.28 });
    }
  }
  function drawFx(t, dt) {
    if (!fxc) return;
    fxc.clearRect(0, 0, FW, FH);
    parts.forEach((p) => {
      if (p.petal) {
        p.y -= p.vy * dt; if (p.y < -30) { p.y = FH + 20; p.x = Math.random() * FW; }
      }
      const bx = p.x + (p.petal ? Math.sin(t * .6 + p.ph) * 30 : 0); const by = p.y;
      const dx = bx + p.ox - pX, dy = by + p.oy - pY; const d = Math.hypot(dx, dy);
      if (d < 60 && d > .1) { p.ox += (dx / d) * (60 - d) * .08; p.oy += (dy / d) * (60 - d) * .08; } else { p.ox *= .94; p.oy *= .94; }
      const x = bx + p.ox, y = by + p.oy;
      if (p.petal) {
        fxc.save(); fxc.translate(x, y); fxc.rotate(p.rot + Math.sin(t + p.ph) * .6); fxc.globalAlpha = .55; fxc.fillStyle = '#E4000F';
        fxc.beginPath(); fxc.roundRect ? fxc.roundRect(-3, -8, 6, 16, 3) : fxc.rect(-3, -8, 6, 16); fxc.fill(); fxc.restore();
      } else {
        const a = (Math.sin(t * p.sp + p.ph) + 1) / 2; star(fxc, x, y, p.s * (.5 + a * .7), a * .9, p.col);
      }
    });
  }

  // Parallax de puntero
  const pars = $$('.par[data-d]'); let tmx = 0, tmy = 0, mx = 0, my = 0;
  if (finePointer && !reduce) {
    addEventListener('pointermove', (e) => {
      tmx = (e.clientX / innerWidth - .5) * 2; tmy = (e.clientY / innerHeight - .5) * 2;
      if (hero) { const r = hero.getBoundingClientRect(); pX = e.clientX - r.left; pY = e.clientY - r.top; }
    }, { passive: true });
  }

  /* ---------------- Cinta cruzada ---------------- */
  const cinta = $('#cinta'); const stripAnims = []; let cintaVis = false; let dirS = 1; let lastSk = 0;
  if (cinta) {
    $$('.strip-track', cinta).forEach((t) => { const a = t.getAnimations()[0]; if (a) { try { a.currentTime = 6e6; stripAnims.push(a); } catch (e) { /* sin control de velocidad */ } } });
    if ('IntersectionObserver' in window) new IntersectionObserver((e) => { cintaVis = e[0].isIntersecting; }).observe(cinta); else cintaVis = true;
  }
  const destAnim = destText ? destText.getAnimations()[0] : null;
  const faqK = $('#faqKanji');

  /* ---------------- Encabezado y navegación ---------------- */
  const hdr = $('#hdr'); const bar = $('#progressBar');
  const navLinks = $$('.hdr-nav a'); const navSecs = navLinks.map((a) => $('#' + a.dataset.sec));
  const themeSecs = $$('[data-tema="oscuro"]');
  let lastY = scrollY, vel = 0, hidden = false, frameN = 0;
  function headerTick(y, dy) {
    if (!document.body.classList.contains('menu-open')) {
      if (dy > 4 && y > 200 && !hidden) { hidden = true; hdr.classList.add('is-hidden'); }
      else if ((dy < -4 || y < 120) && hidden) { hidden = false; hdr.classList.remove('is-hidden'); }
    }
    let dark = false;
    themeSecs.forEach((s) => { const r = s.getBoundingClientRect(); if (r.top <= 50 && r.bottom >= 50) dark = true; });
    if (dark) hdr.dataset.tema = 'oscuro'; else delete hdr.dataset.tema;
  }
  function navTick() {
    const mid = innerHeight * .4; let act = -1;
    navSecs.forEach((s, i) => { if (!s) return; const r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) act = i; });
    navLinks.forEach((a, i) => { const on = i === act; a.classList.toggle('is-active', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }

  /* ---------------- Bucle principal ---------------- */
  let tPrev = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) { tPrev = now; return; }
    const dt = Math.min(.05, (now - tPrev) / 1000); tPrev = now; const t = now / 1000;
    frameN++;
    const y = scrollY; const dy = y - lastY; lastY = y; vel += (dy - vel) * .12;
    if (bar) { const max = root.scrollHeight - innerHeight; bar.style.transform = 'scaleX(' + (max > 0 ? clamp(y / max) : 0).toFixed(4) + ')'; }
    headerTick(y, dy);
    if (frameN % 8 === 0) { navTick(); geoReveal(); }

    // motor de scroll con lerp
    for (const s of scrubs) {
      const tg = targetOf(s);
      if (s.cur === null) s.cur = tg;
      s.cur += (tg - s.cur) * .09; if (Math.abs(tg - s.cur) < .0004) s.cur = tg;
      if (Math.abs(s.cur - s.last) > 1e-4) {
        s.last = s.cur; s.el.style.setProperty('--p', s.cur.toFixed(4));
        if (s.fn) s.fn(s.cur);
      }
    }
    updateCards();

    // cinta
    if (cintaVis && stripAnims.length) {
      const target = vel < -1.5 ? -1 : 1; dirS += (target - dirS) * .05;
      const rate = (Math.abs(dirS) < .08 ? .08 * Math.sign(dirS || 1) : dirS) * (1 + Math.min(6, Math.abs(vel) / 18));
      stripAnims.forEach((a) => { try { a.updatePlaybackRate(rate); } catch (e) { a.playbackRate = rate; } });
      const sk = clamp(vel * .25, -6, 6); lastSk += (sk - lastSk) * .12;
      cinta.style.setProperty('--sk', lastSk.toFixed(2) + 'deg');
    }
    if (destAnim && destSec) { const r = destSec.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) { try { destAnim.updatePlaybackRate(1 + Math.min(8, Math.abs(vel) / 6)); } catch (e) { /* noop */ } } }
    if (faqK) faqK.style.setProperty('--r', (y * .04).toFixed(1));

    // hero
    if (heroVis) {
      if (finePointer && !reduce) {
        mx = lerp(mx, tmx, .06); my = lerp(my, tmy, .06);
        pars.forEach((p) => { const d = +p.dataset.d; p.style.transform = 'translate3d(' + (mx * d * S).toFixed(1) + 'px,' + (my * d * S).toFixed(1) + 'px,0)'; });
      }
      if (!reduce) { drawOrbit(t); drawFx(t, dt); }
    }
    tasks.forEach((f) => f(t));
  }

  /* ---------------- Tamaños y arranque ---------------- */
  let rz = 0;
  function onResize() {
    cancelAnimationFrame(rz);
    rz = requestAnimationFrame(() => { sizeOrbit(); sizeFx(); layoutCol(); buildThread(); geoReveal(); if (reduce) { drawOrbit(0); drawFx(0, 0); } });
  }
  addEventListener('resize', onResize);
  addEventListener('scroll', () => { requestAnimationFrame(geoReveal); }, { passive: true });
  addEventListener('load', onResize);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(onResize);
  sizeOrbit(); sizeFx(); layoutCol(); buildThread();
  if (reduce) { drawOrbit(0); drawFx(0, 0); }
  requestAnimationFrame((n) => { tPrev = n; frame(n); });
  // por si el layout cambia al cargar las imágenes de la colección
  setTimeout(onResize, 1200);
})();

