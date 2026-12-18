(() => {
'use strict';
/* ====== НАСТРОЙКА ======
   FORM_ENDPOINT — URL опубликованного Google Apps Script Web App (оканчивается на /exec). */
const FORM_ENDPOINT = 'https://script.google.com/macros/s/AKfycbxzV-3qivMjBMSCccjcZ0AO_Xax-ziGyzKdav0O0fgGzEtPPxCIYGMdVTvlTP4dQGuQ/exec';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const stages = { desk: $('#desk'), mob: $('#mob') };
const active = () => getComputedStyle(stages.desk).display !== 'none' ? stages.desk : stages.mob;

/* ---------- масштабирование макета под ширину окна ---------- */
function fit() {
  const vw = document.documentElement.clientWidth;
  for (const st of Object.values(stages)) st.style.setProperty('--k', vw / +st.dataset.w);
  popFit();
}
function setDy(st, dy) {
  st.style.setProperty('--dy', dy + 'px');
  $('.after', st).style.transform = dy ? `translateY(${dy}px)` : '';
  $('.qm', st).style.transform = dy ? `translateY(${dy * 0.5}px)` : '';
}

/* ---------- появление при прокрутке ---------- */
const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => {
  es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
}, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 }) : null;
$$('.rv').forEach(el => io ? io.observe(el) : el.classList.add('in'));

/* ---------- навигация ---------- */
function goto(name, focusForm) {
  const el = $(`[data-anc="${name}"]`, active());
  if (!el) return;
  const y = el.getBoundingClientRect().top + window.scrollY;
  window.scrollTo({ top: y, behavior: 'smooth' });
  if (focusForm) setTimeout(() => { const i = $('.fin', active()); i && i.focus({ preventScroll: true }); }, 900);
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"], [data-act]');
  if (!a) return;
  const act = a.dataset.act;
  if (act === 'pop') { e.preventDefault(); openPop(); return; }
  if (act === 'menu') { e.preventDefault(); toggleMenu(true); return; }
  if (act === 'submit') { e.preventDefault(); submit(); return; }
  if (act === 'go-shifts') { e.preventDefault(); goto('shifts'); return; }
  const href = a.getAttribute('href') || '';
  if (href.length > 1 && href[0] === '#') {
    e.preventDefault();
    if (a.hasAttribute('data-close')) toggleMenu(false);
    if (a.classList.contains('mgo')) closePop();
    goto(href.slice(1), href === '#form');
  } else if (href === '#') { e.preventDefault(); }
});

/* ---------- меню (мобильная версия) ---------- */
const menu = $('#menu');
menu.hidden = false;
function toggleMenu(on) {
  menu.classList.toggle('open', on);
  document.body.style.overflow = on ? 'hidden' : '';
  if (on) $('.mx', menu).focus();
}
$('.mx', menu).addEventListener('click', () => toggleMenu(false));

/* ---------- попап смены (десктоп) ---------- */
const pop = $('#pop');
pop.hidden = false;
function popFit() {
  const box = $('.mbox', pop), w = +box.dataset.w, h = +box.dataset.h;
  const ps = Math.min(1, (window.innerWidth - 24) / w, (window.innerHeight - 24) / h);
  pop.style.setProperty('--ps', ps);
  box.style.width = w * ps + 'px'; box.style.height = h * ps + 'px';
}
function openPop() {
  pop.classList.add('open'); document.body.style.overflow = 'hidden';
  $('.mclose', pop).focus();
}
function closePop() { pop.classList.remove('open'); document.body.style.overflow = ''; }
pop.addEventListener('click', (e) => { if (e.target === pop) closePop(); });
$('.mclose', pop).addEventListener('click', closePop);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closePop(); toggleMenu(false); } });

/* ---------- FAQ ---------- */
function faqInit(st) {
  const items = $$('.fi', st);
  items.forEach(it => {
    const rowH = +it.dataset.h;
    it.style.setProperty('--hh', rowH + 'px');
    $('.pn', it).style.height = rowH + 'px';
    $('.fh', it).addEventListener('click', () => {
      const wasOpen = it.classList.contains('open');
      items.forEach(o => { o.classList.remove('open'); $('.fh', o).setAttribute('aria-expanded', 'false'); $('.pn', o).style.height = o.dataset.h + 'px'; o.style.transform = ''; });
      if (wasOpen) { setDy(st, 0); return; }
      it.classList.add('open'); $('.fh', it).setAttribute('aria-expanded', 'true');
      const hd = +it.dataset.hd, pb = +it.dataset.pb;
      const hi = hd + $('.an p', it).offsetHeight + pb;
      $('.pn', it).style.height = hi + 'px';
      const dy = hi - rowH;
      items.forEach((o, j) => { if (j > items.indexOf(it)) o.style.transform = `translateY(${dy}px)`; });
      setDy(st, dy);
    });
  });
}

