// The ride: rooms on the rails one behind another, a camera that moves with the scroll, and the page's own panels
// (televisions, texts, the board) hanging in that world. One unit is U pixels at the distance D of a hanging panel.
import * as THREE from 'three'
import { GAMES } from './games.js'
import { preload, reduced, writePage } from './page.js'
import { makeRenderer, model, roomLight, warm } from './stage.js'
import { DOOR, box, clamp, ease, lerp, lib, mesh, paint, put, round, smooth } from './kit.js'
import { Bulbs } from './bulbs.js'
import { Poke, Sparks, game, hover, leave, pointer } from './toys.js'
import { head, wheel } from './facade.js'
import { LAST, ROOMS } from './rooms.js'
import { play } from './sound.js'

const $ = q => document.querySelector(q), PARTY = ['#ffc53d', '#ff4d5e', '#4df0d6', '#8fe85c', '#7cc6ff', '#ff8cc6']
const shown = GAMES.filter(g => ROOMS[g.id]), LOOKS = [...shown.map(g => ROOMS[g.id]), LAST], N = shown.length
const MODELS = ['duck', 'ant', 'spaceman', 'Giant1', 'Walker', 'Tomb', 'DeadTree', 'Mushroom', 'Stump', 'grow_TownHall_1', 'grow_TownHall_3', 'grow_TownHall_5', 'grow_Pine_1', 'grow_Oak_1', 'grow_House_1', 'grow_Cloud_1', 'grow_Knight', 'car_Bulldog', 'car_Frog', 'car_Banana', 'car_Ufo', 'car_Crab']
const FOV = 40, TAN = Math.tan(FOV * Math.PI / 360), D = 3.92 / TAN, EYE = 3.4, ZERO = -1.5, TOP = 10.6, NIGHT = '#07131f'
const PHONE = matchMedia('(max-aspect-ratio: 11/10)'), hintSign = $('.hint'), tagSign = $('.tag'), ruler = $('.tall'), pitch = $('.pitch')

writePage(shown)
const sections = [...document.querySelectorAll('section')].map(s => ['name', 'shot', 'info'].map(c => s.querySelector('.' + c)))

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, .1, 160)
scene.background = new THREE.Color(NIGHT); scene.fog = new THREE.Fog(NIGHT, 18, 50)
let renderer, W, H, U, F, L, width, phone, world, outside, front, spin, rooms, stops, keys, bulbs, sparks, cart, duck, signs, ends, posters, icons

// ---- Building --------------------------------------------------------------------------------------------------------
function poster(lines, [ground, ink]) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1000; c.height = 840
  g.fillStyle = ground; g.fillRect(0, 0, 1000, 840); g.strokeStyle = ink; g.lineWidth = 14; g.strokeRect(34, 34, 932, 772)
  g.fillStyle = ink; g.textAlign = 'center'; g.font = '100px Bungee, sans-serif'
  const size = lines.map(l => Math.min(300, 83000 / g.measureText(l).width)), air = 46 * (lines.length - 1), sum = a => a.reduce((x, y) => x + y * .72, 0)
  const k = Math.min(1, 500 / (sum(size) + air)), all = sum(size) * k + air; let y = 335 - all / 2
  lines.forEach((l, i) => { g.font = `${size[i] * k}px Bungee, sans-serif`; y += size[i] * k * .72; g.fillText(l, 500, y); y += 46 })
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}
function doorway(parent, k, z) { // two leaves with the poster of the game behind them
  const holder = new THREE.Group(), { w, h } = DOOR; holder.position.z = z; parent.add(holder)
  const leaves = [-1, 1].map(s => {
    const hinge = new THREE.Group(), g = new THREE.PlaneGeometry(w / 2, h), uv = g.attributes.uv
    for (let i = 0; i < 4; i++) uv.setX(i, uv.getX(i) / 2 + (s < 0 ? 0 : .5))
    hinge.position.set(s * w / 2, 0, -.1)
    hinge.add(mesh(g, new THREE.MeshStandardMaterial({ map: posters[k], emissiveMap: posters[k], emissive: '#fff', emissiveIntensity: .42, roughness: .6 }), -s * w / 4, h / 2, .07), box(w / 2, h, .1, '#2a1a12', -s * w / 4, h / 2, 0))
    holder.add(hinge); return hinge
  })
  { const a = w / 2 + .28; bulbs.row(holder, [[-a, 0], [-a, h + .28], [a, h + .28], [a, 0]], .43, .12, 'chase', LOOKS[k].c) }
  return { holder, leaves, a: 0, v: 0 }
}
function wall(k) {
  const path = p => p.map(([x, y]) => new THREE.Vector2(x, y)), x = width / 2, o = DOOR.w / 2
  const s = new THREE.Shape(path([[-x, 0], [x, 0], [x, TOP], [-x, TOP]])); s.holes.push(new THREE.Path(path([[-o, 0], [-o, DOOR.h], [o, DOOR.h], [o, 0]])))
  return mesh(new THREE.ExtrudeGeometry(s, { depth: .4, bevelEnabled: false }), LOOKS[k].wall, 0, 0, -L - .8)
}
const flat = (w, h, c, roughness = .85) => { const m = mesh(new THREE.PlaneGeometry(w, h), paint(c, roughness)); m.castShadow = false; return m }
const thing = o => { o.castShadow = o.receiveShadow = false; return o }

