'use strict';
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const tastes = {
  banana: { name: 'موز', shop: 'https://nafislife.com/products/21907' },
  dill: { name: 'شوید', shop: 'https://nafislife.com/products/22113' },
};

/* ---------- one choice, everywhere ---------- */
function pick(t, say) {
  if (!tastes[t]) return;
  document.body.dataset.taste = t;
  $$('[data-name]').forEach(e => e.textContent = tastes[t].name);
  $$('[data-buy]').forEach(a => a.href = tastes[t].shop);
  $$('[data-pick]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pick === t));
  $(`input[name=taste][value=${t}]`).checked = true;
  try { sessionStorage.taste = t } catch {}
  if (say) $('#told').textContent = `طعم ${tastes[t].name} انتخاب شد.`;
}
let kept; try { kept = sessionStorage.taste } catch {}
pick(tastes[kept] ? kept : 'banana');
$$('input[name=taste]').forEach(i => i.addEventListener('change', () => pick(i.value)));
$$('[data-pick]').forEach(b => b.addEventListener('click', () => pick(b.dataset.pick, true)));

/* ---------- one sound at a time ---------- */
document.addEventListener('play', e => { if (!e.target.muted) $$('video,audio').forEach(m => { if (m !== e.target && !m.muted) m.pause() }) }, true);

/* ---------- the glass arrow: there is more below ---------- */
$('.next').addEventListener('click', () => $('#people').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }));

/* ---------- silent films in the pictures: each plays when it is reached; its end melts into its first picture and it plays again ---------- */
const lean = matchMedia('(prefers-reduced-motion:reduce)').matches || !!navigator.connection?.saveData; // no films by themselves
const onScreen = new Set();
const rest = r => { $('video', r)?.remove(); $('img', r).src = r.dataset.last };
const roll = r => {
  const v = $('video', r);
  if (!v || v.ended) return;
  v.play().catch(e => e.name === 'NotAllowedError' && rest(r));
  setTimeout(() => { if (!v.played.length && onScreen.has(r)) $('img', r).src = r.dataset.last }, 5000); // a slow line: the last picture tells the story until the film comes
};
const soon = new IntersectionObserver(list => list.forEach(({ target: r, isIntersecting }) => {
  if (!isIntersecting) return;
  soon.unobserve(r);
  if (lean) return rest(r);
  const v = document.createElement('video');
  v.muted = v.playsInline = true; v.preload = 'auto'; v.tabIndex = -1; v.setAttribute('aria-hidden', 'true');
  const under = $('img', r), first = under.src;
  v.onplaying = () => { if (v.again) return; v.classList.add('on'); setTimeout(() => { if (under.src !== first) under.src = first }, 700) };
  const fade = r.closest('.room,.pick') ? 900 : 350; // a scene melts slowly; two faces over each other look wrong, so a person passes quickly
  v.style.setProperty('--fade', fade + 'ms');
  const again = () => { // the first picture waits under the film
    v.classList.remove('on');
    setTimeout(() => { v.pause(); v.currentTime = v.again = 0; if (onScreen.has(r) && !player.open) roll(r) }, fade);
  };
  v.ontimeupdate = v.onended = () => { if (!v.again && (v.ended || fade < 900 && v.duration - v.currentTime < .4)) v.again = setTimeout(again, fade < 900 ? 0 : 1200) }; // a scene stands a moment on its last picture, a person never freezes in the middle of a word
  v.src = r.dataset.reel; r.append(v);
  if (onScreen.has(r)) roll(r);
}), { rootMargin: '70% 0px' });
const here = new IntersectionObserver(list => list.forEach(({ target: r, isIntersecting }) => {
  if (isIntersecting) { onScreen.add(r); return roll(r) }
  onScreen.delete(r); $('video', r)?.pause();
}), { threshold: .5 });
const reels = $$('[data-reel]');
const load = () => { if (scrollY) { removeEventListener('scroll', load); reels.forEach(r => { $('img', r).loading = 'eager'; soon.observe(r) }) } } // the light pictures first, then the films: no scene stands empty on a slow line
reels.forEach(r => here.observe(r));
soon.observe(reels[0]); // the others wait for the first scroll: the first film has the line for itself
addEventListener('scroll', load, { passive: true }); load();
document.addEventListener('visibilitychange', () => document.hidden || player.open || onScreen.forEach(roll)); // back from another app: the pictures move again

