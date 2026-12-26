// Turns games.js into the page: contact badges, televisions, text panels and the last board. Knows nothing about 3D.
import { GAMES, ABOUT, CONTACTS } from './games.js'
import { quiet, turnSound } from './sound.js'

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

// discord, telegram, instagram, play, pause, loud, mute: Bootstrap Icons, MIT. gmail: Simple Icons, CC0. roport: drawn after their logo.
const ICONS = {
  discord: [16, '<path d="M13.545 2.907a13.2 13.2 0 0 0-3.257-1.011.05.05 0 0 0-.052.025c-.141.25-.297.577-.406.833a12.2 12.2 0 0 0-3.658 0 8 8 0 0 0-.412-.833.05.05 0 0 0-.052-.025c-1.125.194-2.22.534-3.257 1.011a.04.04 0 0 0-.021.018C.356 6.024-.213 9.047.066 12.032q.003.022.021.037a13.3 13.3 0 0 0 3.995 2.02.05.05 0 0 0 .056-.019q.463-.63.818-1.329a.05.05 0 0 0-.01-.059l-.018-.011a9 9 0 0 1-1.248-.595.05.05 0 0 1-.02-.066l.015-.019q.127-.095.248-.195a.05.05 0 0 1 .051-.007c2.619 1.196 5.454 1.196 8.041 0a.05.05 0 0 1 .053.007q.121.1.248.195a.05.05 0 0 1-.004.085 8 8 0 0 1-1.249.594.05.05 0 0 0-.03.03.05.05 0 0 0 .003.041c.24.465.515.909.817 1.329a.05.05 0 0 0 .056.019 13.2 13.2 0 0 0 4.001-2.02.05.05 0 0 0 .021-.037c.334-3.451-.559-6.449-2.366-9.106a.03.03 0 0 0-.02-.019m-8.198 7.307c-.789 0-1.438-.724-1.438-1.612s.637-1.613 1.438-1.613c.807 0 1.45.73 1.438 1.613 0 .888-.637 1.612-1.438 1.612m5.316 0c-.788 0-1.438-.724-1.438-1.612s.637-1.613 1.438-1.613c.807 0 1.451.73 1.438 1.613 0 .888-.631 1.612-1.438 1.612"/>'],
  telegram: [16, '<path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0M8.287 5.906q-1.168.486-4.666 2.01-.567.225-.595.442c-.03.243.275.339.69.47l.175.055c.408.133.958.288 1.243.294q.39.01.868-.32 3.269-2.206 3.374-2.23c.05-.012.12-.026.166.016s.042.12.037.141c-.03.129-1.227 1.241-1.846 1.817-.193.18-.33.307-.358.336a8 8 0 0 1-.188.186c-.38.366-.664.64.015 1.088.327.216.589.393.85.571.284.194.568.387.936.629q.14.092.27.187c.331.236.63.448.997.414.214-.02.435-.22.547-.82.265-1.417.786-4.486.906-5.751a1.4 1.4 0 0 0-.013-.315.34.34 0 0 0-.114-.217.53.53 0 0 0-.31-.093c-.3.005-.763.166-2.984 1.09"/>'],
  instagram: [16, '<path d="M8 0C5.829 0 5.556.01 4.703.048 3.85.088 3.269.222 2.76.42a3.9 3.9 0 0 0-1.417.923A3.9 3.9 0 0 0 .42 2.76C.222 3.268.087 3.85.048 4.7.01 5.555 0 5.827 0 8.001c0 2.172.01 2.444.048 3.297.04.852.174 1.433.372 1.942.205.526.478.972.923 1.417.444.445.89.719 1.416.923.51.198 1.09.333 1.942.372C5.555 15.99 5.827 16 8 16s2.444-.01 3.298-.048c.851-.04 1.434-.174 1.943-.372a3.9 3.9 0 0 0 1.416-.923c.445-.445.718-.891.923-1.417.197-.509.332-1.09.372-1.942C15.99 10.445 16 10.173 16 8s-.01-2.445-.048-3.299c-.04-.851-.175-1.433-.372-1.941a3.9 3.9 0 0 0-.923-1.417A3.9 3.9 0 0 0 13.24.42c-.51-.198-1.092-.333-1.943-.372C10.443.01 10.172 0 7.998 0zm-.717 1.442h.718c2.136 0 2.389.007 3.232.046.78.035 1.204.166 1.486.275.373.145.64.319.92.599s.453.546.598.92c.11.281.24.705.275 1.485.039.843.047 1.096.047 3.231s-.008 2.389-.047 3.232c-.035.78-.166 1.203-.275 1.485a2.5 2.5 0 0 1-.599.919c-.28.28-.546.453-.92.598-.28.11-.704.24-1.485.276-.843.038-1.096.047-3.232.047s-2.39-.009-3.233-.047c-.78-.036-1.203-.166-1.485-.276a2.5 2.5 0 0 1-.92-.598 2.5 2.5 0 0 1-.6-.92c-.109-.281-.24-.705-.275-1.485-.038-.843-.046-1.096-.046-3.233s.008-2.388.046-3.231c.036-.78.166-1.204.276-1.486.145-.373.319-.64.599-.92s.546-.453.92-.598c.282-.11.705-.24 1.485-.276.738-.034 1.024-.044 2.515-.045zm4.988 1.328a.96.96 0 1 0 0 1.92.96.96 0 0 0 0-1.92m-4.27 1.122a4.109 4.109 0 1 0 0 8.217 4.109 4.109 0 0 0 0-8.217m0 1.441a2.667 2.667 0 1 1 0 5.334 2.667 2.667 0 0 1 0-5.334"/>'],
  gmail: [24, '<path d="M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z"/>'],
  roport: [24, '<path d="M13.5 3.5H8A4.5 4.5 0 0 0 3.5 8v8A4.5 4.5 0 0 0 8 20.5h8a4.5 4.5 0 0 0 4.5-4.5v-5.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><rect x="17.8" y="2" width="4.6" height="4.6" rx="1.1"/>'],
  play: [16, '<path d="m11.596 8.697-6.363 3.692c-.54.313-1.233-.066-1.233-.697V4.308c0-.63.692-1.01 1.233-.696l6.363 3.692a.802.802 0 0 1 0 1.393"/>'],
  pause: [16, '<path d="M5.5 3.5A1.5 1.5 0 0 1 7 5v6a1.5 1.5 0 0 1-3 0V5a1.5 1.5 0 0 1 1.5-1.5m5 0A1.5 1.5 0 0 1 12 5v6a1.5 1.5 0 0 1-3 0V5a1.5 1.5 0 0 1 1.5-1.5"/>'],
  loud: [16, '<path d="M11.536 14.01A8.47 8.47 0 0 0 14.026 8a8.47 8.47 0 0 0-2.49-6.01l-.708.707A7.48 7.48 0 0 1 13.025 8c0 2.071-.84 3.946-2.197 5.303z"/><path d="M10.121 12.596A6.48 6.48 0 0 0 12.025 8a6.48 6.48 0 0 0-1.904-4.596l-.707.707A5.48 5.48 0 0 1 11.025 8a5.48 5.48 0 0 1-1.61 3.89z"/><path d="M8.707 11.182A4.5 4.5 0 0 0 10.025 8a4.5 4.5 0 0 0-1.318-3.182L8 5.525A3.5 3.5 0 0 1 9.025 8 3.5 3.5 0 0 1 8 10.475zM6.717 3.55A.5.5 0 0 1 7 4v8a.5.5 0 0 1-.812.39L3.825 10.5H1.5A.5.5 0 0 1 1 10V6a.5.5 0 0 1 .5-.5h2.325l2.363-1.89a.5.5 0 0 1 .529-.06"/>'],
  mute: [16, '<path d="M6.717 3.55A.5.5 0 0 1 7 4v8a.5.5 0 0 1-.812.39L3.825 10.5H1.5A.5.5 0 0 1 1 10V6a.5.5 0 0 1 .5-.5h2.325l2.363-1.89a.5.5 0 0 1 .529-.06m7.137 2.096a.5.5 0 0 1 0 .708L12.207 8l1.647 1.646a.5.5 0 0 1-.708.708L11.5 8.707l-1.646 1.647a.5.5 0 0 1-.708-.708L10.793 8 9.146 6.354a.5.5 0 1 1 .708-.708L11.5 7.293l1.646-1.647a.5.5 0 0 1 .708 0"/>'],
}
const icon = id => `<svg class="i-${id}" viewBox="0 0 ${ICONS[id][0]} ${ICONS[id][0]}" fill="currentColor" aria-hidden="true">${ICONS[id][1]}</svg>`

