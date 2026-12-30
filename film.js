'use strict'
/* The moving pictures and the films. A picture plays by itself without sound; one tap plays its film in the same place, from the first second, with sound.
   <script src="film.js" data-media="media/">                 where the films lie: KEY.mp4, KEY.vtt
   <button data-film="KEY" data-ratio="9/16">…<span class="reel" data-reel data-last><img></span>…</button>
   data-at="12.5" starts later (chapters), data-in="ID" plays in another picture, data-words="no" has no subtitles. A button without a picture opens one under itself. */
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)]
const media = document.currentScript.dataset.media, root = document.documentElement
const calm = matchMedia('(prefers-reduced-motion:reduce)')
const lean = calm.matches || !!navigator.connection?.saveData // no films by themselves

/* ---------- silent films in the pictures: each plays when it is reached; its end melts into its first picture and it plays again ---------- */
let live = null // the one film with sound
const busy = () => live && !live.v.paused // the others stand still while somebody speaks
const onScreen = new Set()
const rest = r => { $('.loop', r)?.remove(); $('img', r).src = r.dataset.last }
const roll = r => {
  const v = $('.loop', r)
  if (!v || v.ended || busy()) return
  v.play().catch(e => e.name === 'NotAllowedError' && rest(r))
  setTimeout(() => { if (!v.played.length && onScreen.has(r)) $('img', r).src = r.dataset.last }, 5000) // a slow line: the last picture tells the story until the film comes
}
const soon = new IntersectionObserver(list => list.forEach(({ target: r, isIntersecting }) => {
  if (!isIntersecting) return
  soon.unobserve(r)
  if (lean) return rest(r)
  const v = document.createElement('video')
  v.className = 'loop'
  v.muted = v.playsInline = true
  v.preload = 'auto'
  v.tabIndex = -1
  v.setAttribute('aria-hidden', 'true')
  const under = $('img', r), first = under.src
  v.onplaying = () => { if (v.again) return; v.classList.add('on'); setTimeout(() => { if (under.src !== first) under.src = first }, 700) }
  const fade = r.closest('.room,.pick,.two') ? 900 : 350 // a scene melts slowly; two faces over each other look wrong, so a person passes quickly
  v.style.setProperty('--fade', fade + 'ms')
  const again = () => { // the first picture waits under the film
    v.classList.remove('on')
    setTimeout(() => { v.pause(); v.currentTime = v.again = 0; if (onScreen.has(r)) roll(r) }, fade)
  }
  v.ontimeupdate = v.onended = () => { if (!v.again && (v.ended || fade < 900 && v.duration - v.currentTime < .4)) v.again = setTimeout(again, fade < 900 ? 0 : 1200) } // a scene stands a moment on its last picture, a person never freezes in the middle of a word
  v.src = r.dataset.reel
  r.append(v)
  if (onScreen.has(r)) roll(r)
}), { rootMargin: '70% 0px' })
const here = new IntersectionObserver(list => list.forEach(({ target: r, isIntersecting }) => {
  if (isIntersecting) { onScreen.add(r); return roll(r) }
  onScreen.delete(r)
  $('.loop', r)?.pause()
}), { threshold: .5 })
const reels = $$('[data-reel]')
const load = () => { if (scrollY) { removeEventListener('scroll', load); reels.forEach(r => { $('img', r).loading = 'eager'; soon.observe(r) }) } } // the light pictures first, then the films: no scene stands empty on a slow line
reels.forEach(r => here.observe(r))
soon.observe(reels[0]) // the others wait for the first scroll: the first film has the line for itself
addEventListener('scroll', load, { passive: true })
load()