// The panels of a room and the free space between them.
function panels(G, k) {
  const [name, shot, info] = sections[k], side = k % 2 ? 1 : -1, { c, wash } = LOOKS[k]
  const w = shot.offsetWidth; name.style.setProperty('--fit', 1); name.style.setProperty('--fit', Math.min(1, (w - .6 * U) / name.offsetWidth)) // a long name gets smaller letters: its sign is never wider than the television
  const h = shot.offsetHeight, nw = name.offsetWidth, nh = name.offsetHeight, iw = info.offsetWidth, ih = info.offsetHeight
  const edge = phone ? .16 : .24, padX = phone ? .16 : .36, padY = phone ? .22 : .38, foot = phone ? .34 : .62, yaw = phone ? 0 : -side * .13, cy = phone ? H * .66 : H * .5
  // A turned panel comes nearer with its outer edge: both are placed so that this edge stays on the screen, and cx is the
  // middle of the free view between them. o: from the middle to the centre of a panel, inner: to its inner edge, in pixels.
  const place = (half, turn, room) => { const s = Math.sin(turn), c = Math.cos(turn), o = room * (D - .5 - half * s) / F - half * c; return { o: o * U, inner: F * (o - half * c) / (D + half * s) } }
  let cx = W / 2, a, b; for (let i = 0; i < 24; i++) {
    const left = cx - W * .016, right = W * .984 - cx
    a = place(w / U / 2 + edge, .13, side < 0 ? left : right); b = place(iw / U / 2 + padX, .104, side < 0 ? right : left); if (phone) break
    cx += -side * (b.inner - a.inner) / 2
  }
  const gx = phone ? cx : cx + side * a.o, ix = phone ? cx : cx - side * b.o
  const low = cy + (EYE - .72) * U, air = (phone ? .42 : .58) * U // nothing hangs lower than .72 above the floor
  const top = phone ? H * .045 : Math.max(H * .035, (low - edge * U - h - air - nh) * .55), gy = top + nh + air + h / 2
  const iy = phone ? H * .05 + padY * U + ih / 2 : clamp(gy, H * .03 + padY * U + ih / 2, low - foot * U - ih / 2), second = phone ? D + .8 : 0
  const hang = (el, x, y, far, turn, kind) => {
    const g = new THREE.Group(); g.position.set((x - cx) / U, EYE - (y - cy) / U, ZERO - D - far); g.rotation.y = reduced ? 0 : turn; G.add(g)
    signs.push({ el, g, k, kind, y: g.position.y }); return g
  }
  const tv = hang(shot, gx, gy, 0, yaw, 'shot'), sign = hang(name, phone ? W / 2 : gx - (w - nw) / 2 + .3 * U, top + nh / 2, 0, yaw, 'name'), text = hang(info, ix, iy, second, yaw * -.8, 'info')

  // the set: a hole through which the page shows, a dark body and a frame of bulbs on all four sides
  const sw = w / U, sh = h / U, red = paint('#c41c1c', .45), cream = paint('#ffe9bf', .55), X = sw / 2 + edge / 2, Y = sh / 2 + edge / 2
  tv.add(thing(mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ color: 0, opacity: 0, blending: THREE.NoBlending, fog: false, toneMapped: false }))))
  tv.add(round(sw + edge * 2 + .14, sh + edge * 2 + .14, .5, .16, paint('#11151d', .5), 0, 0, -.32))
  for (const q of [-1, 1]) tv.add(box(sw + edge * 2, edge, .4, red, 0, q * Y, 0), box(edge, sh, .4, red, q * X, 0, 0), box(.05, 6, .05, '#20262c', q * sw * .36, sh / 2 + 3.2, -.62))
  bulbs.row(tv, [[-X, -Y], [-X, Y], [X, Y], [X, -Y], [-X, -Y]], phone ? .27 : .36, .23, 'chase', '#ffc65c', phone ? .05 : .07)
  sign.add(round(nw / U + .5, nh / U + .3, .3, .08, red, 0, 0, -.2), round(nw / U + .62, nh / U + .42, .2, .08, cream, 0, 0, -.3))

  const bw = iw / U + padX * 2, bh = ih / U + padY + foot, by = (padY - foot) / 2, line = new THREE.MeshBasicMaterial({ color: c })
  text.add(round(bw, bh, .24, .1, new THREE.MeshBasicMaterial({ color: '#0a0e15' }), 0, by, -.16))
  for (const q of [-1, 1]) text.add(mesh(new THREE.BoxGeometry(bw + .06, .05, .2), line, 0, by + q * bh / 2, -.1), mesh(new THREE.BoxGeometry(.05, bh, .2), line, q * bw / 2, by, -.1), box(.05, 6, .05, '#20262c', q * bw * .4, by + bh / 2 + 3, -.16))

  const at = ZERO - D - second - 8, free = phone ? W * .4 : (a.inner + b.inner) / 2
  const cone = thing(mesh(new THREE.CylinderGeometry(.35, 3.1, 10.4, 40, 1, true), new THREE.MeshBasicMaterial({ color: wash, transparent: true, opacity: .12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, vertexColors: true, fog: false }), 0, 5.2, at))
  const p = cone.geometry.attributes.position; cone.geometry.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: p.count * 3 }, (_, i) => p.getY(Math.floor(i / 3)) > 0 ? 1 : 0), 3)); G.add(cone)
  return { cx, cy, side, second, at, free, wide: clamp(free * (D + 8) / F, 1.5, 4.2) }
}