/* ---------- слайдер отзывов ---------- */
const ARR = { desk: [[70, 6281, 77, 65], [1135, 6281, 77, 65]], mob: [[9, 7113, 56, 48], [329, 7113, 56, 48]] };
function rvInit(key) {
  const st = stages[key], rv = $('.rvs', st), slides = $$('.slide', rv), n = slides.length;
  const go = (dir) => {
    const cur = slides.findIndex(s => s.classList.contains('on'));
    const nx = (cur + dir + n) % n;
    rv.classList.toggle('back', dir < 0);
    slides[cur].classList.remove('on'); slides[cur].classList.add('out');
    slides[nx].classList.remove('out'); slides[nx].classList.add('on');
    setTimeout(() => slides[cur].classList.remove('out'), 650);
  };
  const top = $('.top', st);
  ARR[key].forEach((r, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'arr ' + (i ? 'r' : 'l');
    b.setAttribute('aria-label', i ? 'Следующие отзывы' : 'Предыдущие отзывы');
    b.style.cssText = `left:${r[0]}px;top:${r[1]}px;width:${r[2]}px;height:${r[3]}px`;
    b.addEventListener('click', () => go(i ? 1 : -1));
    top.appendChild(b);
  });
  let sx = null;
  rv.parentNode.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  rv.parentNode.addEventListener('touchend', e => {
    if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
  });
}

/* ---------- форма ---------- */
function fmtPhone(v) {
  let d = v.replace(/\D/g, '');
  if (v.trim().startsWith('+7') || d[0] === '7' || d[0] === '8') d = d.slice(1);
  if (d[0] === '8') d = d.slice(1);
  d = d.slice(0, 10);
  let o = '+7';
  if (d.length) o += ' (' + d.slice(0, 3);
  if (d.length >= 3) o += ')';
  if (d.length > 3) o += ' ' + d.slice(3, 6);
  if (d.length > 6) o += '-' + d.slice(6, 8);
  if (d.length > 8) o += '-' + d.slice(8, 10);
  return d.length ? o : '';
}
function formInit(st) {
  const f = $('.fm', st), ph = $('[name=phone]', f), nm = $('[name=name]', f);
  ph.addEventListener('input', () => { ph.value = fmtPhone(ph.value); });
  [nm, ph].forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }));
  [nm, ph].forEach(i => i.addEventListener('input', () => i.classList.remove('err')));
}
let sending = false;
function sendApplicationToAppsScript(name, phone) {
  return new Promise((resolve, reject) => {
    const requestId = 'tm_' + Date.now() + '_' + Math.random().toString(36).slice(2, 10);
    const frameName = 'tm_form_frame_' + requestId;
    const iframe = document.createElement('iframe');
    iframe.name = frameName;
    iframe.title = 'Отправка заявки';
    iframe.hidden = true;

    const form = document.createElement('form');
    form.method = 'POST';
    form.action = FORM_ENDPOINT;
    form.target = frameName;
    form.hidden = true;

    const fields = { name, phone, requestId };
    Object.keys(fields).forEach(key => {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = key;
      input.value = fields[key];
      form.appendChild(input);
    });

    let finished = false;
    const cleanup = () => {
      window.removeEventListener('message', onMessage);
      clearTimeout(timer);
      form.remove();
      iframe.remove();
    };
    const finish = (error) => {
      if (finished) return;
      finished = true;
      cleanup();
      error ? reject(error) : resolve();
    };
    const onMessage = (event) => {
      const data = event.data;
      if (!data || data.type !== 'tm-form-result' || data.requestId !== requestId) return;
      if (data.ok) finish();
      else finish(new Error(data.error || 'telegram_send_failed'));
    };
    const timer = setTimeout(() => finish(new Error('form_request_timeout')), 25000);

    window.addEventListener('message', onMessage);
    document.body.appendChild(iframe);
    document.body.appendChild(form);
    form.submit();
  });
}
async function submit() {
  const st = active(), f = $('.fm', st), nm = $('[name=name]', f), ph = $('[name=phone]', f);
  const name = nm.value.trim(), digits = ph.value.replace(/\D/g, '');
  const bad = [];
  if (name.length < 2) bad.push(nm);
  if (digits.length !== 11) bad.push(ph);
  if (bad.length) {
    bad.forEach(i => { i.classList.remove('err'); void i.offsetWidth; i.classList.add('err'); });
    bad[0].focus({ preventScroll: true }); return;
  }
  if (sending) return; sending = true;
  const t = $('.thanks', f);
  const btn = $('[data-act=submit]', st);
  const btnSurface = btn && btn.closest('.s');
  t.textContent = 'Отправляем заявку…';
  f.classList.add('sending');
  if (btnSurface) btnSurface.style.pointerEvents = 'none';
  [nm, ph].forEach(i => i.disabled = true);
  try {
    if (!FORM_ENDPOINT || FORM_ENDPOINT.indexOf('ВСТАВЬТЕ_URL_') === 0) {
      throw new Error('form_backend_not_configured');
    }
    await sendApplicationToAppsScript(name, '+' + digits);
    t.textContent = 'Заявка отправлена! Мы свяжемся с вами';
    f.classList.remove('sending');
    f.classList.add('done');
    if (btnSurface) { btnSurface.style.transition = 'opacity .3s'; btnSurface.style.opacity = 0; }
  } catch (err) {
    f.classList.remove('sending');
    t.textContent = '';
    if (btnSurface) btnSurface.style.pointerEvents = '';
    [nm, ph].forEach(i => i.disabled = false);
    console.error('Ошибка отправки заявки:', err);
    const reason = err && err.message ? err.message : 'unknown_error';
    alert('Не удалось отправить заявку: ' + reason + (err && err.detail ? ' — ' + err.detail : '') + '. Позвоните нам: +7 (927) 038-42-22');
  } finally { sending = false; }
}