/* ---------- the films ---------- */
const clock = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`.replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d])
let words = true // subtitles stay as the visitor left them
let stood = false // a card that opens under its row is off the screen until the page has followed it
const away = new IntersectionObserver(([e]) => { if (e.isIntersecting) stood = true; else if (stood) live?.v.pause() }, { threshold: .15 }) // passed by: nobody speaks from off the screen
function grow(box, was) { // the picture grows, it does not jump
  const now = box.getBoundingClientRect(), px = n => Math.round(n) + 'px'
  if (!calm.matches && Math.abs(now.height - was.height) + Math.abs(now.width - was.width) > 2) box.animate([{ width: px(was.width), height: px(was.height) }, { width: px(now.width), height: px(now.height) }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' })
}
const frame = host => host.matches('.pick,.made') ? $('.reel', host) : host // the box that gives the film its size
const card = host => host.closest('.tale,.both') || host

function stand({ host, bar }) { // the whole film and its bar stand on the screen
  const top = frame(host).getBoundingClientRect().top, high = bar.getBoundingClientRect().bottom - top
  scrollTo({ top: scrollY + top - Math.max(8, (innerHeight - high) / 2), behavior: calm.matches ? 'auto' : 'smooth' })
}

function shut(slow) {
  if (!live) return
  const { host, v, bar, mark } = live, was = frame(host).getBoundingClientRect()
  live = null
  away.disconnect()
  v.pause(); v.removeAttribute('src'); v.replaceChildren(); v.load(); v.remove()
  bar.remove(); mark.remove()
  host.classList.remove('open', 'air', 'wait', 'halt', 'done'); card(host).classList.remove('open')
  root.classList.remove('watching')
  $$('[aria-pressed][data-in]').forEach(b => b.setAttribute('aria-pressed', false))
  if (host.matches('.made')) host.remove()
  else if (slow) { grow(frame(host), was); if (host.getBoundingClientRect().top < 0) host.scrollIntoView({ block: 'nearest' }) }
  onScreen.forEach(roll)
}

function play(b) {
  const key = b.dataset.film, at = +b.dataset.at || 0
  let host = b.dataset.in ? document.getElementById(b.dataset.in) : b.matches('.made') || $('.reel', b) ? b : null
  if (!host && b.nextElementSibling?.matches('.made')) host = b.nextElementSibling
  if (!host && !b.matches('button')) return play($(`button[data-film="${key}"]`))
  if (live && live.host === host && live.key === key && live.at === at) { // the same film again: wait, go on, or once more from the start
    if (b !== host) { live.v.currentTime = at; live.over = 0; stand(live) } // its question or its line in a list always starts it anew
    else if (!live.v.paused) return live.v.pause()
    if (live.over) live.v.currentTime = live.over = 0
    if (live.v.error) live.v.load()
    return live.v.play().catch(() => {})
  }
  const top = b.getBoundingClientRect().top
  shut()
  if (!host) { // a line of a list: its film opens right under it
    host = document.createElement('button')
    Object.assign(host, { type: 'button', className: 'made', innerHTML: '<span class="reel"></span>' })
    Object.assign(host.dataset, { film: key, at })
    b.after(host)
  }
  scrollBy(0, b.getBoundingClientRect().top - top) // the film that closed above must not move this one
  const from = $(`[data-film="${key}"][data-ratio]`)?.dataset.ratio || '9/16', r = $('.reel', host), box = frame(host), was = box.getBoundingClientRect()
  const v = document.createElement('video'), mark = document.createElement('span'), bar = document.createElement('div')
  v.className = 'film'; v.playsInline = true; v.preload = 'auto'
  mark.className = 'play mark'; mark.innerHTML = '<svg aria-hidden="true"><use href="#i-play"/></svg><b></b>'
  bar.className = 'f-bar'
  bar.innerHTML = '<p class="f-line"></p><div class="f-row"><button type="button" class="f-x" aria-label="بستن فیلم"><svg aria-hidden="true"><use href="#i-close"/></svg></button><input type="range" dir="ltr" min="0" max="1000" value="0" aria-label="جای فیلم"><time></time><button type="button" class="f-cc">زیرنویس</button></div>'
  const line = $('.f-line', bar), range = $('input', bar), cc = $('.f-cc', bar), me = live = { host, key, at, v, bar, mark, over: 0 }
  const say = (state, text) => { host.classList.remove('wait', 'halt', 'done'); if (state) { host.classList.add(state); $('b', mark).textContent = text } }
  let show = () => { line.textContent = '' }
  if ($(`[data-film="${key}"][data-words=no]`)) cc.hidden = line.hidden = true
  else {
    const t = document.createElement('track')
    Object.assign(t, { kind: 'subtitles', srclang: 'fa', label: 'فارسی', src: `${media}${key}.vtt` })
    v.append(t)
    t.track.mode = 'hidden'
    show = () => { if (!me.over) line.textContent = words ? [...t.track.activeCues || []].map(c => c.text).join(' ') : '' }
    t.track.oncuechange = show
    cc.setAttribute('aria-pressed', words)
    cc.onclick = () => { words = !words; cc.setAttribute('aria-pressed', words); show() }
  }
  v.onplaying = () => { host.classList.add('air'); say() }
  v.onplay = () => { $$('.loop').forEach(l => l.pause()); root.classList.add('watching'); show() }
  v.onwaiting = () => { if (!v.paused) say('wait', 'داره میاد…') }
  v.onpause = () => { if (live !== me || v.ended) return; say('halt', v.played.length ? 'ادامه' : 'با صدا ببین'); root.classList.remove('watching') }
  v.onended = () => { // the silent picture comes back; the sources of this film are one tap away
    me.over = 1; host.classList.remove('air'); say('done', 'دوباره، با صدا'); root.classList.remove('watching')
    line.innerHTML = $(`[data-src="${key}"]`) ? '<a href="#sources">منبع‌های این فیلم</a>' : ''
    onScreen.forEach(roll)
  }
  v.onerror = () => { if (live === me) { line.hidden = false; say('halt', 'دوباره بزن'); line.textContent = 'فیلم باز نشد. اینترنتت رو چک کن.' } }
  v.ontimeupdate = () => { if (!v.duration) return; const p = v.currentTime / v.duration; if (!range.matches(':active')) range.value = p * 1000; range.style.setProperty('--p', p * 100 + '%'); $('time', bar).textContent = clock(Math.ceil(v.duration - v.currentTime)) }
  range.oninput = () => { if (v.duration) { v.currentTime = Math.min(range.value / 1000 * v.duration, v.duration - .1); range.style.setProperty('--p', range.value / 10 + '%'); if (me.over) { me.over = 0; v.play().catch(() => {}) } } }
  $('.f-x', bar).onclick = () => { shut(true); b.focus({ preventScroll: true }) }
  if (at) v.onloadedmetadata = () => { v.currentTime = at }
  v.src = `${media}${key}.mp4`
  r.append(v, mark)
  host.after(bar)
  host.style.setProperty('--r', from)
  host.classList.add('open'); card(host).classList.add('open')
  if (b.dataset.in) $$(`[aria-pressed][data-in="${b.dataset.in}"]`).forEach(x => x.setAttribute('aria-pressed', x === b))
  say('wait', 'داره میاد…')
  v.play().catch(e => { if (e.name === 'NotAllowedError') say('halt', 'با صدا ببین') }) // opened by an address: the first tap brings the sound
  stand(me)
  grow(box, was)
  stood = false
  away.observe(r)
}
document.addEventListener('click', e => { const b = e.target.closest('[data-film]'); if (b) play(b) })
document.addEventListener('visibilitychange', () => { if (document.hidden) live?.v.pause(); else onScreen.forEach(roll) }) // another app: silence; back again: the pictures move
document.addEventListener('play', e => { if (!e.target.muted) $$('video,audio').forEach(m => { if (m !== e.target && !m.muted) m.pause() }) }, true) // one sound at a time

/* an address like …/#film-KEY stands on that film */
function filmHere() {
  const b = location.hash.startsWith('#film-') && $(`button[data-film="${CSS.escape(location.hash.slice(6))}"]`)
  if (!b) return false
  for (let p = b; p; p = p.parentElement) { if (p.tagName === 'DETAILS') p.open = true; if (p.hidden) p.hidden = false }
  play(b)
  return true
}