const badge = ({ id, name, value, url }) => {
  const text = `${name}: ${value}`, inside = `${icon(id)}<span class="tip" aria-hidden="true">${text}</span>`
  return url
    ? `<a class="badge ${id}" href="${url}" ${url.startsWith('mailto:') ? `data-contact="${id}"` : 'target="_blank" rel="noopener"'} aria-label="${text}">${inside}</a>`
    : `<button type="button" class="badge ${id}" data-contact="${id}" aria-label="Copy my ${name} name: ${value}">${inside}</button>`
}
const contacts = () => `<ul class="contacts">${CONTACTS.map(c => `<li>${badge(c)}</li>`).join('')}</ul>`

const tv = g => `
  <div class="shot tv" data-id="${g.id}">
    <div class="screen">
      <video src="assets/games/${g.id}.mp4" poster="assets/games/${g.id}-0.jpg" width="1280" height="720" muted loop playsinline preload="none" aria-label="Gameplay of ${g.name}"></video>
      <img alt="" width="1280" height="720" hidden>
    </div>
    <div class="bar">
      <button type="button" class="pp" aria-label="Play video">${icon('play')}${icon('pause')}</button>
      <input type="range" min="0" max="1000" value="0" step="any" aria-label="Position in the video" autocomplete="off">
      <span class="clock">0:00</span>
    </div>
    <div class="thumbs" role="group" aria-label="${g.name}: video and screenshots">${['Gameplay video', ...g.shots].map((s, i) => `
      <button type="button" aria-pressed="${!i}" aria-label="${s}"><img src="assets/games/${g.id}-${i}.jpg" alt="" width="160" height="90" loading="lazy">${i ? '' : icon('play')}</button>`).join('')}
    </div>
  </div>`