function build() {
  W = document.documentElement.clientWidth; H = ruler.offsetHeight || innerHeight; phone = PHONE.matches; U = H / 7.84; F = H / 2 / TAN; width = Math.max(22, W / U * 1.4); L = phone ? D * 2 + 18 : D + 17
  renderer.setSize(W, H); sections.flat().forEach(e => e.classList.add('on'))
  if (world) { scene.remove(world); world.traverse(o => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose() }) }
  leave(); world = new THREE.Group(); scene.add(world); bulbs = new Bulbs(); sparks = new Sparks(); world.add(sparks.mesh); signs = []; rooms = []; stops = []
  const burst = z => (p, colors, options) => sparks.burst({ x: p.x, y: p.y, z: p.z + z }, colors, reduced ? { ...options, n: 8 } : options)

  // the cart with the author's duck
  const red = paint('#d3201f', .35), cream = paint('#ffe9bf', .5), dark = paint('#20262c', .45, .3); cart = new THREE.Group(); world.add(cart)
  cart.add(round(1.75, .62, 2.5, .2, red, 0, .62, 0), round(1.86, .14, 2.62, .07, cream, 0, .9, 0), round(1.6, .62, .3, .14, red, 0, 1.05, 1.1), round(1.68, .12, .36, .06, cream, 0, 1.36, 1.1), round(1.5, .3, .3, .14, dark, 0, .45, -1.3))
  for (const x of [-.72, .72]) for (const z of [-.75, .75]) cart.add(mesh(new THREE.CylinderGeometry(.26, .26, .14, 20).rotateZ(Math.PI / 2), dark, x, .3, z))
  const rider = new Poke(put('duck', 1.95), { r: .7, y: 1, high: 1, voice: () => play('quack', { rate: 1.1 + Math.random() * .14 }), tap() { const p = duck.getWorldPosition(new THREE.Vector3()); sparks.burst({ x: p.x, y: p.y + 1.6, z: p.z }, ['#ffffff', '#ffc21a', '#ff7d14'], { n: 16, speed: 5, up: 5 }) } })
  duck = new THREE.Group(); duck.add(rider.o); duck.rider = rider; duck.position.set(0, .72, -.05); cart.add(duck); cart.scale.setScalar(.88)

  // the front of the park
  outside = new THREE.Group(); world.add(outside)
  const gate = doorway(outside, 0, 0), place = burst(0)
  front = head(outside, { phone, bulbs, night: NIGHT, burst: place, knock() { gate.v += 15 } })
  const nav = $('nav'), under = e => e.offsetTop + e.offsetHeight + 10
  const fit = px => Math.max((front.top + (phone ? 1.2 : 1.7)) / (2 * TAN * (1 - px / H)), (front.width + 1.6) / (2 * TAN * W / H))
  let sky = phone ? under(pitch) : 24, far = fit(sky); if (!phone && W / 2 - front.width / 2 * F / far < nav.offsetLeft + nav.offsetWidth + 24) far = fit(sky = under(nav))
  const tall = 2 * TAN * far, spare = tall * (1 - sky / H) - front.top, low = phone ? spare * .82 : Math.max(1.5, spare * .8)
  spin = null
  if (!phone) {
    const z = -12, half = TAN * (far - z) * W / H, r = clamp(Math.min((half - front.half * (far - z) / far - .8) / 2.4, ((front.roof - EYE) * (far - z) / far + EYE) / 2.55), 3, 7) // beside the head and below the letters
    spin = wheel(outside, { x: half - r * 1.22 - .4, z, r, bulbs, tag, visit: g => rideTo(shown.includes(g) ? shown.indexOf(g) : N), cabins: Array.from({ length: Math.max(10, GAMES.length) }, (_, i) => GAMES[i % GAMES.length]).map(g => ({ game: g, picture: icons[g.id], color: ROOMS[g.id]?.c ?? '#ffc53d' })) })
    tagSign.style.setProperty('--wheel', `${r * F / (far - z)}px`)
  }
  const door = (o, k) => ({ o, r: 2.2, y: 2.1, tap: () => rideTo(k) })
  outside.room = {
    z: 0, middle: 0, free: W, toys: [...front.toys, rider, door(gate.holder, 0), ...(spin ? [spin] : [])], hint: spin ? [spin.o, 0] : front.chin, say: spin ? 'Spin the wheel' : 'Tap the duck',
    ground: { over(p) { bulbs.hand = p.point }, tap(p) { const q = p.ray.at(p.ray.origin.z * 1.5 / -p.ray.direction.z, new THREE.Vector3()); if (q.y > 1) play('pop', { rate: .6 + Math.random() * .15 }), place(q, [PARTY[Math.floor(Math.random() * 6)], '#fff3d6', PARTY[Math.floor(Math.random() * 6)]], { n: 60, speed: 13, up: 2, gravity: 6, size: .26, life: 1.7 }) } },
  }

  LOOKS.forEach((look, k) => {
    const G = new THREE.Group(), shell = new THREE.Group(), z = -L / 2, floor = flat(width, L, look.floor, .5), roof = flat(width, L, look.wall); G.position.z = -k * L; world.add(G)
    floor.rotation.x = -Math.PI / 2; floor.position.z = z; roof.rotation.x = Math.PI / 2; roof.position.set(0, TOP, z); shell.add(floor, roof)
    for (const q of [-1, 1]) { const s = flat(L, TOP, look.wall); s.rotation.y = q * -Math.PI / 2; s.position.set(q * width / 2, TOP / 2, z); shell.add(s) }
    G.add(shell); if (!k) { const strip = flat(front.half * 1.9, L, look.floor, .5); strip.rotation.x = -Math.PI / 2; strip.position.set(0, .004, z); G.add(strip) }
    if (k < N) G.add(wall(k + 1)); else { const end = flat(width, TOP, look.wall); end.position.set(0, TOP / 2, -L); G.add(end) }
    const p = panels(G, k), room = { ...p, k, G, shell, roof, z: -k * L, middle: p.at, back: -L + .4, front: p.at + 3.9, half: width / 2 - .9, top: 10, width, bulbs, burst: burst(-k * L), still: reduced, say: look.hint, played: rooms[k]?.played }
    room.door = k ? doorway(rooms[k - 1].G, k, -L) : gate
    const dressed = look.dress(G, room); Object.assign(room, dressed, { toys: [...dressed.toys, rider] }); if (k) rooms[k - 1].toys.push(door(room.door.holder, k)); rooms.push(room)
  })

  // the timetable: where the camera is at every scroll position
  const go = phone ? 1.15 : 1.3, rest = phone ? .42 : .75; let s = 0
  keys = [{ s: 0, z: far, cx: W / 2, cy: H - (EYE + low) / tall * H, look: 0 }]
  rooms.forEach((r, k) => {
    const z = r.z + ZERO, add = (z, stay, look = r.side) => keys.push({ s: s += stay ? rest : keys.at(-1).z - z > D * 1.3 ? go : .7, z, cx: r.cx, cy: r.cy, look })
    add(z); stops.push(s + .06); add(z - .5, true); if (phone) { add(z - r.second, false, 0); add(z - r.second - .5, true, 0) }
  })
  ends = keys.at(-1).z; document.body.style.height = `${(s + 1) * H}px`

  // the rails and the lit line between them
  const from = 14, to = ends - 13, long = from - to, n = Math.floor(long / .95), steel = paint('#aab4bd', .28, .85), m = new THREE.Matrix4(), glow = new THREE.Group()
  for (const x of [-.72, .72]) world.add(box(.1, .14, long, steel, x, .16, (from + to) / 2))
  const ties = new THREE.InstancedMesh(new THREE.BoxGeometry(2.1, .1, .3), paint('#5a3d2a', .9), n); for (let i = 0; i < n; i++) ties.setMatrixAt(i, m.setPosition(0, .05, from - i * .95))
  ties.receiveShadow = true; ties.frustumCulled = false; world.add(ties, glow, mesh(new THREE.BoxGeometry(.09, .05, long), new THREE.MeshBasicMaterial({ color: '#c97a12' }), 0, .12, (from + to) / 2))
  for (let i = 0; i < n; i++) bulbs.add(glow, 0, .17, from - i * .95 - .47, 'line', i, '#ffb43a', .06)

  bulbs.hang(world, phone ? 1.2 : 1.5); now = null; rigs.forEach(r => { r.k = null }); signs.forEach(o => o.el.classList.remove('on'))
}

