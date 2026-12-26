// The front of the park: the gate with the author's duck behind it, the name in light bulbs and the big wheel.
import * as THREE from 'three'
import { mergeGeometries } from './vendor/BufferGeometryUtils.js'
import { DOOR, box, clamp, ease, egg, lerp, mesh, paint, random, round } from './kit.js'
import { Poke } from './toys.js'
import { play } from './sound.js'

const P = (x, y) => new THREE.Vector2(x, y), PARTY = ['#ffc53d', '#ff4d5e', '#4df0d6', '#8fe85c', '#7cc6ff', '#ff8cc6']

// Channel letters: a stroke thick enough to hold a row of bulbs. Only the letters of the name.
const GLYPH = {
  S: [7.4, 'M7 2C7 .7 5.6 0 3.6 0 1.4 0 .2 1.1 .2 2.7 .2 4.4 1.7 4.7 3.7 5.1 5.9 5.4 7.3 6 7.3 7.5 7.3 9.2 5.9 10 3.7 10 1.4 10 0 9.2 0 7.9'], A: [7.6, 'M0 10L3.8 0 7.6 10', 'M1.5 6.8L6.1 6.8'], M: [8.4, 'M0 10L0 0 4.2 6.4 8.4 0 8.4 10'],
  B: [7.2, 'M0 0L0 10 4 10C6.2 10 7.2 8.9 7.2 7.4 7.2 5.9 6.2 4.9 4 4.9L0 4.9', 'M4 4.9C5.8 4.9 6.6 3.9 6.6 2.5 6.6 1 5.8 0 4 0L0 0'], L: [6, 'M0 0L0 10 6 10'], E: [6.2, 'M6.2 0L0 0 0 10 6.2 10', 'M0 4.9L5.2 4.9'], R: [7.2, 'M0 10L0 0 4 0C6.1 0 7 1.1 7 2.7 7 4.3 6.1 5.4 4 5.4L0 5.4', 'M3.8 5.4L7.2 10'],
}
const GAP = 3.9, TUNE = [-5, -3, -1, 2, 4, 7, 9] // semitones: the letters are the bars of a marimba, any order of them is a tune
function letter(char, k) {
  const face = [], edge = [], lamps = [], [width, ...paths] = GLYPH[char]
  const chain = (out, points, r, depth, z) => points.forEach((p, i) => {
    out.push(new THREE.CylinderGeometry(r, r, depth, 18).rotateX(Math.PI / 2).translate(p.x, p.y, z))
    const q = points[i + 1]; if (q) out.push(new THREE.BoxGeometry(p.distanceTo(q), r * 2, depth).rotateZ(Math.atan2(q.y - p.y, q.x - p.x)).translate((p.x + q.x) / 2, (p.y + q.y) / 2, z))
  })
  for (const d of paths) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('d', d)
    const long = path.getTotalLength(), at = s => { const p = path.getPointAtLength(s); return P((p.x - width / 2) * k, (10 - p.y) * k) }
    const steps = Math.ceil(long / .5), points = Array.from({ length: steps + 1 }, (_, i) => at(long * i / steps)), n = Math.round(long / 1.5)
    chain(edge, points, 1.36 * k, .7, -.36); chain(face, points, 1.12 * k, .1, .03)
    for (let i = 0; i <= n; i++) lamps.push(at(long * i / n))
  }
  return { width: width * k, edge: mergeGeometries(edge), face: mergeGeometries(face), lamps }
}