/* ---------- films ---------- */
const films = {
  what: ['توی قوطی چیه؟', 1], fiber: ['فیبر و سیری', 1], how: ['موز یا شوید؟', 1], customer: ['تجربهٔ یک مشتری', 1],
  difference: ['فرق موز و شوید', 1], oats: ['جو دوسر با ماشفیت موز'], serving: ['با چی بخوریمش؟'], gluten: ['گلوتن داره؟'],
};
const player = $('#player'), film = $('#film'), line = $('#p-text'), cc = $('#p-cc'), end = $('#p-end');
const sheet = $('#sheet');
let back = null, words = true, now;
const showWords = () => {
  const t = film.textTracks[0], c = t && t.activeCues && t.activeCues[0];
  line.textContent = words && c ? c.text.replace(/<[^>]+>/g, '') : '';
};
function openFilm(key, at = 0, push = true) {
  if (!films[key]) return;
  const [name, text] = films[key];
  back = document.activeElement; now = key; sheet.hidden = true;
  const own = !!$(`[data-src="${key}"]`); // these open on their own title and have their own sources
  $('#film-name').textContent = name; $('#film-name').classList.toggle('unseen', own); $('#p-src').hidden = !own;
  end.hidden = true; line.textContent = ''; line.hidden = cc.hidden = !text;
  film.replaceChildren(); film.src = `media/${key}.mp4`;
  if (text) {
    const t = document.createElement('track');
    Object.assign(t, { kind: 'subtitles', srclang: 'fa', label: 'فارسی', src: `media/${key}.vtt`, default: true });
    film.append(t); t.track.mode = 'hidden'; t.track.addEventListener('cuechange', showWords);
  }
  if (at) film.addEventListener('loadedmetadata', () => film.currentTime = at, { once: true });
  if (push) history.pushState({ film: key }, '', `#film-${key}`);
  if (!player.open) player.showModal();
  onScreen.forEach(r => $('video', r)?.pause());
  film.play().catch(() => {});
}
function shut(d) { if (d.open) d.close() }
player.addEventListener('close', () => { film.pause(); film.removeAttribute('src'); film.replaceChildren(); film.load(); onScreen.forEach(roll); back?.focus?.({ preventScroll: true }); if (history.state?.film) leave() }); // the browser closes it by itself on a repeated Back or Escape
let leaving = false; // Back pressed twice quickly must not leave the page
const leave = () => { if (!history.state?.film && !history.state?.photo) [player, photo].forEach(shut); else if (!leaving) { leaving = true; history.back() } };
$('#p-close').addEventListener('click', leave);
player.addEventListener('cancel', e => { e.preventDefault(); sheet.hidden ? leave() : fold() });
film.addEventListener('ended', () => { if (document.fullscreenElement) document.exitFullscreen(); line.textContent = ''; end.hidden = false });
film.addEventListener('play', () => end.hidden = true);
film.addEventListener('error', () => { if (film.getAttribute('src')) { line.hidden = false; line.textContent = 'فیلم باز نشد. اینترنتت رو چک کن و دوباره بزن.' } });
cc.addEventListener('click', () => { words = !words; cc.setAttribute('aria-pressed', words); showWords() });
/* sources and warnings open over the film, which waits */
let going = false;
function fold() { sheet.hidden = true; if (going) film.play().catch(() => {}) }
$('#sheet-close').addEventListener('click', fold);
$$('[data-sheet]').forEach(b => b.addEventListener('click', () => {
  going = !film.paused; film.pause();
  const copy = (b.dataset.sheet === 'src' ? $(`[data-src="${now}"]`) : document.getElementById(b.dataset.sheet)).cloneNode(true);
  copy.removeAttribute('id');
  $('#sheet-in').replaceChildren(copy); sheet.hidden = false; sheet.scrollTop = 0; $('#sheet-close').focus({ preventScroll: true });
}));
$('#p-again').addEventListener('click', () => { film.currentTime = 0; film.play().catch(() => {}) });
$$('[data-film]').forEach(b => b.addEventListener('click', () => openFilm(b.dataset.film, +b.dataset.at || 0)));

/* ---------- photo ---------- */
const photo = $('#photo');
$$('[data-zoom]').forEach(b => b.addEventListener('click', () => {
  back = b; const img = $('img', photo); img.src = b.dataset.zoom; img.alt = $('img', b).alt;
  history.pushState({ photo: 1 }, ''); photo.showModal();
}));
$('#photo-close').addEventListener('click', leave);
photo.addEventListener('cancel', e => { e.preventDefault(); leave() });
photo.addEventListener('close', () => { back?.focus?.({ preventScroll: true }); if (history.state?.photo) leave() });
const pan = $('.pan', photo), pic = $('img', pan), size = big => { pic.classList.toggle('big', big); $('p', photo).textContent = big ? 'با انگشت جابه‌جاش کن' : 'بزن روی عکس، بزرگ می‌شه' };
pic.addEventListener('click', e => { const r = pic.getBoundingClientRect(), x = (e.clientX - r.x) / r.width, y = (e.clientY - r.y) / r.height; size(!pic.classList.contains('big')); pan.scrollTo(x * pan.scrollWidth - pan.clientWidth / 2, y * pan.scrollHeight - pan.clientHeight / 2) });
photo.addEventListener('close', () => size(false));

/* ---------- sound only ---------- */
const bar = $('#bar'), voice = $('audio', bar), voices = { guide: 'هر سه فیلم، فقط صدا' };
$$('[data-sound]').forEach(b => b.addEventListener('click', () => {
  $('#voice-name').textContent = voices[b.dataset.sound]; voice.src = `media/${b.dataset.sound}.mp3`; bar.hidden = false; back = b; voice.play().catch(() => {});
}));
$('#voice-close').addEventListener('click', () => { voice.pause(); voice.removeAttribute('src'); voice.load(); bar.hidden = true; back?.focus?.({ preventScroll: true }) });

/* ---------- links that point inside closed sections, and the phone's back button ---------- */
function land() {
  const id = decodeURIComponent(location.hash.slice(1));
  if (id.startsWith('film-')) return openFilm(id.slice(5), 0, false);
  const el = id && document.getElementById(id); if (!el) return;
  for (let p = el; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true;
  el.scrollIntoView({ block: 'start' });
}
addEventListener('popstate', () => { leaving = false; if (!history.state?.film) shut(player); if (!history.state?.photo) shut(photo); if (location.hash) land() });
addEventListener('hashchange', land);
if (location.hash.startsWith('#film-')) { const h = location.hash; history.replaceState(null, '', location.pathname + location.search); openFilm(h.slice(6)) } else land();

/* ---------- purchase bar: only while no other purchase button is on screen ---------- */
const seen = new Set(), dock = $('#dock');
const eye = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)); dock.hidden = seen.size > 0 });
$$('.room .buy').forEach(e => eye.observe(e));
