if(document.querySelector(".vp")){
/* ============ VIDEO PLAYER ============ every .vp > video gets the play / pause pill and a timeline under its frame */
window.vp = (() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = s => { s = Math.max(0, Math.floor(isFinite(s) ? s : 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const ICON = {
    play: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.5 10 6 3 10.5z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 2H5v8H3.5zM7 2h1.5v8H7z" fill="currentColor"/></svg>',
    restart: '<svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2 6a4 4 0 1 1 1.2 2.85" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M1.4 3.2v2.4h2.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  const state = new Map();
  const play = v => { const p = v.play(); if (p && p.catch) p.catch(() => {}); };

  function make(box){
    const v = box.querySelector('video'); if (!v || state.has(v)) return;
    v.removeAttribute('controls'); v.setAttribute('tabindex', '-1');
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'vp-hit'; btn.setAttribute('aria-label', 'Play video');
    btn.innerHTML = '<span class="vp-pill">' + ICON.play + '</span>';
    box.appendChild(btn);
    const pill = btn.firstChild;

    const ctl = document.createElement('div'); ctl.className = 'vp-ctl';
    ctl.innerHTML = '<div class="vp-rail" role="slider" tabindex="0" aria-label="Seek through the video" aria-valuemin="0" aria-valuemax="0" aria-valuenow="0">'
      + '<div class="vp-tip"><b>0:00</b></div><div class="vp-track"><div class="vp-fill"></div><div class="vp-knob"></div></div></div>'
      + '<div class="vp-row"><button type="button" class="vp-restart" aria-label="Restart video">' + ICON.restart + '</button><span class="vp-time">0:00 / 0:00</span></div>';
    (box.closest('[data-vp-frame]') || box).after(ctl);
    const rail = ctl.querySelector('.vp-rail'), fill = ctl.querySelector('.vp-fill'), knob = ctl.querySelector('.vp-knob');
    const tip = ctl.querySelector('.vp-tip'), tipT = tip.firstChild, time = ctl.querySelector('.vp-time');

    const s = { v, userPaused: false, inView: false, raf: 0 };
    state.set(v, s);
    const dur = () => (isFinite(v.duration) && v.duration > 0 ? v.duration : 0);
    const paint = t => {
      const d = dur(), p = d ? Math.min(1, Math.max(0, t / d)) : 0;
      fill.style.transform = 'scaleX(' + p + ')'; knob.style.left = (p * 100) + '%';
      time.textContent = fmt(t) + ' / ' + fmt(d);
      rail.setAttribute('aria-valuemax', String(Math.round(d)));
      rail.setAttribute('aria-valuenow', String(Math.round(t)));
      rail.setAttribute('aria-valuetext', fmt(t) + ' of ' + fmt(d));
    };
    const tick = () => { paint(v.currentTime); s.raf = v.paused ? 0 : requestAnimationFrame(tick); };
    ['loadedmetadata', 'durationchange', 'seeked', 'timeupdate'].forEach(e => v.addEventListener(e, () => { if (!s.raf) paint(v.currentTime); }));
    v.addEventListener('play', () => { box.classList.add('is-playing'); btn.setAttribute('aria-label', 'Pause video'); pill.innerHTML = ICON.pause; if (!s.raf) s.raf = requestAnimationFrame(tick); });
    v.addEventListener('pause', () => { box.classList.remove('is-playing'); btn.setAttribute('aria-label', 'Play video'); pill.innerHTML = ICON.play; cancelAnimationFrame(s.raf); s.raf = 0; paint(v.currentTime); });
    paint(0);

    btn.addEventListener('click', () => { if (v.paused){ s.userPaused = false; play(v); } else { s.userPaused = true; v.pause(); } });
    ctl.querySelector('.vp-restart').addEventListener('click', () => { v.currentTime = 0; s.userPaused = false; play(v); paint(0); });

    /* timeline: hover shows the time under the cursor, press or drag to seek */
    const at = x => { const r = rail.getBoundingClientRect(); return Math.min(1, Math.max(0, (x - r.left) / r.width)); };
    const showTip = x => { const r = rail.getBoundingClientRect(), p = at(x), w = tip.offsetWidth / 2;
      tip.style.left = Math.min(r.width - w, Math.max(w, p * r.width)) + 'px'; tipT.textContent = fmt(p * dur()); };
    let scrub = false, resume = false;
    const seek = x => { const d = dur(); if (!d) return; v.currentTime = at(x) * d; paint(v.currentTime); };
    rail.addEventListener('pointermove', e => { showTip(e.clientX); if (scrub) seek(e.clientX); });
    rail.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      scrub = true; resume = !v.paused; rail.classList.add('is-scrub'); rail.setPointerCapture(e.pointerId);
      v.pause(); showTip(e.clientX); seek(e.clientX); e.preventDefault();
    });
    const end = () => { if (!scrub) return; scrub = false; rail.classList.remove('is-scrub'); if (resume){ s.userPaused = false; play(v); } };
    rail.addEventListener('pointerup', end); rail.addEventListener('pointercancel', end);
    rail.addEventListener('keydown', e => {
      const d = dur(); if (!d) return;
      const step = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key];
      if (step) v.currentTime = Math.min(d, Math.max(0, v.currentTime + step));
      else if (e.key === 'Home') v.currentTime = 0;
      else if (e.key === 'End') v.currentTime = Math.max(0, d - .05);
      else if (e.key === ' ' || e.key === 'Enter') btn.click();
      else return;
      e.preventDefault(); paint(v.currentTime);
    });
  }

  /* plays while on screen (unless the visitor paused it, or asked for less motion) */
  function sync(v){
    const s = state.get(v); if (!s) return;
    const show = s.inView && v.offsetParent !== null;
    if (show && !s.userPaused && !reduce) play(v); else if (!show) v.pause();
  }
  document.querySelectorAll('.vp').forEach(make);
  if ('IntersectionObserver' in window){
    const io = new IntersectionObserver(es => es.forEach(e => { const s = state.get(e.target); if (s){ s.inView = e.isIntersecting; sync(e.target); } }), { threshold: .25 });
    state.forEach((s, v) => io.observe(v));
  }
  return { sync };
})();
}
(function(){
  var box=document.createElement('div');box.className='zv';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','Image viewer');
  box.innerHTML='<div class="zv-stage"><img alt=""></div><button class="zv-x" type="button" aria-label="Close image"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="zv-hint"></div>';
  document.body.appendChild(box);
  var stage=box.querySelector('.zv-stage'),big=box.querySelector('.zv-stage img'),xb=box.querySelector('.zv-x'),hint=box.querySelector('.zv-hint'),last=null,y=0;
  var touch=matchMedia('(hover:none)').matches;
  function ok(img){
    if(img.closest('a,button,.zv,[data-no-zoom]'))return false;
    var r=img.getBoundingClientRect();return r.width>=140&&r.height>=100;
  }
  function open(img){
    last=img;big.src=img.currentSrc||img.src;big.alt=img.alt||'';box.classList.remove('big');
    hint.textContent=touch?'Pinch to zoom · tap outside to close':'Click to zoom · Esc to close';
    y=scrollY;document.documentElement.style.overflow='hidden';box.classList.add('on');xb.focus({preventScroll:true});
  }
  function close(){
    if(!box.classList.contains('on'))return;box.classList.remove('on','big');document.documentElement.style.overflow='';
    if(last)last.focus&&last.focus({preventScroll:true});
  }
  function mark(){document.querySelectorAll('img:not(.zv-able)').forEach(function(i){if(i.closest('.zv'))return;if(ok(i)){i.classList.add('zv-able');if(!i.hasAttribute('tabindex'))i.tabIndex=0;}});}
  var px=0,py=0,moved=false;
  document.addEventListener('pointerdown',function(e){px=e.clientX;py=e.clientY;moved=false;},true);
  document.addEventListener('pointermove',function(e){if(Math.abs(e.clientX-px)+Math.abs(e.clientY-py)>8)moved=true;},true);
  document.addEventListener('click',function(e){
    var img=e.target.closest&&e.target.closest('img');
    if(!img||box.contains(img)||moved)return;
    if(!img.classList.contains('zv-able')&&!ok(img))return;
    e.preventDefault();e.stopPropagation();open(img);
  },true);
  document.addEventListener('keydown',function(e){
    if(box.classList.contains('on')){if(e.key==='Escape'){e.preventDefault();close();}return;}
    if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('zv-able')){e.preventDefault();open(e.target);}
  });
  xb.addEventListener('click',close);
  stage.addEventListener('click',function(e){
    if(e.target!==big){close();return;}
    if(touch)return;
    var fits=big.naturalWidth<=innerWidth&&big.naturalHeight<=innerHeight;if(fits&&!box.classList.contains('big'))return;
    var rx=(e.offsetX/big.clientWidth),ry=(e.offsetY/big.clientHeight);
    box.classList.toggle('big');
    if(box.classList.contains('big')){stage.scrollLeft=rx*big.naturalWidth-innerWidth/2;stage.scrollTop=ry*big.naturalHeight-innerHeight/2;}
  });
  if(document.readyState!=='loading')mark();else document.addEventListener('DOMContentLoaded',mark);
  addEventListener('load',mark);addEventListener('resize',mark);setTimeout(mark,1500);
})();
/* Images load ahead of the scroll: once the page has loaded, every lazy image is fetched in the background
   (3 at a time), so nothing pops in late. Videos start buffering when they are about 1.5 screens away. */
(function(){
  function warm(){
    var list=[].slice.call(document.querySelectorAll('img[loading="lazy"]')),i=0,busy=0;
    function next(){
      while(busy<3&&i<list.length){
        var im=list[i++]; if(im.complete&&im.naturalWidth)continue;
        busy++; im.loading='eager';
        var done=function(){busy--;next();};
        im.addEventListener('load',done,{once:true}); im.addEventListener('error',done,{once:true});
      }
    }
    next();
    if('IntersectionObserver' in window){
      var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){var v=e.target;if(v.preload!=='auto'){v.preload='auto';try{v.load();}catch(_){}}io.unobserve(v);}});},{rootMargin:'150% 0px'});
      document.querySelectorAll('video[preload="metadata"],video[preload="none"]').forEach(function(v){if(v.paused&&!v.currentTime)io.observe(v);});
    }
  }
  if(document.readyState==='complete')setTimeout(warm,200); else addEventListener('load',function(){setTimeout(warm,200);});
})();