// The author's duck looks over the gate of the park: the same face as the toy in the cart, only bigger.
export function head(G, { phone, bulbs, burst, knock, night }) {
  const w = phone ? 9.8 : 11.6, high = 5.8, h = 10.3, o = DOOR.w / 2, toys = [], white = paint('#f7f5ee', .5), cream = paint('#ffe9bf', .55), black = paint('#0b0b10', .12)
  const solid = (shape, depth, bevel = 0) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 20 })
  const gate = new THREE.Shape([P(-w / 2, 0), P(w / 2, 0), P(w / 2, high), P(-w / 2, high)]); gate.holes.push(new THREE.Path([P(-o, 0), P(-o, DOOR.h), P(o, DOOR.h), P(o, 0)]))
  G.add(mesh(solid(gate, .5), '#2263b3', 0, 0, -.45), round(w + .6, .34, 1.1, .14, cream, 0, high + .1, -.1), round(DOOR.w + 2.7, .34, 5.6, .16, '#8a5a34', 0, -.1, 2.3))
  const count = phone ? 9 : 11, s = w / count, tab = i => solid(new THREE.Shape().moveTo(-s / 2, 0).lineTo(s / 2, 0).lineTo(s / 2, -.42).absarc(0, -.42, s / 2, 0, Math.PI, true).closePath(), .14).translate((i - (count - 1) / 2) * s, high, .22)
  for (const odd of [0, 1]) G.add(mesh(mergeGeometries(Array.from({ length: count }, (_, i) => i).filter(i => i % 2 === odd).map(tab)), odd ? cream : paint('#d3201f', .5)))
  G.add(mesh(mergeGeometries([-1, 1].flatMap(q => [0, 1, 2].map(i => new THREE.BoxGeometry(.06, high, .06).translate(q * (o + .85 + i * .85), high / 2, .05)))), '#1a4f92'))
  bulbs.row(G, [[2.7 - w / 2, high + .1], [w / 2 - 2.6, high + .1]], .5, .48, 'chase')
  for (const q of [-1, 1]) G.add(mesh(new THREE.CylinderGeometry(.34, .4, high + .9, 20), cream, q * (w / 2 + .12), (high + .9) / 2, -.1), egg(.5, .5, .5, '#ffc53d', q * (w / 2 + .12), high + 1.2, -.1))

  // Everything on the face is round and small: a short bill that smiles with its corners, cheeks, big shiny eyes.
  const hw = phone ? 6.3 : 7, NECK = 5, FACE = 2, behind = new THREE.Group(), face = new THREE.Group(); face.position.set(0, NECK, -2.6); behind.add(face); G.add(behind)
  behind.add(mesh(new THREE.PlaneGeometry(w + 2.4, 9), new THREE.MeshBasicMaterial({ color: night, fog: false, toneMapped: false }), 0, 10.9, -5.6)) // while the doors are open nobody sees over the gate into the room
  face.add(round(hw, h - NECK, FACE * 2, 1.3, white, 0, (h - NECK) / 2, 0))
  const bill = new THREE.Group(), jaw = new THREE.Group(), a = 1.8, lens = (a, top, low, side) => new THREE.Shape().moveTo(-a, side).quadraticCurveTo(-a * .55, top, 0, top).quadraticCurveTo(a * .55, top, a, side).quadraticCurveTo(a * .6, low, 0, low).quadraticCurveTo(-a * .6, low, -a, side)
  bill.position.set(0, 2, FACE - .1); bill.add(jaw, mesh(solid(lens(a, .55, -.3, .22), 1.3, .2), paint('#ffc21a', .4)))
  jaw.add(mesh(solid(lens(a * .66, -.1, -.86, -.2), .95, .16), paint('#ff8a1c', .42)), mesh(solid(lens(a * .6, -.05, -.68, -.2), 1.02, .1), paint('#7d1a2c', .8), 0, .03, .04), egg(.46, .15, .3, paint('#ff7d92', .6), 0, -.52, 1.02))
  for (const q of [-1, 1]) bill.add(egg(.13, .09, .06, paint('#a86200', .7), q * .4, .26, 1.5)); face.add(bill)

  const ex = phone ? 1.62 : 1.78, eyes = [-1, 1].map(q => {
    const eye = new THREE.Group(), open = new THREE.Group(), glints = [egg(.24, .3, .08, paint('#ffffff', .3)), egg(.1, .13, .05, paint('#ffffff', .3))]
    const happy = mesh(new THREE.TorusGeometry(.56, .15, 12, 28, Math.PI), black, 0, -.25, .06); happy.visible = false
    eye.position.set(q * ex, 3.5, FACE); open.add(egg(.66, .9, .3, black, 0, 0, 0), ...glints); eye.add(open, happy); face.add(eye, egg(.5, .32, .1, paint('#ffaab6', .7), q * (ex + .8), 2.35, FACE - .04))
    return { open, happy, glints }
  })
  const wings = [-1, 1].map(q => { // they hold on to the edge of the gate
    const g = new THREE.Group(); g.position.set(q * (w / 2 - 1.25), high + .3, .05); g.add(egg(1.1, .55, .7, white, 0, .1, 0), ...[-.62, 0, .62].map(x => egg(.36, .62, .3, white, x, -.32, .55))); G.add(g); return g
  })
  let blink = 2.4, laugh = 9, idle = 0
  toys.push(new Poke(face, { r: 2.9, y: 3, high: .5, voice: () => [1, .7, .45].forEach((volume, i) => play('quack', { rate: .8 - i * .03, volume, after: i * .185 })), tap() { laugh = 0; knock(); burst({ x: 0, y: NECK + 1.4, z: .4 }, PARTY, { n: 46, speed: 8, up: 7, wide: 4, life: 1.7 }) } }))

  // the name on the roof
  const k = phone ? .235 : .262; let top = h + .85, wide = 0
  ;(phone ? ['BLER', 'SAM'] : ['SAMBLER']).forEach((word, line) => {
    const signs = [...word].map(c => letter(c, k)), width = signs.reduce((a, l) => a + l.width, GAP * k * (signs.length - 1)); let x = -width / 2
    signs.forEach((l, i) => {
      const n = i + (phone && !line ? 3 : 0)
      const g = new THREE.Group(); g.position.set(x + l.width / 2, top, -.4); x += l.width + GAP * k
      g.add(mesh(l.edge, paint('#ffe9bf', .6)), mesh(l.face, paint('#d3201f', .5))); G.add(g)
      for (const p of l.lamps) bulbs.add(g, p.x, p.y, .16, 'letter', n, '#ffc65c', .115)
      toys.push(new Poke(g, { r: 1.5, y: 5 * k, high: .8, voice: () => play('note', { rate: 2 ** (TUNE[n] / 12) }), tap: () => burst({ x: g.position.x, y: g.position.y + 12 * k, z: 0 }, ['#ffc65c', '#fff3d6', '#ff5a3c'], { n: 18, speed: 6, up: 5 }) }))
    })
    for (const y of [.1, 10 * k - .1]) G.add(box(width + .6, .1, .1, '#33404d', 0, top + y, -1.2))
    top += 10 * k + 1.1; wide = Math.max(wide, width)
  })
  for (const x of [-1, 1]) G.add(box(.12, top - high, .12, '#33404d', x * (w / 2 - .5), (top + high) / 2, -1.2))
  for (const q of phone ? [-1, 1] : [-1]) for (let i = 0; i <= 26; i++) { const t = i / 26; // on a wide screen the big wheel stands on the right
    bulbs.add(G, q * lerp(w / 2 + .1, phone ? 9 : 19, t), high + 1.3 + 3 * t - 5 * t * (1 - t), lerp(.1, 9, t), 'steady', i, '#ffc65c', .09) }
  const ground = mesh(new THREE.PlaneGeometry(160, 100).rotateX(-Math.PI / 2), paint('#1d2a35', .55), 0, -.02, 8); ground.castShadow = false; G.add(ground)
  const stars = new THREE.BufferGeometry(), sky = random(3), dust = Float32Array.from({ length: 780 }, (_, i) => i % 3 ? i % 3 === 1 ? 6 + sky() * 34 : -40 - sky() * 20 : (sky() - .5) * 130)
  stars.setAttribute('position', new THREE.BufferAttribute(dust, 3)); G.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: '#bcd6f2', size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: .55 })))

  let lx = 0, ly = 0
  return {
    toys, behind, width: wide, top: top - .6, roof: h + .85, half: w / 2, chin: [G, high + .9, 0, 1],
    tick(dt, x, y, still) { // x, y: where the pointer is, from -1 to 1
      lx = lerp(lx, x, ease(6, dt)); ly = lerp(ly, y, ease(6, dt)); laugh += dt; blink -= dt
      if (blink < -.16) blink = Math.random() < .25 ? .12 : 2 + Math.random() * 3.5
      const fun = laugh < 1.5, shake = fun && !still ? Math.abs(Math.sin(laugh * 17)) * (1.5 - laugh) : 0, shut = blink < 0 && !still ? 1 - Math.abs(blink + .08) / .08 : 0
      toys.forEach(t => t.step(dt)); if (!still) idle += dt
      face.rotation.set(ly * -.07, lx * .24, lx * -.05 + Math.sin(idle * 1.1) * .015); face.position.x = lx * .3; jaw.position.y = shake * -.22
      wings.forEach((g, i) => { g.position.y = high + .3 + shake * .45; g.rotation.z = (i ? -1 : 1) * shake * .3 })
      for (const { open, happy, glints } of eyes) {
        happy.visible = fun; open.visible = !fun; open.scale.y = 1 - shut * .92; open.position.set(lx * .2, ly * .14, 0)
        glints.forEach((g, i) => {
          const gx = (i ? .22 : -.18) + lx * .22, gy = (i ? -.32 : .3) + ly * .2
          g.position.set(gx, gy, .3 * Math.sqrt(Math.max(.06, 1 - (gx / .66) ** 2 - (gy / .9) ** 2)))
        })
      }
    },
  }
}