// ---- Light: one rig for the room we are in, one for the room behind the next door ------------------------------------
const rigs = [0, 1].map(() => {
  const spot = new THREE.SpotLight('#fff', 0, 0, .42, .7, 0), wash = new THREE.PointLight('#fff', 0, 40, 1.25)
  spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -.0006; spot.shadow.normalBias = .04; Object.assign(spot.shadow.camera, { near: 2, far: 40 })
  scene.add(spot, spot.target, wash); return { spot, wash, k: null }
})
const follow = new THREE.PointLight('#ffe6c4', 15, 8, 1.4), beam = new THREE.SpotLight('#ffe2b0', 5, 26, .5, .8, .55); scene.add(follow, beam, beam.target)
function light(rig, k, dt) {
  const { spot, wash } = rig, room = rooms[k]
  if (rig.k !== k) {
    rig.k = k
    if (k < 0) { spot.color.set('#fff4e6'); spot.intensity = 2.7; spot.angle = .5; spot.position.set(-11, 5, 19); spot.target.position.set(0, 5.6, 0); wash.color.set('#ffa860'); wash.intensity = 26; wash.position.set(6, 1.2, 8) }
    else {
      const z = room.z + room.at, last = k === N
      spot.color.set(last ? '#ffe3b0' : '#fff2dc'); spot.intensity = last ? 5 : 4.4; spot.angle = last ? .3 : .5; spot.position.set(0, 10.2, z + 9); spot.target.position.set(0, 1, z - 1)
      wash.color.set(LOOKS[k].wash); wash.intensity = last ? 30 : 42; wash.position.set(last ? 0 : room.side * 1.2, last ? 1.6 : 6.4, z + (last ? 5 : 3.5))
    }
  }
  if (room?.light) { const { x, y, z } = room.light, e = ease(7, dt), p = spot.target.position; p.set(lerp(p.x, x, e), lerp(p.y, y, e), room.z + z) }
  spot.target.updateMatrixWorld()
}