const room = g => `
<section id="${g.id}">
  <h2 class="name" translate="no">${g.name}</h2>${tv(g)}
  <div class="info">
    <p>${g.text}</p>
    <dl class="facts">${g.facts.map(([n, t]) => `<div><dt>${n}</dt><dd>${t}</dd></div>`).join('')}</dl>
    <a class="play" href="${g.url}" target="_blank" rel="noopener" aria-label="Play ${g.name} on Roblox">Play on Roblox</a>
  </div>
</section>`

const last = () => {
  const n = GAMES.length + 1, cols = n > 20 ? 6 : n > 12 ? 5 : n > 9 ? 4 : 3
  return `
<section id="games">
  <h2 class="name">Play them all</h2>
  <ul class="shot board" style="--cols:${cols};--rows:${Math.ceil(n / cols)}">${GAMES.map(g => `
    <li><a class="tile" href="${g.url}" target="_blank" rel="noopener"><img src="assets/icons/${g.id}.jpg" alt="" width="384" height="384"><span translate="no">${g.name}</span></a></li>`).join('')}
    <li><button type="button" class="tile yours" data-contact="discord"><b aria-hidden="true">Your game</b><span>Write to me</span></button></li>
  </ul>
  <div class="info about"><h2>${ABOUT.title}</h2>${ABOUT.text.map(t => `<p>${t}</p>`).join('')}${contacts()}</div>
</section>`
}

// ---- Toast and copying ----------------------------------------------------------------------------------------------
const toast = Object.assign(document.createElement('p'), { className: 'toast', role: 'status' })
let timer
export function say(text) {
  toast.textContent = text; toast.classList.add('on')
  clearTimeout(timer); timer = setTimeout(() => toast.classList.remove('on'), 2600)
}
async function copy(id) {
  const { name, value, url } = CONTACTS.find(c => c.id === id)
  try { await navigator.clipboard.writeText(value); say(url ? `Copied: ${value}` : `${name} name copied: ${value}`) }
  catch { say(`${name}: ${value}`) } // the browser refused the clipboard: at least show the name
}

// ---- Television -----------------------------------------------------------------------------------------------------
// A video plays while its set is on screen. A visitor who asked for less motion, or pressed pause, starts it by hand.
const sets = new Map()
const onScreen = new IntersectionObserver(list => list.forEach(({ target, isIntersecting }) => sets.get(target)(isIntersecting)), { threshold: .2 })

