
{
  /* Figma-style annotations: side labels with leader lines, measured gaps, and token connectors */
  const NS = 'http://www.w3.org/2000/svg';
  const svgFor = root => {
    let s = root.querySelector(':scope > svg.an-svg');
    if (!s) { s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'an-svg'); root.appendChild(s); }
    s.innerHTML = '';
    root.querySelectorAll(':scope > .an-l, :scope > .an-g, :scope > .an-gt').forEach(e => e.remove());
    return s;
  };
  const line = (s, pts, color, dash) => {
    const p = document.createElementNS(NS, 'polyline');
    p.setAttribute('points', pts.map(q => q.join(',')).join(' '));
    p.setAttribute('fill', 'none'); p.setAttribute('stroke', color); p.setAttribute('stroke-width', '1');
    if (dash) p.setAttribute('stroke-dasharray', dash);
    s.appendChild(p);
  };
  const dot = (s, x, y, color) => {
    const d = document.createElementNS(NS, 'circle');
    d.setAttribute('cx', x); d.setAttribute('cy', y); d.setAttribute('r', 2.5); d.setAttribute('fill', color);
    s.appendChild(d);
  };
  const annotate = root => {
    const s = svgFor(root), R = root.getBoundingClientRect();
    const subj = root.querySelector('.sx');
    if (!subj) return;
    const S = subj.getBoundingClientRect();
    const sides = { l: [], r: [] };
    root.querySelectorAll('[data-a]').forEach(el => sides[el.dataset.s === 'l' ? 'l' : 'r'].push(el));
    const colors = { comp: '#9747FF', type: '#0D99FF', tok: '#131313' };
    for (const side of ['l', 'r']) {
      const items = sides[side].map(el => { const b = el.getBoundingClientRect(); return { el, b, y: b.top + b.height / 2 - R.top }; }).sort((a, b) => a.y - b.y);
      let last = -1e9;
      for (const it of items) {
        const lab = document.createElement('div');
        lab.className = 'an-l k-' + (it.el.dataset.k || 'comp') + (side === 'l' ? ' lft' : ' r');
        const b = document.createElement('b'); b.textContent = it.el.dataset.a; lab.appendChild(b);
        if (it.el.dataset.t) lab.appendChild(document.createTextNode(it.el.dataset.t));
        root.appendChild(lab);
        const h = lab.offsetHeight, w = lab.offsetWidth;
        let y = Math.max(it.y - h / 2, last + 8); last = y + h;
        const gx = side === 'l' ? S.left - R.left - 28 : S.right - R.left + 28;
        lab.style.top = y + 'px';
        lab.style.left = (side === 'l' ? gx - w : gx) + 'px';
        const tx = side === 'l' ? it.b.left - R.left : it.b.right - R.left;
        const col = colors[it.el.dataset.k || 'comp'];
        line(s, [[gx + (side === 'l' ? 4 : -4), y + Math.min(8, h / 2)], [side === 'l' ? S.left - R.left - 10 : S.right - R.left + 10, it.y], [tx, it.y]], col, it.el.dataset.k === 'comp' ? '' : '3 3');
        dot(s, tx, it.y, col);
      }
    }
    /* measured vertical gaps */
    root.querySelectorAll('[data-gap]').forEach(el => {
      const nx = el.nextElementSibling; if (!nx) return;
      const a = el.getBoundingClientRect(), b2 = nx.getBoundingClientRect();
      const gap = Math.round(b2.top - a.bottom); if (gap < 4) return;
      const x = S.left - R.left + S.width * 0.74;
      const g = document.createElement('div'); g.className = 'an-g';
      g.style.cssText = `left:${x}px;top:${a.bottom - R.top}px;height:${gap}px`; root.appendChild(g);
      const t = document.createElement('div'); t.className = 'an-gt'; t.textContent = gap;
      t.style.cssText = `left:${x + 5}px;top:${a.bottom - R.top + gap / 2}px`; root.appendChild(t);
    });
  };
  const connect = root => {
    const s = svgFor(root), R = root.getBoundingClientRect();
    root.querySelectorAll('[data-from]').forEach(el => {
      const f = document.getElementById(el.dataset.from); if (!f) return;
      const a = f.getBoundingClientRect(), b = el.getBoundingClientRect();
      const x1 = a.right - R.left + 16, y1 = a.top + a.height / 2 - R.top, x2 = b.left - R.left - 16, y2 = b.top + b.height / 2 - R.top;
      const hot = f.classList.contains('hot') && el.classList.contains('hot');
      const p = document.createElementNS(NS, 'path'), mx = (x1 + x2) / 2;
      p.setAttribute('d', `M${x1 - 16} ${y1}H${x1}C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}H${x2 + 16}`);
      p.setAttribute('fill', 'none'); p.setAttribute('stroke', hot ? '#E0A800' : '#C9C9C9'); p.setAttribute('stroke-width', hot ? '2' : '1.2');
      s.appendChild(p);
    });
  };
  const run = () => { document.querySelectorAll('[data-anno]').forEach(annotate); document.querySelectorAll('[data-connect]').forEach(connect); };
  let t = 0; const later = () => { clearTimeout(t); t = setTimeout(run, 120); };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(run);
  addEventListener('resize', later);
  addEventListener('load', run);
}