// ---- Riding ----------------------------------------------------------------------------------------------------------
let now = null, time = 0, before = 0, pace = 0, trip = null, here = null, calmFor = 0, tagged = false, hintWide = 0
const between = (a, b, t) => ({ z: lerp(a.z, b.z, t), cx: lerp(a.cx, b.cx, t), cy: lerp(a.cy, b.cy, t), look: lerp(a.look, b.look, t) })
function timetable(s) {
  let i = 0; while (i < keys.length - 2 && keys[i + 1].s <= s) i++
  const a = keys[i], b = keys[i + 1], t = clamp((s - a.s) / (b.s - a.s))
  return reduced ? { ...(t > .5 ? b : a) } : between(a, b, a.z - b.z > 2 ? smooth(t) : t)
}
// The page scrolls by itself to a room until the visitor takes over.
function rideTo(k, done) {
  if (reduced) { scrollTo(0, stops[k] * H); return done && setTimeout(done, 100) }
  const from = scrollY, to = stops[k] * H, all = clamp(Math.abs(to - from) / H * 420, 1100, 5200)
  requestAnimationFrame(began => { trip = t => { const f = clamp((t - began) / all); scrollTo(0, lerp(from, to, f < .5 ? 2 * f * f : 1 - 2 * (1 - f) ** 2)); if (f === 1) { trip = null; if (done) setTimeout(done, 400) } } })
}
for (const type of ['wheel', 'touchstart', 'keydown', 'mousedown']) addEventListener(type, () => { trip = null }, { passive: true })