function television(el) {
  const [video, picture] = el.querySelector('.screen').children, button = el.querySelector('.pp'), seek = el.querySelector('input'), clock = el.querySelector('.clock')
  const thumbs = [...el.querySelectorAll('.thumbs button')]
  let shown = 0, visible = false, stopped = reduced, resume = false, target = null, ticking = false
  const time = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

  const draw = () => {
    const now = target ?? video.currentTime, all = video.duration || 0, part = all ? now / all : 0
    seek.value = part * 1000; seek.style.setProperty('--part', part)
    clock.textContent = all ? `${time(now)} / ${time(all)}` : '0:00'; seek.setAttribute('aria-valuetext', clock.textContent)
  }
  const follow = () => { draw(); ticking = !video.paused; if (ticking) setTimeout(follow, 100) } // ten times a second is plenty for a slider
  const state = () => { const on = !video.paused; el.classList.toggle('playing', on); button.setAttribute('aria-label', on ? 'Pause video' : 'Play video') }
  const run = () => { if (visible && !shown && !stopped) video.play().catch(() => {}) }

  function show(i) {
    shown = i; video.hidden = i > 0; picture.hidden = !i; el.classList.toggle('photo', i > 0)
    thumbs.forEach((b, k) => b.setAttribute('aria-pressed', k === i))
    if (i) { picture.src = `assets/games/${el.dataset.id}-${i}.jpg`; picture.alt = thumbs[i].getAttribute('aria-label'); video.pause() } else run()
  }
  function toggle() {
    stopped = !video.paused
    if (stopped) video.pause(); else run()
  }

  video.addEventListener('play', () => { state(); if (!ticking) follow() })
  video.addEventListener('pause', () => { state(); draw() })
  video.addEventListener('loadedmetadata', () => { if (target !== null) video.currentTime = target *= video.duration; draw() })
  video.addEventListener('seeked', () => { // while the handle moves only the newest position is asked for
    if (target !== null && Math.abs(video.currentTime - target) > .03) video.currentTime = target; else target = null
  })
  button.onclick = toggle
  el.querySelector('.screen').onclick = () => shown ? show((shown + 1) % thumbs.length) : toggle()
  thumbs.forEach((b, i) => b.onclick = () => { if (!i) stopped = false; show(i) })

  seek.addEventListener('input', () => {
    if (!video.paused) { resume = true; video.pause() }
    if (!video.duration) { target = seek.value / 1000; video.preload = 'auto'; return }
    target = seek.value / 1000 * video.duration
    if (!video.seeking) video.currentTime = target
    draw()
  })
  seek.addEventListener('change', () => { if (resume) { resume = false; run() } })
  seek.addEventListener('keydown', e => { // an arrow is a tenth of the video, the browser's own step is too small to see
    const way = { ArrowLeft: -100, ArrowDown: -100, ArrowRight: 100, ArrowUp: 100 }[e.key]; if (!way) return
    e.preventDefault(); seek.value = +seek.value + way; for (const type of ['input', 'change']) seek.dispatchEvent(new Event(type))
  })

  sets.set(video.parentNode, on => { visible = on; if (on) run(); else { video.pause(); stopped = reduced } })
  onScreen.observe(video.parentNode)
}

// ---- Page -----------------------------------------------------------------------------------------------------------
export function writePage(games) { // the games that have a room of their own
  document.querySelector('nav').innerHTML = contacts()
  document.querySelector('nav').insertAdjacentHTML('afterend', `<button type="button" class="sound" aria-label="Sound" aria-pressed="${!quiet}">${icon('loud')}${icon('mute')}</button>`)
  document.querySelector('.sound').onclick = e => { turnSound(); e.currentTarget.setAttribute('aria-pressed', !quiet) }
  document.querySelector('main').innerHTML = games.map(room).join('') + last()
  document.body.append(toast)
  document.querySelectorAll('.tv').forEach(television)
  document.querySelectorAll('[data-contact]').forEach(b => b.onclick = () => copy(b.dataset.contact))
}
// The next room's video starts loading while the visitor is still in this one.
export const preload = id => { const v = document.querySelector(`#${id} video`); if (v && v.preload === 'none') v.preload = 'auto' }