// The big wheel: every cabin is a game. It can be spun by hand, a click on a cabin takes the visitor to its room.
export function wheel(G, { x, z, r, cabins, bulbs, visit, tag }) {
  const n = cabins.length, size = r * Math.min(.31, 1.2 * Math.sin(Math.PI / n)), y = r + size * 1.2 + .3, turning = new THREE.Group(), IDLE = .09, angle = i => i / n * Math.PI * 2
  const rim = -size * .36 - .4, rear = rim - .8 // the cabins hang in front of the wheel and its legs stand behind it: nothing ever crosses a picture
  turning.position.set(x, y, z); G.add(turning)
  const steel = [], legs = [], bar = (long, thick) => new THREE.BoxGeometry(long, thick, thick)
  for (const q of [rim, rear]) {
    for (const R of [1, .82]) steel.push(new THREE.TorusGeometry(r * R, .09, 8, 80).translate(0, 0, q))
    for (let i = 0; i < n; i++) steel.push(bar(r, .1).translate(r / 2, 0, q).rotateZ(angle(i)))
  }
  for (const s of [-1, 1]) { const long = Math.hypot(r * .55, y); legs.push(bar(long, .3).rotateZ(-Math.PI / 2).translate(0, -long / 2, rear - .4).rotateZ(s * Math.atan(r * .55 / y))) }
  for (let i = 0; i < n; i++) steel.push(new THREE.CylinderGeometry(.08, .08, -rear, 8).rotateX(Math.PI / 2).translate(r * Math.cos(angle(i)), r * Math.sin(angle(i)), rear / 2))
  steel.push(new THREE.CylinderGeometry(.7, .7, 1.3, 24).rotateX(Math.PI / 2).translate(0, 0, rim - .4))
  turning.add(mesh(mergeGeometries(steel), paint('#d8343a', .45)), mesh(new THREE.CylinderGeometry(.42, .42, 2, 20).rotateX(Math.PI / 2), '#ffc53d', 0, 0, rim - .6))
  G.add(mesh(mergeGeometries(legs), paint('#ffe9bf', .55), x, y, z))
  for (let i = 0; i < 60; i++) for (const R of [1, .82]) bulbs.add(turning, Math.cos(i / 60 * Math.PI * 2) * r * R, Math.sin(i / 60 * Math.PI * 2) * r * R, rim + .13, 'wheel', i, R === 1 ? '#ff5a3c' : '#ffc65c', .085, true)
  for (let i = 0; i < n; i++) for (let j = 2; j < 9; j++) bulbs.add(turning, Math.cos(angle(i)) * j * r * .09, Math.sin(angle(i)) * j * r * .09, rim + .07, 'wheel', i * 6, i % 2 ? '#38d6c0' : '#ffc65c', .065, true)

  const roof = new THREE.ConeGeometry(size * .74, size * .4, 4).rotateY(Math.PI / 4).scale(1, 1, .72)
  const seats = cabins.map(({ picture, color }) => {
    const g = new THREE.Group(), plate = mesh(new THREE.PlaneGeometry(size * .86, size * .86), new THREE.MeshStandardMaterial({ map: picture, emissive: '#fff', emissiveMap: picture, emissiveIntensity: .75, roughness: .6 }), 0, -size * .62, size * .33)
    g.add(round(size, size, size * .62, size * .1, color, 0, -size * .62, 0), plate, mesh(roof, '#ffe9bf', 0, size * .06, 0)); G.add(g)
    return g
  })
  let turn = .3, speed = IDLE, held = false, last = 0, over = null, tooth = 0
  const at = p => Math.atan2(p.point.y - y, p.point.x - x), short = a => Math.atan2(Math.sin(a), Math.cos(a))
  const seat = p => { const i = seats.findIndex(s => Math.max(Math.abs(p.point.x - s.position.x), Math.abs(p.point.y - s.position.y + size * .55)) < size * .62); return i < 0 ? null : i }
  return {
    o: turning, r: r * 1.2, voice: () => play('click'),
    grab(p) { held = true; last = at(p) },
    move(p) { const a = at(p); turn += short(a - last); last = a },
    drop(v) { held = false; speed = clamp((Math.cos(last) * v.y - Math.sin(last) * v.x) / r, -7, 7) },
    tap(p) { const i = seat(p); if (i === null) speed = 3; else visit(cabins[i].game) },
    over(p) {
      over = p && seat(p)
      return over === null || over === false ? undefined : 'pointer'
    },
    tick(dt, still) {
      if (!held) { speed = lerp(speed, still ? 0 : IDLE, ease(.6, dt)); turn += speed * dt }
      turning.rotation.z = turn
      const passed = Math.floor(turn / angle(1)); if (passed !== tooth && (held || Math.abs(speed) > .5)) play('click', { rate: 1.5, volume: .35 }); tooth = passed // ticks like a wheel of fortune
      seats.forEach((s, i) => { s.position.set(x + r * Math.cos(angle(i) + turn), y + r * Math.sin(angle(i) + turn), z); s.rotation.z = lerp(s.rotation.z, clamp(speed * -.09, -.5, .5), ease(4, dt)); const big = i === over ? 1.16 : 1; s.scale.setScalar(lerp(s.scale.x, big, ease(14, dt))) })
      if (typeof over === 'number') tag(cabins[over].game.name, turning.position) // the name is read at the hub: no cabin ever hangs there
    },
  }
}