/* ---------- фото смены ---------- */
const PH_ALT = [
  'Постер зимней смены «НАСЛЕДНИКИ. Трон» с датами 3–9 января',
  'Дети в карнавальных костюмах танцуют в зале на смене',
  'Улыбающаяся девочка в зимней куртке показывает заснеженную варежку',
  'Три девушки со снежками вечером на зимней смене'
];
function photosInit(key) {
  const st = stages[key], dir = key === 'desk' ? 'd' : 'm';
  const main = $('.ph-main', st), mimg = $('img', main), thumbs = $$('.pth', st);
  let order = [0, 1, 2, 3]; // order[0] — главное фото, order[1..3] — миниатюры
  const src = (p, slot) => `img/${dir}/ph${p}_${slot}.webp`;
  [0, 1, 2, 3].forEach(p => ['main', 't0', 't1', 't2'].forEach(sl => { const i = new Image(); i.src = src(p, sl); }));
  mimg.alt = PH_ALT[0];
  thumbs.forEach((t, i) => { $('img', t).alt = PH_ALT[i + 1]; });
  let busy = false;
  function render(anim) {
    const apply = () => {
      mimg.src = src(order[0], 'main'); mimg.alt = PH_ALT[order[0]];
      thumbs.forEach((t, i) => { const im = $('img', t); im.src = src(order[i + 1], 't' + i); im.alt = PH_ALT[order[i + 1]]; t.setAttribute('aria-label', 'Показать фото: ' + PH_ALT[order[i + 1]]); });
    };
    if (!anim) { apply(); return; }
    busy = true; main.classList.add('swap'); thumbs.forEach(t => t.classList.add('swap'));
    setTimeout(() => { apply(); main.classList.remove('swap'); thumbs.forEach(t => t.classList.remove('swap')); setTimeout(() => { busy = false; }, 350); }, 300);
  }
  thumbs.forEach((t, i) => t.addEventListener('click', () => {
    if (busy) return;
    const a = order[0]; order[0] = order[i + 1]; order[i + 1] = a; render(true);
  }));
  $$('.parr', st).forEach(b => b.addEventListener('click', () => {
    if (busy) return;
    if (+b.dataset.d > 0) order = [order[1], order[2], order[3], order[0]];
    else order = [order[3], order[0], order[1], order[2]];
    render(true);
  }));
  let sx = null;
  main.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  main.addEventListener('touchend', e => { if (sx === null || busy) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 40) { order = dx < 0 ? [order[1], order[2], order[3], order[0]] : [order[3], order[0], order[1], order[2]]; render(true); } });
  render(false);
}

['desk', 'mob'].forEach(k => { faqInit(stages[k]); rvInit(k); formInit(stages[k]); photosInit(k); });
fit();
window.addEventListener('resize', fit);
window.addEventListener('orientationchange', fit);
})();
