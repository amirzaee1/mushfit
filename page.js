'use strict';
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

/* ---------- the glass arrow: there is more below ---------- */
$('.next').addEventListener('click', () => $('#people').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }));

/* ---------- before and after: one kind at a time ---------- */
$$('[data-show]').forEach(b => b.addEventListener('click', () => {
  $$('[data-show]').forEach(x => x.setAttribute('aria-pressed', x === b));
  $$('[data-set]').forEach(x => x.hidden = x.dataset.set !== b.dataset.show);
}));

/* ---------- one day with it: the clock turns, the table changes ---------- */
const HOURS = [8, 13, 16], dial = $('#dial'), foods = $$('.sky img'), says = $$('.hours p'), marks = $$('[data-hour]');
let hour = 8, at = 0, turning, tour;
function hands() {
  const a = (h, r) => [100 + r * Math.sin(h * Math.PI / 6), 100 - r * Math.cos(h * Math.PI / 6)].map(n => n.toFixed(1)), end = Math.max(8.01, hour);
  $('#h-hand').setAttribute('transform', `rotate(${hour % 12 * 30} 100 100)`);
  $('#m-hand').setAttribute('transform', `rotate(${hour % 1 * 360} 100 100)`);
  $('#arc').setAttribute('d', `M${a(8, 84)}A84 84 0 ${end - 8 > 6 ? 1 : 0} 1 ${a(end, 84)}`); // the part of the day that has passed
}
function scene(i) {
  at = i;
  [foods, says, marks].forEach(l => l.forEach((e, k) => e.classList.toggle('on', k === i)));
  marks.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
}
function turn(i) {
  cancelAnimationFrame(turning); scene(i);
  const from = hour, to = HOURS[i], long = calm.matches ? 1 : 500 + 130 * Math.abs(to - from); let start;
  const step = t => { start ??= t; const k = Math.min(1, (t - start) / long); hour = from + (to - from) * (k < .5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2); hands(); if (k < 1) turning = requestAnimationFrame(step) };
  turning = requestAnimationFrame(step);
}
const mine = i => { clearInterval(tour); tour = 0; watch.disconnect(); turn(i) }; // a hand on the clock: it stops going by itself
marks.forEach((b, i) => b.addEventListener('click', () => mine(i)));
let grip = null; // a finger that moves sideways turns the hands; up and down stays the page's own
dial.addEventListener('pointerdown', e => { grip = { x: e.clientX, hour, moved: false }; dial.setPointerCapture(e.pointerId) });
dial.addEventListener('pointermove', e => {
  if (!grip || !grip.moved && Math.abs(e.clientX - grip.x) < 8) return;
  if (!grip.moved) { grip.moved = true; clearInterval(tour); watch.disconnect(); cancelAnimationFrame(turning) }
  hour = Math.min(16, Math.max(8, grip.hour + (e.clientX - grip.x) / 22)); hands();
  const i = HOURS.reduce((b, h, k) => Math.abs(h - hour) < Math.abs(HOURS[b] - hour) ? k : b, 0); if (i !== at) scene(i);
});
const drop = () => { if (grip?.moved) turn(at); setTimeout(() => { grip = null }) };
dial.addEventListener('pointerup', drop); dial.addEventListener('pointercancel', drop);
dial.addEventListener('click', () => { if (!grip?.moved) mine((at + 1) % 3) });
const watch = new IntersectionObserver(([e]) => { clearInterval(tour); if (e.isIntersecting && !calm.matches) tour = setInterval(() => busy() || turn((at + 1) % 3), 4200) }, { threshold: .6 });
watch.observe(dial.parentElement); hands();

/* ---------- photo ---------- */
const photo = $('#photo');
let back = null, leaving = false; // Back pressed twice quickly must not leave the page
const leave = () => { if (!history.state?.photo) { if (photo.open) photo.close() } else if (!leaving) { leaving = true; history.back() } };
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
  if (filmHere()) return;
  const el = id && document.getElementById(id); if (!el) return;
  for (let p = el; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true;
  el.scrollIntoView({ block: 'start' });
}
addEventListener('popstate', () => { leaving = false; if (!history.state?.photo && photo.open) photo.close() });
addEventListener('hashchange', land);
land();

/* ---------- purchase bar: only while no other purchase button is on screen ---------- */
const seen = new Set(), dock = $('#dock');
const eye = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)); dock.hidden = seen.size > 0 });
$$('.room .buy').forEach(e => eye.observe(e));