const v = new THREE.Vector3(), MV = new THREE.Matrix4(), n5 = x => x.toFixed(5)
const pin = (el, shift = 0, limit = W) => { v.project(camera); el.style.transform = `translate(${clamp((v.x + 1) / 2 * W, now.cx - limit, now.cx + limit).toFixed(1)}px,${Math.min(H - 58, (1 - v.y) / 2 * H + shift).toFixed(1)}px) translate(-50%,0)` }
function tag(text, at) { text = text.replace(/([,:]) | (?=\[)/, '$1\n'); tagged = true; if (tagSign.textContent !== text) tagSign.textContent = text; v.copy(at); pin(tagSign) }
function hangOn(o, cx, cy) { // CSS follows the same camera as WebGL
  const e = MV.multiplyMatrices(camera.matrixWorldInverse, o.g.matrixWorld).elements
  const css = `translate(${n5(cx)}px,${n5(cy)}px) perspective(${n5(F)}px) matrix3d(${n5(e[0])},${n5(-e[1])},${n5(e[2])},0,${n5(-e[4])},${n5(e[5])},${n5(-e[6])},0,${n5(e[8])},${n5(-e[9])},${n5(e[10])},0,${n5(e[12] * U)},${n5(-e[13] * U)},${n5(e[14] * U + F)},1) translate(-50%,-50%)`
  if (css !== o.css) o.el.style.transform = o.css = css
}

function frame(t0) {
  requestAnimationFrame(frame)
  if (t0 - before < 9.5) return // a 144 or 165 Hz screen gets every second picture: as smooth to the eye, half the work
  const real = (t0 - before) / 1000, dt = clamp(real, .001, .05); before = t0; time += dt; trip?.(t0); quality(real)
  const goal = timetable(clamp(scrollY / H, 0, keys.at(-1).s)), old = now?.z ?? goal.z
  now = !now || reduced ? goal : between(now, goal, ease(7, dt)); pace = lerp(pace, clamp((old - now.z) / dt / 14, -1, 1), ease(6, dt))
  const { z, cx, cy, look } = now, first = keys[0], start = clamp((first.z - z) / (first.z - keys[1].z)), k = z > 0 ? -1 : Math.min(N, Math.floor(-z / L)), room = rooms[k] ?? outside.room
  camera.aspect = W / H; camera.updateProjectionMatrix(); camera.projectionMatrix.elements[8] = 1 - 2 * cx / W; camera.projectionMatrix.elements[9] = 2 * cy / H - 1; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  camera.position.set(0, EYE + (reduced ? 0 : Math.sin(z * 2.6) * .025 * Math.abs(pace)), z); camera.updateMatrixWorld()
  scene.fog.near = lerp(60, 17, smooth(start, .3, .9)); scene.fog.far = lerp(150, D + 34, smooth(start, .3, .9))
  if (k !== here) { here = k; leave(); bulbs.hand = null; Object.assign(game, { camera, room, w: W, h: H, focal: F, played() { room.played = true } }); if (shown[k + 1]) preload(shown[k + 1].id) }

  // the cart runs ahead and never rolls back, the duck looks at what is being shown and at the pointer
  const wait = phone ? 3.4 : 4.1, ahead = phone ? 10.4 : 11.5, way = wait - keys[1].z + ahead, cz = start < 1 ? wait - way * start ** ((first.z - keys[1].z) / way) : z - ahead, nose = cz - 1.35, speed = pace * -14, mx = pointer.x / W * 2 - 1, my = pointer.y / H * 2 - 1
  cart.position.set(0, .06 + (reduced ? 0 : Math.abs(Math.sin(cz * 3.3)) * .03 * Math.abs(pace)), cz); cart.rotation.z = reduced ? 0 : Math.sin(cz * 2.1) * .018 * Math.abs(pace)
  const turned = smooth(start, .02, .3), bow = smooth(ends + 7 - z, 0, 5)
  duck.rotation.y = lerp(duck.rotation.y, lerp(lerp(.32 + mx * .5, Math.PI - mx * .45, turned) - look * 1.6 * (k < 0 ? 0 : 1), .42 + mx * .5, bow), ease(6, dt)); duck.rider.step(dt)
  const star = rooms[N].star, hop = reduced ? 0 : Math.abs(Math.sin(time * 3)) * .05 * (1 - Math.min(1, Math.abs(pace) * 5)) // at the last stop it leaves the cart for the stage
  duck.position.set(0, lerp(.72, (star.y - cart.position.y) / .88, bow) + Math.sin(bow * Math.PI) * 3 + hop, lerp(-.05, (rooms[N].z + star.z - cz) / .88, bow)); duck.scale.setScalar(1 + bow * .3)
  follow.position.set(-look * 1.2, 3.9, cz + 2.6); beam.position.set(0, 1.5, cz - 1); beam.target.position.set(0, 1.9, cz - 12); beam.target.updateMatrixWorld()

  // doors burst open when the cart runs into them
  for (const r of rooms) {
    const d = r.door, want = nose < r.z + .35 ? 1.95 : 0
    if (reduced) d.a = want; else for (let i = 0; i < 4; i++) { const h = dt / 4; d.v += ((want - d.a) * 70 - d.v * 8) * h; d.a += d.v * h; if (d.a < 0) { d.a = 0; d.v *= -.3 } }
    d.leaves[0].rotation.y = d.a; d.leaves[1].rotation.y = -d.a
  }
  const open = i => rooms[i]?.door.a > .02
  outside.visible = k < 0; front.behind.visible = z > 3; rooms[0].shell.visible = k >= 0 || z < front.half / (TAN * W / H); rooms[0].roof.visible = z < 5 // nothing of the room shows over the gate
  hover(); tagged = false; const t = reduced ? 0 : time
  if (k < 0) { pitch.style.opacity = 1 - smooth(start, .1, .35); front.tick(dt, clamp(mx, -1, 1), clamp(my * -1, -1, 1), reduced); spin?.tick(dt, reduced) }
  rooms.forEach((r, i) => { r.G.visible = i === k || i === k + 1 && open(i); if (r.G.visible) r.tick(nose - r.z, t, dt, speed) }); sparks.step(dt)
  light(rigs[0], k, dt); if (k < N) light(rigs[1], k + 1, dt); rigs[1].spot.visible = rigs[1].wash.visible = k < N && open(k + 1)

  // panels: on a phone a passed one is hoisted up like stage scenery
  for (const o of signs) {
    const dist = z - o.g.position.z - rooms[o.k].z, shot = o.kind === 'shot'
    if (phone) o.g.position.y = o.y + smooth(D * .93 - dist, 0, D * .5) * 5.5 + (o.kind === 'info' ? smooth(dist - D - 3, 0, 6) * 7 : 0)
    const seen = shot ? 1 : o.kind === 'info' && phone ? smooth(D + 6 - dist, 0, 4) : smooth(D + 1.5 - dist, 0, 1.2), on = dist > .8 && seen > .02 && (o.k === k || shot && rooms[o.k].G.visible)
    if (on !== o.on) o.el.classList.toggle('on', o.on = on)
    if (on) { o.g.updateWorldMatrix(true, false); hangOn(o, cx, cy); if (!shot) o.el.style.opacity = seen }
  }
  // a short sign shows what can be played with, until it has been
  calmFor = Math.abs(pace) < .03 && !trip ? calmFor + dt : 0
  const invite = calmFor > 1.1 && !room.played && !tagged && (k < 0 || room.toys.length > 0); hintSign.classList.toggle('on', invite); tagSign.classList.toggle('on', tagged)
  if (invite) { if (hintSign.textContent !== room.say) { hintSign.textContent = room.say; hintWide = hintSign.offsetWidth / 2 + 8 } const [o, up, x, depth] = room.hint; if (x === undefined) { o.getWorldPosition(v); v.y += up } else v.set(x, up, depth + room.z); pin(hintSign, 37, Math.max(0, room.free - hintWide)) } // between the panels, never over them

  bulbs.update(time, reduced, bulbs.hand); renderer.render(scene, camera)
}

// Slow graphics get fewer pixels, but only while that really makes the frames shorter.
let ratio = Math.min(devicePixelRatio, 1.5), sum = 0, count = 0, was = null
function quality(real) {
  if (document.hidden || real > .25 || ratio <= .75) return
  sum += real; if (++count < 90) return
  const mean = sum / count; sum = count = 0
  if (was && mean > was.mean * .9) { ratio = was.ratio; renderer.setPixelRatio(ratio); ratio = 0; return } // no gain: put it back and stop trying
  if (mean < .021) { was = null; return }
  was = { mean, ratio }; ratio = Math.max(.75, ratio - .3); renderer.setPixelRatio(ratio)
}

// ---- Start -----------------------------------------------------------------------------------------------------------
async function begin() {
  renderer = makeRenderer($('#ride')); renderer.setPixelRatio(ratio); roomLight(renderer, scene, .13); scene.add(new THREE.HemisphereLight('#9fc4ff', '#2a1c14', .5))
  let done = 0; const step = x => { $('.load').style.setProperty('--p', ++done / (MODELS.length + GAMES.length + 4)); return x }, pictures = new THREE.TextureLoader()
  await Promise.all([
    ...MODELS.map(async n => { lib[n] = step(await model(n)); lib[n].traverse(o => { if (o.geometry) o.geometry.userData.keep = true }) }),
    ...GAMES.map(async g => { const t = step(await pictures.loadAsync(`assets/icons/${g.id}.jpg`)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; (icons ??= {})[g.id] = t }),
    ...['40px Bungee', '500 20px Barlow', '700 20px Barlow'].map(f => document.fonts.load(f).then(step)),
  ])
  posters = LOOKS.map(l => poster(l.lines, l.door)); build()
  const [w, h] = [W, H]; for (const on of [true, false]) { rigs[1].spot.visible = rigs[1].wash.visible = on; await warm(renderer, scene, camera) }; step()
  let later, size = `${w} ${h}`; addEventListener('resize', () => { clearTimeout(later); later = setTimeout(() => { const s = `${document.documentElement.clientWidth} ${ruler.offsetHeight}`; if (s !== size) { size = s; const k = here; build(); if (k >= 0) scrollTo(0, stops[k] * H) } }, 160) }) // a turned phone stays in its room
  const visit = () => sections.findIndex(([name]) => '#' + name.parentNode.id === location.hash), at = visit(); if (at >= 0) scrollTo(0, stops[at] * H)
  addEventListener('hashchange', () => { if (visit() >= 0) rideTo(visit()) })
  $('.skip').onclick = e => { e.preventDefault(); rideTo(N, () => $('.tile').focus({ preventScroll: true })) }
  requestAnimationFrame(frame)
}
try { await begin() } catch (error) { console.error(error); document.body.classList.add('flat'); $('.skip').href = '#games' }
$('.load').classList.add('off')
