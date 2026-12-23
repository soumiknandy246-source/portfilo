/* Shared behaviour: clock, folder stack, filters, drag, copy email, reading progress */
{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* clock: always India time */
  const day = $('[data-day]'), time = $('[data-time]');
  if (day && time) {
    const tick = () => {
      const o = { timeZone: 'Asia/Kolkata' }, n = new Date();
      day.textContent = n.toLocaleDateString('en-US', { ...o, weekday: 'short' });
      time.textContent = n.toLocaleTimeString('en-US', { ...o, hour: 'numeric', minute: '2-digit' });
    };
    tick(); setInterval(tick, 10000);
  }

  /* looping screen recordings: play only while on screen, not behind other cards and not under the loader */
  const vids = $$('video[data-loop]');
  const sync = v => {
    if (v.dataset.vis === '1' && !v.dataset.got) { v.dataset.got = '1'; v.preload = 'auto'; v.load(); }
    const go = v.dataset.vis === '1' && v.dataset.cov !== '1' && !document.documentElement.classList.contains('ld');
    if (go) { v.muted = true; if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause();
  };
  /* KYS cover: keep the two speech bubbles beside the phone in step with the video */
  vids.forEach(v => {
    const art = v.closest('[data-steps]'); if (!art) return;
    const st = art.dataset.steps.split(',').map(Number), steps = $$('.kb-s>div', art), lis = $$('.kt li', art), lines = $$('.kt b', art), chip = $('.kt-c', art), bub = $('.kb.l .kbi', art);
    let cur = -1;
    const upd = () => {
      const t = v.currentTime; let k = 0;
      while (k + 1 < st.length && t >= st[k + 1]) k++;
      if (k !== cur) {
        const first = cur < 0; cur = k;
        steps.forEach((c, i) => c.classList.toggle('on', i === k));
        lis.forEach((l, i) => { l.classList.toggle('on', i === k); l.classList.toggle('done', i < k); });
        const n = +(art.dataset.n || 4); if (chip) chip.textContent = k < n ? `${k + 1} of ${n}` : (art.dataset.done || 'Done');
        if (bub && !first && !reduce) { bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop'); }
      }
      const end = k + 1 < st.length ? st[k + 1] : (v.duration || t + 1), f = Math.max(0, Math.min(1, (t - st[k]) / ((end - st[k]) || 1)));
      lines.forEach((b, i) => b.style.setProperty('--f', i < k ? 1 : i === k ? f.toFixed(3) : 0));
    };
    ['timeupdate', 'seeked', 'loadedmetadata'].forEach(e => v.addEventListener(e, upd));
  });
  /* Scoins and Brands covers: what is on screen right now, the result so far, and a finger over the phone */
  vids.forEach(v => {
    const art = v.closest('[data-live]'); if (!art) return;
    let cfg = {}; try { cfg = JSON.parse(art.dataset.live); } catch (e) {}
    const now = $$('.nw-s>div', art).map(d => [+d.dataset.t, d]), bub = $('.kb.l .kbi', art), cx = $('.kb.cx', art), sv = $('.kb.sv', art), tch = $('.tch', art);
    const bump = el => { if (!el || reduce) return; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); };
    let curN = -1, lastV = null, tot = 0, shown = 0, anim = 0;
    const count = to => {
      cancelAnimationFrame(anim); const el = $('[data-sv]', sv), from = to < shown ? 0 : shown, t0 = performance.now();
      if (reduce || to < shown) { shown = to; el.textContent = to; return; }
      const go = n => { const k = Math.min(1, (n - t0) / 700), val = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); el.textContent = val; shown = val; if (k < 1) anim = requestAnimationFrame(go); };
      anim = requestAnimationFrame(go); bump($('.sv-t', sv));
    };
    const ui = () => {
      const t = v.currentTime;
      let k = 0; while (k + 1 < now.length && t >= now[k + 1][0]) k++;
      if (k !== curN) {
        const first = curN < 0; curN = k; now.forEach(([, d], i) => d.classList.toggle('on', i === k));
        if (bub && !first && !reduce) { bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop'); }
      }
      if (cx && cfg.calc) {
        let n = cfg.calc[0][1]; for (const [ct, val] of cfg.calc) if (t >= ct) n = val;
        if (n !== lastV) {
          const grew = lastV !== null; lastV = n;
          $('[data-cx=sc]', cx).textContent = n; $('[data-cx=sp]', cx).textContent = n * 5; $('[data-cx=pc]', cx).textContent = n * 5;
          $('.cx-bar i', cx).style.setProperty('--w', Math.min(100, n * 5 / 380 * 100) + '%');
          if (grew) { bump($('[data-cx=sc]', cx)); bump($('[data-cx=sp]', cx)); }
        }
        cx.classList.toggle('ok', t >= cfg.ok);
      }
      if (sv) {
        let s2 = 0;
        $$('li', sv).forEach(li => { const d = t >= +li.dataset.at; if (d && !li.classList.contains('done') && !reduce) { li.classList.remove('pop'); void li.offsetWidth; li.classList.add('pop'); } li.classList.toggle('done', d); if (d) s2 += +li.dataset.v; });
        if (s2 !== tot) { tot = s2; count(s2); }
      }
    };
    ['timeupdate', 'seeked', 'loadedmetadata'].forEach(e => v.addEventListener(e, ui));
    const ev = cfg.touch || []; let raf = 0, lastT = 0; const fired = new Set();
    const place = (x, y) => { tch.style.left = x + '%'; tch.style.top = y + '%'; };
    const frame = () => {
      raf = 0; if (v.paused) { tch.classList.remove('drag'); return; }
      const t = v.currentTime; if (t < lastT - .5) fired.clear(); lastT = t; ui();
      let drag = null;
      ev.forEach((e, i) => {
        if (e[0] === 't') {
          if (t >= e[1] && t < e[1] + .45 && !fired.has(i)) { fired.add(i); place(e[2], e[3]); tch.classList.remove('drag', 'tap'); void tch.offsetWidth; tch.classList.add('tap'); }
        } else {
          const p = e[1];
          if (t >= p[0][0] && t <= p[p.length - 1][0]) {
            let j = 0; while (j + 2 < p.length && t > p[j + 1][0]) j++;
            const a = p[j], b = p[j + 1], f = Math.max(0, Math.min(1, (t - a[0]) / ((b[0] - a[0]) || 1)));
            drag = [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
          }
        }
      });
      if (drag) { place(drag[0], drag[1]); if (!tch.classList.contains('drag')) { tch.classList.remove('tap'); tch.classList.add('drag'); } }
      else tch.classList.remove('drag');
      raf = requestAnimationFrame(frame);
    };
    if (tch && ev.length && !reduce) v.addEventListener('play', () => { if (!raf) raf = requestAnimationFrame(frame); });
  });
  if (vids.length && !reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { e.target.dataset.vis = e.isIntersecting ? '1' : ''; sync(e.target); }), { threshold: .2 });
    vids.forEach(v => io.observe(v));
  }

  /* card stack: each card that slides over the pile pushes the ones behind it up and back, so their top strips peek out */
  const folders = $$('.folder');
  if (folders.length) {
    const fins = folders.map(f => $('.fin', f));
    fins.forEach(f => { f.style.transformOrigin = '50% 0'; });
    let raf = 0;
    const lay = () => {
      raf = 0;
      const top = parseFloat(getComputedStyle(folders[0]).top) || 0, vh = innerHeight;
      const p = folders.map(f => Math.min(1, Math.max(0, 1 - (f.getBoundingClientRect().top - top) / (vh * .6))));
      const lift = Math.min(innerWidth < 981 ? 15 : 40, (top - 10) / 3);
      fins.forEach((el, i) => {
        let d = 0; for (let j = i + 1; j < p.length; j++) d += p[j];
        const k = Math.min(d, 3);
        el.style.transform = d ? `translateY(${-k * lift}px) scale(${1 - k * .017})` : '';
        el.style.opacity = d > 3 ? String(Math.max(0, 1 - (d - 3) * 2.5)) : '';
        const v = $('video[data-loop]', folders[i]);
        if (v) { const c = d > .92 ? '1' : ''; if (v.dataset.cov !== c) { v.dataset.cov = c; sync(v); } }
      });
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(lay); };
    if (!reduce) { addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); lay(); }
  }

  /* home loader: red pixels, a Figma selection round the name, then the pixels fold away corner to corner */
  const ld = $('#ld');
  if (ld && !ld.hidden) {
    try { sessionStorage.setItem('sn-ld', '1'); } catch (e) {}
    const g = $('.ld-g', ld), cell = innerWidth < 640 ? 52 : 78;
    const c = Math.ceil(innerWidth / cell), r = Math.ceil(innerHeight / cell);
    g.style.setProperty('--c', c); g.style.setProperty('--r', r);
    let h = ''; for (let y = 0; y < r; y++) for (let x = 0; x < c; x++) h += `<i style="--d:${x + y}"></i>`;
    g.innerHTML = h;
    const cells = [...g.children];
    const blink = setInterval(() => {
      for (let k = 0; k < 7; k++) { const e = cells[Math.random() * cells.length | 0]; e.classList.add('bl'); setTimeout(() => e.classList.remove('bl'), 240); }
    }, 110);
    const num = $('.ld-n b', ld), dim = $('.ld-dim', ld), sel = $('.ld-sel', ld), t0 = performance.now();
    let done = false;
    const step = t => {
      const k = Math.min(1, (t - t0) / 1450), e = 1 - Math.pow(1 - k, 3), b = sel.getBoundingClientRect();
      num.textContent = Math.round(e * 100);
      dim.textContent = `${Math.round(b.width * e)} × ${Math.round(b.height * e)}`;
      if (k < 1 && !done) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    const end = () => {
      if (done) return; done = true; clearInterval(blink);
      num.textContent = '100';
      ld.classList.add('out'); document.documentElement.classList.remove('ld');
      vids.forEach(v => { if (v.dataset.vis === '1') { try { v.currentTime = 0; } catch (e) {} sync(v); } });
      setTimeout(() => ld.remove(), 380 + 22 * (c + r) + 120);
    };
    setTimeout(end, 1700); ld.addEventListener('click', end); addEventListener('keydown', end, { once: true });
  }

  /* project filters */
  $$('.filters button').forEach(b => b.addEventListener('click', () => {
    $$('.filters button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    $$('.pj').forEach(c => { c.hidden = b.dataset.f !== 'all' && !c.dataset.cat.split(' ').includes(b.dataset.f); });
  }));

  /* things on the desk can be picked up and moved */
  let z = 5;
  $$('.drag').forEach(el => {
    let x = 0, y = 0, sx, sy, on = false;
    el.addEventListener('pointerdown', e => { if (e.target.closest('a') || e.pointerType === 'touch') return; on = true; sx = e.clientX - x; sy = e.clientY - y; el.style.zIndex = ++z; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => { if (!on) return; x = e.clientX - sx; y = e.clientY - sy; el.style.transform = `translate(${x}px,${y}px)`; });
    ['pointerup', 'pointercancel'].forEach(t => el.addEventListener(t, () => { on = false; }));
  });

  /* email: copy as well as open */
  const toast = $('.toast'); let tt;
  $$('[data-copy]').forEach(a => a.addEventListener('click', () => {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(a.dataset.copy).then(() => { toast.textContent = 'Email copied'; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 2000); }).catch(() => {});
  }));

  /* reading progress on case studies */
  const bar = $('.prog i');
  if (bar) {
    const go = () => { const h = document.documentElement.scrollHeight - innerHeight; bar.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`; };
    addEventListener('scroll', go, { passive: true }); addEventListener('resize', go); go();
  }
  $$('.totop').forEach(b => b.addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })));
}
