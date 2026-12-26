// Every game's room: its colours, the poster on its door, decor from the game's own models and something to play with.
// dress(G, room) fills the room and returns { toys, ground, hint: [object, height], tick(nose, t, dt, speed) }.
// room: at - depth of the main toy, side - where the television hangs (-1 left), wide - half of the free view at that depth,
// back, front, half, top - how far a thrown toy can fly, burst(point, colours, options) - sparks.
import * as THREE from 'three'
import { mergeGeometries } from './vendor/BufferGeometryUtils.js'
import { DOOR, SHELF, box, clamp, ease, egg, lerp, mesh, paint, pop, put, random, round, smooth } from './kit.js'
import { Poke, Spin, Swing, Thing, collide, ram } from './toys.js'
import { play } from './sound.js'

const ledge = (G, back, c, w = 6.4) => G.add(round(w, .32, 3.4, .12, c, 0, DOOR.h + .72, back + 1.7))
const middle = t => ({ x: t.o.position.x, y: t.o.position.y + t.y, z: t.o.position.z })
const kick = (t, up = 11) => t.launch((Math.random() - .5) * 9, up + Math.random() * 3, -4 - Math.random() * 5)
const towards = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k

const windows = (() => {
  const c = document.createElement('canvas'), g = c.getContext('2d'), r = random(7); c.width = 64; c.height = 128
  g.fillStyle = '#000'; g.fillRect(0, 0, 64, 128)
  for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) if (r() > .45) { g.fillStyle = r() > .3 ? '#ffc24a' : '#ff5fd0'; g.fillRect(4 + x * 16, 3 + y * 16, 8, 10) }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace
  return t
})()

// Walks over the floor to a goal. After a flight it gets up where it fell and walks on from there.
function walk(t, x, z, speed, dt, time) {
  if (t.lag === 1 || t.px === undefined) { t.px = t.o.position.x; t.pz = t.o.position.z; t.turn ??= 0 }
  const dx = x - t.px, dz = z - t.pz, far = Math.hypot(dx, dz), step = far > .2 ? Math.min(far, speed * dt) : 0
  if (step) { t.px += dx / far * step; t.pz += dz / far * step }
  t.face = towards(t.face ?? 0, far > .2 ? Math.atan2(dx, dz) : 0, ease(6, dt)); t.pace = lerp(t.pace ?? 0, step ? 1 : 0, ease(8, dt))
  t.home(t.px, t.floor + Math.abs(Math.sin(time * 7)) * .1 * t.pace, t.pz, t.face, dt)
  if (!t.lag) t.o.rotation.z = Math.sin(time * 7) * .1 * t.pace + Math.sin(time * 2.2) * .04
}

export const ROOMS = {
  go: {
    wall: '#4b2a80', floor: '#2a1a45', wash: '#a667ff', c: '#ffd02e', door: ['#ffcb1f', '#3a1464'], lines: ['GO FAST,', 'SMASH', 'GIANTS!'], hint: 'Throw a zombie',
    dress(G, room) {
      const { at, side, back, wide, burst } = room, r = random(11), boom = t => burst(middle(t), ['#ffd02e', '#a667ff', '#8fe85c'], { n: 16 })
      for (let z = at + 4; z > back + 1; z -= 2.5) for (const q of [-1, 1]) {
        const h = 3.5 + r() * 5, t = windows.clone(); t.repeat.set(1, h / 4)
        G.add(mesh(new THREE.BoxGeometry(2.3, h, 2.3), new THREE.MeshStandardMaterial({ color: '#3b2168', emissive: '#fff', emissiveMap: t, emissiveIntensity: .8, roughness: .9 }), q * (6.6 + r() * 1.4), h / 2, z))
        if (r() > .35) { const tomb = r() > .5; G.add(put(tomb ? 'Tomb' : 'DeadTree', tomb ? 1.6 : 3.4, q * (4.7 + r()), 0, z + 1, r() * 6)) }
      }
      const giant = new Thing(put('Giant1', 4.7, 0, 0, at - 1.5), { r: 2, y: 2.4, rest: .7, bounce: .3, tap(t) { kick(t, 13); boom(t) } })
      const spots = [[-.62, 2.4], [.66, 1.4], [-.95, -1.2], [.9, -2.6], [-.6, -4.4], [.62, -5.6]], crowd = spots.map(([x, z]) => new Thing(put('Walker', 2.1, x * wide, 0, at + z), { r: .85, y: 1.05, tap(t) { kick(t); boom(t) } }))
      const things = [giant, ...crowd]; G.add(...things.map(t => t.o))
      let look = null
      return {
        toys: things, hint: [crowd[1].o, 1.2],
        ground: { over(p) { look = p.floor }, tap(p) { look = p.floor } }, // the dead follow the pointer
        tick(nose, t, dt, speed) {
          const gone = nose < at + 1.5 // the cart has been here, the giant keeps off the rails
          if (!giant.step(dt, room)) walk(giant, gone ? side * -2.8 : 0, at - 1.5, 2.2, dt, t)
          crowd.forEach((w, i) => {
            if (w.step(dt, room)) return
            const [x, z] = spots[i], a = i * 1.05
            if (look) walk(w, clamp(look.x + Math.cos(a) * 1.5, -wide - .6, wide + .6), clamp(look.z + Math.sin(a) * 1.5, back + 1, room.front), 1.5, dt, t + i)
            else walk(w, x * wide + Math.sin(t * .3 + i * 2) * .7, at + z + Math.cos(t * .23 + i) * .6, .8, dt, t + i)
          })
          collide(things, boom); ram(things, nose, speed, boom)
        },
      }
    },
  },

  ant: {
    wall: '#1c5a34', floor: '#16351f', wash: '#8fe85c', c: '#a4f06a', door: ['#e4412a', '#fff3d6'], lines: ['ANT WARS:', 'CONQUER', 'THE MAP'], hint: 'Drop a crumb',
    dress(G, room) {
      const { at, side, back, front, wide, burst } = room, r = random(5), n = 90, m = new THREE.Matrix4(), blades = new THREE.InstancedMesh(new THREE.ConeGeometry(.34, 1, 4).translate(0, .5, 0), paint('#3fae4a', .8), n)
      for (let i = 0; i < n; i++) {
        const q = i % 2 ? 1 : -1
        m.compose(new THREE.Vector3(q * (4.6 + r() * 5), 0, lerp(at + 4.5, back + .6, r())), new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - .5) * .5, r() * 6, -q * r() * .35)), new THREE.Vector3(1, 3 + r() * 5.5, .4))
        blades.setMatrixAt(i, m); blades.setColorAt(i, new THREE.Color().setHSL(.28 + r() * .08, .55, .3 + r() * .2))
      }
      blades.castShadow = blades.receiveShadow = true; G.add(blades)
      for (let i = 0; i < 8; i++) G.add(put('Mushroom', 1.6 + r() * 2.6, (i % 2 ? 1 : -1) * (4.1 + r() * 1.8), 0, lerp(at + 3.5, back + 1.4, i / 7), r() * 6))
      G.add(put('Stump', 1.5, side * 4.2, 0, at - 2, 1)); ledge(G, back, '#6b4426')
      const queen = new Poke(put('ant', 3.9, 0, SHELF, back + 1.8), { r: 1.7, y: 1.9, high: 1.2, tap: () => { burst({ x: 0, y: SHELF + 3, z: back + 2.6 }, ['#ff8cc6', '#ffd02e'], { n: 22, up: 6 }); for (const q of [-1, 1]) drop({ x: q * wide * .6, z: at - 1 }) } })
      G.add(queen.o, put('Mushroom', 2.4, -2.4, SHELF, back + 1.6), put('Mushroom', 1.7, 2.4, SHELF, back + 1.9))

      // The march to the anthill, two lanes along the rails. A crumb calls up to seven ants, they eat it and catch up with the march.
      const ants = Array.from({ length: 14 }, (_, i) => ({ o: put('ant', 1.7), x: 0, z: 0, lane: true, crumb: null, hop: 1, lag: i })), long = at + 7 - back
      const crumbs = Array.from({ length: 4 }, () => { const o = mesh(new THREE.DodecahedronGeometry(.55, 0), '#ffce6b'); o.visible = false; G.add(o); return { o, left: 0, held: false, seats: [] } })
      G.add(...ants.map(a => a.o))
      let next = 0
      const place = (c, f) => { c.o.position.x = clamp(f.x, -wide - .4, wide + .4); c.o.position.z = clamp(f.z, back + 1.6, front - .6) }
      function drop(f) {
        const c = crumbs[next = (next + 1) % crumbs.length]
        c.left = 1; c.o.visible = true; c.o.position.y = 3; c.fall = 0; c.seats.forEach(a => a.crumb = null); c.seats = []; place(c, f)
        return c
      }
      let hand = null
      return {
        toys: [queen], hint: [G, 0, wide * .62, at + 1.5],
        ground: {
          grab(p) { if (p.floor) { hand = drop(p.floor); hand.held = true; play('pop') } },
          move(p) { if (hand && p.floor) place(hand, p.floor) },
          drop() { if (hand) hand.held = false; hand = null },
        },
        tick(nose, t, dt) {
          queen.o.rotation.set(0, Math.sin(t * .9) * .35, Math.sin(t * 2.4) * .05); queen.step(dt)
          for (const c of crumbs) if (c.left) {
            c.fall += 30 * dt; c.o.position.y = Math.max(.42, c.o.position.y - c.fall * dt)
            const eaters = c.seats.filter(a => Math.hypot(a.x - c.o.position.x, a.z - c.o.position.z) < 1.9).length
            if (!c.held) c.left -= eaters * .085 * dt
            if (nose < at + 4) c.left = 0 // the cart is coming, clear the rails
            c.o.scale.setScalar(Math.cbrt(Math.max(.02, c.left)))
            if (c.left <= 0) { c.left = 0; c.o.visible = false; burst(c.o.position, ['#ffce6b', '#fff3d6'], { n: 14, speed: 4, up: 4, size: .12, life: .7 }); c.seats.forEach(a => { a.crumb = null; a.hop = 0 }); c.seats = [] }
          }
          ants.forEach((a, i) => {
            const s = (t * 1.25 + i * long / ants.length) % long, lx = (i % 2 ? 1 : -1) * 1.95, lz = at + 6 - s
            if (!a.crumb) { a.crumb = crumbs.find(c => c.left && c.seats.length < 7 && Math.abs(c.o.position.z - a.z) < 12); if (a.crumb) { a.seat = a.crumb.seats.push(a); a.lane = false } }
            const c = a.crumb, angle = a.seat * .9, gx = c ? c.o.position.x + Math.cos(angle) * 1.45 : lx, gz = c ? c.o.position.z + Math.sin(angle) * 1.45 : lz
            const dx = gx - a.x, dz = gz - a.z, far = Math.hypot(dx, dz), step = 7 * dt
            if (a.lane || !c && far < .3) { a.lane = true; a.x = lx; a.z = lz; a.turn = towards(a.turn ?? Math.PI, Math.PI, ease(9, dt)) }
            else {
              if (far > .05) { a.x += dx * Math.min(1, step / far); a.z += dz * Math.min(1, step / far) }
              a.turn = towards(a.turn ?? Math.PI, c && far < .5 ? Math.atan2(c.o.position.x - a.x, c.o.position.z - a.z) : Math.atan2(dx, dz), ease(12, dt))
            }
            a.hop = Math.min(1, a.hop + dt * 1.6)
            const busy = c && far < .5, walkFast = a.lane ? 7 : 15
            a.o.position.set(a.x, Math.abs(Math.sin(t * walkFast + i)) * (busy ? .16 : .1) + Math.sin(a.hop * Math.PI) * .9, a.z)
            a.o.rotation.set(busy ? Math.abs(Math.sin(t * 9 + i)) * .3 : 0, a.turn, Math.sin(t * walkFast + i) * .09)
            a.o.scale.setScalar(a.lane ? Math.min(1, s, long - s) : lerp(a.o.scale.x, 1, ease(8, dt)))
          })
        },
      }
    },
  },

  grow: {
    wall: '#1f62a8', floor: '#2c5a2c', wash: '#74bfff', c: '#7cc6ff', door: ['#2f6dff', '#ffffff'], lines: ['GROW', 'AN', 'EMPIRE'], hint: 'Build a village',
    dress(G, room) {
      const { at, back, front, half, wide, second, burst } = room, r = random(23), town = [], deep = second ? at + 3.6 : at - .6 // on a wide screen anything tall that stands nearer is cut by the lower edge of a panel
      const edge = z => wide * (1 + (at - z) / 19) // and here, to the left and right of the rails, the panels begin: a house is never cut by them
      for (const q of [-1, 1]) for (let i = 0; i < 4; i++) { const h = mesh(new THREE.SphereGeometry(1, 24, 14), paint(i % 2 ? '#4f9f3a' : '#5fb445', .9), q * (7.8 + r() * 2), -.4, lerp(at + 1, back, i / 3)); h.scale.set(3.2, 2 + r() * 1.6, 3); G.add(h) }
      const plant = (name, x, z, turn, age, tall = name === 'grow_House_1' ? 1.75 : 1.9 + r() * 1.2) => { const o = put(name, tall, x, 0, z, turn); G.add(o); town.push({ o, age, mine: age < 1 }); return o }
      const n = second ? 22 : 14; for (let i = 0; i < n; i++) { const q = i % 2 ? 1 : -1, k = r(), x = wide * .9 + r() * 2.4, z = lerp(deep, back + 1, i / (n - 1)), home = k > .7; plant(home ? 'grow_House_1' : k > .35 ? 'grow_Pine_1' : 'grow_Oak_1', q * (home && !second ? Math.max(x, edge(z) + 1.8) : x), z, home ? -q * .9 : r() * 6, 1) }

      // Buildings and trees rise under the pointer, under a panel only bushes; the seventeenth takes the place of the first.
      const KINDS = ['grow_House_1', 'grow_Pine_1', 'grow_Oak_1', 'grow_House_1', 'grow_Oak_1', 'grow_Pine_1']; let built = 0
      function build({ floor }) {
        if (!floor) return
        const a = Math.abs(floor.x), z0 = clamp(floor.z, back + 1.3, front - 1), bush = z0 > deep && a > edge(z0), z = bush ? z0 : Math.min(z0, deep)
        const name = KINDS[bush ? 1 + built % 2 : built % KINDS.length], small = !second && name === 'grow_House_1' // fits between the rails and a panel
        const x = (floor.x < 0 ? -1 : 1) * clamp(a, 1.95, small ? Math.max(1.95, edge(z) - 1.1) : half), near = town.find(b => Math.hypot(b.o.position.x - x, b.o.position.z - z) < 1.1)
        if (near) { if (near.age > .8) { near.age = .35; play('pop') } return }
        play('pop', { rate: 1.1 + built % 5 * .1 }); built++; plant(name, x, z, (r() - .5) * (small ? .6 : 1.2), 0, bush ? .5 : small ? 1.2 : undefined)
        const mine = town.filter(b => b.mine); if (mine.length > 16) { G.remove(mine[0].o); town.splice(town.indexOf(mine[0]), 1) }
        burst({ x, y: .3, z }, ['#efe2c4', '#8fe85c', '#ffffff'], { n: 12, speed: 3.4, up: 3, size: .13, life: .6, wide: 1 })
      }

      const castle = new THREE.Group(), halls = ['grow_TownHall_1', 'grow_TownHall_3', 'grow_TownHall_5'].map((name, i) => { const o = put(name, 2.7 + i * .95, 0, 0, 0, .2); castle.add(o); return o })
      castle.position.set(0, SHELF, back + 1.8); G.add(castle); ledge(G, back, '#5fb445', 7.4)
      for (const q of [-1, 1]) G.add(put('grow_Pine_1', 1.7, q * 2.9, SHELF, back + 1.9), put('grow_Oak_1', 1.2, q * 2.3, SHELF, back + 2.9))
      let age = 0, chosen = null
      const palace = new Poke(castle, { r: 1.9, y: 1.7, high: .55, tap() { chosen = age = (age + 1) % 3; burst({ x: 0, y: SHELF + 2.6, z: back + 3 }, ['#ffc53d', '#7cc6ff', '#ffffff', '#ff5a3c'], { n: 40, speed: 8, up: 5 }) } })
      const clouds = [[-.7, 7.7, at + 1, 1.2], [.75, 6.9, at - 2, 1], [-.8, 8.2, at - 5, .8], [.35, 8.6, at - 4.6, .7]].map(([x, y, z, s]) => new Swing(G, put('grow_Cloud_1', s), x * wide, y, z, { r: s }))
      const puff = t => burst(middle(t), ['#ffffff', '#7cc6ff'], { n: 12, speed: 5 }), guards = [-1, 1].map(q => new Thing(put('grow_Knight', 1.7, q * 1.95, 0, back + 2), { r: .75, y: .85, tap(t) { kick(t, 9); puff(t) } })); G.add(...guards.map(g => g.o))
      return {
        toys: [palace, ...clouds, ...guards], hint: [G, 0, wide * .5, at + 1.5],
        ground: { grab: build, move: build, drop() {} },
        tick(nose, t, dt) { // the kingdom grows as the cart comes closer
          for (const b of town) { b.age = Math.min(1, b.age + dt * 1.7); b.o.scale.setScalar(pop(b.mine ? b.age : Math.min(b.age, clamp((b.o.position.z + 11 - nose) / 3)))) }
          if (chosen === null) age = Math.min(2, Math.floor(clamp((at + 9.5 - nose) / 9) * 3))
          halls.forEach((o, i) => { o.visible = i === age }); palace.step(dt)
          clouds.forEach((c, i) => c.step(dt, Math.sin(t * .8 + i * 2) * .05))
          guards.forEach((g, i) => { const q = i * 2 - 1; if (!g.step(dt, room)) g.home(q * 1.95, Math.abs(Math.sin(t * 2.4)) * .05, back + 2, -q * .4, dt) }); collide(guards, puff)
        },
      }
    },
  },

  clean: {
    wall: '#0d5a62', floor: '#24474c', wash: '#3fe6d2', c: '#4df0d6', door: ['#18c0a4', '#04282a'], lines: ['CLEAN', 'A', 'PLANET!'], hint: 'Sweep the floor',
    dress(G, room) {
      const { at, side, back, front, wide, width, burst, bulbs } = room, r = random(31), planets = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3()
      const globe = (R, x, y, z, a, b) => {
        const g = new THREE.IcosahedronGeometry(R, 4), v = g.attributes.position, tint = new Float32Array(v.count * 3), ca = new THREE.Color(a), cb = new THREE.Color(b)
        for (let i = 0; i < v.count; i += 3) { const X = v.getX(i) / R, Y = v.getY(i) / R, Z = v.getZ(i) / R, land = Math.sin(X * 3.1 + 1) + Math.sin(Y * 3.7 + X * 2) + Math.sin(Z * 3.3 + Y) > .25; for (let j = 0; j < 3; j++) (land ? ca : cb).toArray(tint, (i + j) * 3) }
        g.setAttribute('color', new THREE.BufferAttribute(tint, 3)); g.computeVertexNormals()
        const o = mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), x, y, z), spin = new Spin(o, R, .12 + planets.length * .06); spin.y = 0
        G.add(o, box(.03, 11 - y, .03, '#8fb7bb', x, y + (11 - y) / 2, z)); planets.push(spin); return o
      }
      const main = globe(2.15, 0, 7.1, back + 3.4, '#58c24a', '#2f8fe0'), ringed = [side * wide * .8, 5.4, at - 3]
      globe(1.05, ...ringed, '#ffb14a', '#e0603a'); globe(.75, -side * wide * .85, 6.6, at - 2, '#f0e3c0', '#c9a27a'); globe(1.3, side * 6.4, 5.4, at + 3, '#d67bff', '#8a46d8')
      const ring = mesh(new THREE.TorusGeometry(1.68, .09, 8, 60), '#ffe0a8', ...ringed); ring.rotation.set(1.25, .3, 0); G.add(ring)
      for (let i = 0; i < 70; i++) bulbs.add(G, (r() - .5) * width * .94, 4.5 + r() * 5.4, lerp(at + 5, back + .4, r()), 'star', r() * 9, '#e8fbff', .045)
      for (let i = 0; i < 16; i++) { const R = .4 + r() * .8, o = mesh(new THREE.IcosahedronGeometry(R, 0), '#4d7d82', (i % 2 ? 1 : -1) * (wide + 1.2 + r() * 4), R * .3, lerp(at + 4, back + 1, r())); o.rotation.set(r() * 6, r() * 6, 0); G.add(o) }

      // Trash of four kinds. Where a piece has been swept up, a flower grows; when everything is clean, new trash rains down.
      const COUNT = 40, instanced = (geometry, color, n) => { const o = new THREE.InstancedMesh(geometry, paint(color, .6), n); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; G.add(o); return o }
      const cans = [new THREE.CylinderGeometry(.2, .2, .52, 14), new THREE.BoxGeometry(.56, .42, .56), new THREE.IcosahedronGeometry(.36, 1), new THREE.CylinderGeometry(.08, .17, .62, 10)].map(g => instanced(g, '#ffffff', COUNT / 4))
      const HUES = [['#e4412a', '#ffc21f', '#2f6dff'], ['#c79a63', '#b98a55'], ['#39434d', '#5b4a78'], ['#5fd08a', '#8fd6ff']], PETALS = ['#ff8cc6', '#ffd02e', '#ffffff', '#c58bff', '#ff8f5a']
      const stems = instanced(new THREE.CylinderGeometry(.035, .05, .7, 6).translate(0, .35, 0), '#4cb944', COUNT), heads = instanced(mergeGeometries([0, 1, 2, 3, 4].map(i => new THREE.SphereGeometry(.13, 8, 6).scale(1.25, .5, .8).translate(.17, 0, 0).rotateY(i * 1.2566))).rotateX(.5).translate(0, .74, 0), '#ffffff', COUNT), hearts = instanced(new THREE.SphereGeometry(.1, 8, 6).translate(0, .78, .03), '#ffb300', COUNT)
      const junk = Array.from({ length: COUNT }, (_, i) => {
        const kind = i % 4, tint = HUES[kind][i % HUES[kind].length]; cans[kind].setColorAt(i >> 2, new THREE.Color(tint)); heads.setColorAt(i, new THREE.Color(PETALS[i % 5]))
        return { kind, x: (r() < .5 ? -1 : 1) * lerp(1.2, wide + .5, r()), z: lerp(at + 4, back + 3, r()), turn: r() * 6, tip: kind === 1 ? 0 : 1.45, state: 'lies', age: 1, flower: 0 }
      })
      const man = put('spaceman', 2.2, -side * wide * .4, 2, at), goal = new THREE.Vector3(-side * wide * .4, 0, at)
      const beam = mesh(new THREE.CylinderGeometry(.22, 1.25, 2.1, 28, 1, true), new THREE.MeshBasicMaterial({ color: '#7ff5e4', transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), 0, -.95, 0); beam.castShadow = beam.receiveShadow = false
      man.add(beam); G.add(man)
      const lead = f => { if (f.floor) goal.set(clamp(f.floor.x, -wide - .5, wide + .5), 0, clamp(f.floor.z, back + 2.6, front)) }
      let left = COUNT, wait = 0, draw = true, power = 0
      const dirt = new THREE.Color('#6d5a4c'), fresh = new THREE.Color('#ffffff')
      return {
        toys: planets, hint: [man, -1.9],
        ground: { over: lead, grab: lead, move: lead, drop() {} },
        tick(nose, t, dt) {
          const k = ease(5.5, dt), dx = (goal.x - man.position.x) * k, dz = (goal.z - man.position.z) * k
          man.position.set(man.position.x + dx, 2 + Math.sin(t * 1.3) * .14, man.position.z + dz)
          man.rotation.z = lerp(man.rotation.z, clamp(-dx / Math.max(dt, .004) * .05, -.6, .6), ease(8, dt)); man.rotation.y = towards(man.rotation.y, Math.hypot(dx, dz) > .004 ? Math.atan2(dx, dz) * .6 : side * .3, ease(4, dt))
          power = lerp(power, left ? 1 : 0, ease(4, dt)); beam.material.opacity = .2 * power
          junk.forEach((j, i) => {
            if (j.state === 'lies' && Math.hypot(j.x - man.position.x, j.z - man.position.z) < 1.3) { j.state = 'flies'; j.age = 0 }
            else if (j.state === 'flies' && (j.age += dt * 2.6) >= 1) { j.state = 'gone'; j.age = 1; left--; if (!left) { wait = 7; burst({ x: 0, y: 7, z: back + 5 }, PETALS, { n: 90, speed: 11, up: 5, life: 2 }) } }
            else if (j.state === 'falls' && (j.age += dt * 1.1) >= 1) { j.state = 'lies'; j.age = 1 }
            const grows = j.state === 'gone' ? 1 : 0, was = j.flower; j.flower = clamp(j.flower + (grows ? dt * 1.8 : -dt * 3))
            if (!draw && was === j.flower && j.state !== 'flies' && j.state !== 'falls') return
            const f = clamp(j.age), up = j.state === 'flies' ? f : 0, size = j.state === 'gone' ? 0 : 1 - up * .8
            p.set(lerp(j.x, man.position.x, up * up), j.state === 'falls' ? .2 + 10 * (1 - f * f) : lerp(.2, 1.5, up), lerp(j.z, man.position.z, up * up))
            cans[j.kind].setMatrixAt(i >> 2, m.compose(p, q.setFromEuler(e.set(j.tip, j.turn + up * 9, 0, 'YXZ')), s.setScalar(size))); cans[j.kind].instanceMatrix.needsUpdate = true
            m.compose(p.set(j.x, 0, j.z), q.setFromEuler(e.set(0, j.turn, 0)), s.setScalar(pop(j.flower) * (.9 + j.kind * .12)))
            for (const o of [stems, heads, hearts]) { o.setMatrixAt(i, m); o.instanceMatrix.needsUpdate = true }
          })
          draw = false
          if (!left && (wait -= dt) < 0) { left = COUNT; junk.forEach(j => { j.state = 'falls'; j.age = -Math.random() * .8 }) }
          planets.forEach(o => o.step(dt, room.still))
          main.material.color.lerpColors(dirt, fresh, Math.max(1 - left / COUNT, smooth(at + 8.5 - nose, .5, 8)))
        },
      }
    },
  },

  desk: {
    wall: '#9c3a22', floor: '#7a4a26', wash: '#ff9a55', c: '#ff9d4d', door: ['#ff5b36', '#fff3d6'], lines: ['DESK', 'DERBY'], hint: 'Grab a car',
    dress(G, room) {
      const { at, back, wide, burst } = room, r = random(41), HUES = ['#ffc21f', '#e4412a', '#2f6dff', '#2fb35a', '#ff8cc6'], crash = t => burst(middle(t), ['#ffc53d', '#ffffff', '#ff5b36'], { n: 14, speed: 8 })
      for (let i = 0; i < 12; i++) {
        const q = i % 2 ? 1 : -1, h = 5 + r() * 3, g = new THREE.Group(), c = HUES[i % 5]
        g.add(mesh(new THREE.CylinderGeometry(.34, .34, h, 6), c, 0, h / 2, 0), mesh(new THREE.ConeGeometry(.34, .9, 6), '#f3d7a6', 0, h + .45, 0), mesh(new THREE.ConeGeometry(.12, .32, 6), c, 0, h + .75, 0))
        g.position.set(q * (wide + 1.9 + r() * 2.4), 0, lerp(at + 2, back + 1, i / 11)); g.rotation.set((r() - .5) * .25, r(), -q * r() * .25); G.add(g)
      }

      // Two stacks of books outside the track: covers with a spine, pages between them.
      const plate = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), things = []
      const cover = mergeGeometries([plate(2.7, .08, 1.9, 0, .04, 0), plate(2.7, .08, 1.9, 0, .5, 0), plate(.08, .54, 1.9, -1.35, .27, 0)]), pages = plate(2.56, .4, 1.76, 0, .27, 0), page = paint('#fff6df', .9)
      for (const q of [-1, 1]) for (let i = 0; i < (q < 0 ? 4 : 3); i++) {
        const o = new THREE.Group(), x = q * (wide + .15) + (r() - .5) * .3, y = .01 + i * .55, z = at - 5.6 + (r() - .5) * .3, turn = (q < 0 ? .35 : 2.8) + (r() - .5) * .5; o.add(mesh(cover, HUES[(i + (q > 0 ? 2 : 0)) % 5]), mesh(pages, page)); o.position.set(x, y, z)
        things.push(Object.assign(new Thing(o, { r: 1.15, y: .27, floor: .01, bounce: .25, low: true, tap(t) { kick(t, 9); crash(t) } }), { place: [x, y, z, turn] }))
      }
      const apple = new THREE.Group(); apple.add(egg(.5, .46, .5, '#d92b2b', 0, .45, 0), box(.07, .34, .07, '#6b4426', .03, 1, 0)); const leaf = egg(.22, .05, .11, '#57b947', .22, 1.06, 0); leaf.rotation.z = .4; apple.add(leaf)
      const top = [wide + .15, 1.66, at - 5.6, 0]; apple.position.set(...top.slice(0, 3)); things.push(Object.assign(new Thing(apple, { r: .55, y: .5, floor: .01, bounce: .6, tap(t) { kick(t, 9) } }), { place: top }))

      // The race: an oval of two straights and two bends, driven at one speed with the nose forward.
      const R = clamp(wide - .8, 1.5, 2.5), straight = Math.max(2.4, 10.2 - Math.PI * R), lap = 2 * straight + 2 * Math.PI * R, mid = at + .1
      const track = s => { // place and heading after s units
        s = ((s % lap) + lap) % lap; const bend = Math.PI * R
        if (s < straight) return [R, mid + straight / 2 - s, Math.PI]
        if ((s -= straight) < bend) { const a = s / R; return [Math.cos(a) * R, mid - straight / 2 - Math.sin(a) * R, Math.PI + a] }
        if ((s -= bend) < straight) return [-R, mid - straight / 2 + s, 0]
        const a = (s - straight) / R; return [-Math.cos(a) * R, mid + straight / 2 + Math.sin(a) * R, a]
      }
      const cars = ['car_Banana', 'car_Frog', 'car_Crab', 'car_Bulldog', 'car_Ufo'].map(name => new Thing(put(name, 1), { r: .85, y: .5, floor: 0, low: true, tap(t) { kick(t, 10); crash(t) } }))
      ledge(G, back, '#f3e2bd', 7.6)
      const stand = [['car_Banana', 0, 1.5, 1.55], ['car_Crab', -2.4, .9, 1.3], ['car_Frog', 2.4, .5, 1.3]].map(([name, x, h, size]) => { G.add(round(2.3, h, 2.6, .06, x ? '#d9b988' : '#ffc21f', x, SHELF + h / 2, back + 1.8)); const c = new Poke(put(name, size, x, SHELF + h, back + 1.9), { r: 1, y: .6, tap() { c.whirl = 12 } }); G.add(c.o); return c })
      things.push(...cars); G.add(...things.map(t => t.o))
      return {
        toys: [...things, ...stand], hint: [G, .5, wide * .6, at + 1.5],
        tick(nose, t, dt, speed) {
          cars.forEach((c, i) => {
            if (c.step(dt, room)) return
            const [x, z, turn] = track(t * 3.3 + i * lap / 5), bend = Math.abs(z - mid) > straight / 2
            c.home(x, .22 * (1 - smooth(Math.abs(x), .75, 1.5)), z, turn, dt); if (!c.lag) c.o.rotation.z = bend ? -.09 : 0
          })
          for (const b of things) if (b.place && !b.step(dt, room)) b.home(...b.place, dt)
          stand.forEach((c, i) => { c.whirl = lerp(c.whirl ?? 0, 0, ease(1.6, dt)); c.o.rotation.y += (room.still ? 0 : .7 + i * .1) * dt + c.whirl * dt; c.step(dt) })
          collide(things, crash); ram(things, nose, speed, crash)
        },
      }
    },
  },
}

// The last stop: a theatre stage with the cast of all games.
export const LAST = {
  wall: '#2b0d13', floor: '#3a2418', wash: '#ffbe6b', c: '#ffc53d', door: ['#fff3d6', '#1a0f14'], lines: ['ALL', 'MY', 'GAMES'], hint: 'Pick someone up',
  dress(G, room) {
    const { at, width, wide, burst, bulbs } = room, STAGE = .7, PARTY = ['#ffc53d', '#ff4d5e', '#4df0d6', '#8fe85c', '#7cc6ff', '#ff8cc6']
    const cloth = (w, h, n, color, wave, y, z) => {
      const g = new THREE.PlaneGeometry(w, h, n, 1), p = g.attributes.position
      for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(x * 4.6) * .26 + Math.sin(x * 10) * .07); if (wave && p.getY(i) < 0) p.setY(i, p.getY(i) - Math.abs(Math.sin(x * .8)) * wave) }
      g.computeVertexNormals(); G.add(mesh(g, new THREE.MeshStandardMaterial({ color, roughness: .7, side: THREE.DoubleSide }), 0, y, z))
    }
    cloth(width, 10.6, 300, '#b3151f', 0, 5.3, at - 3.6); cloth(width, 2, 300, '#8f0f19', .7, 9.7, at + 2.6)
    G.add(round(13, STAGE, 6.6, .12, '#8a5530', 0, STAGE / 2, at - .1), round(13.3, .16, .3, .06, '#ffc53d', 0, STAGE - .02, at + 3.2))
    bulbs.row(G, [[-6.4, STAGE + .12], [6.4, STAGE + .12]], .46, at + 3.25, 'steady', '#ffd58a', .1)

    const cast = [['Giant1', 3.7, 0, -1.6, 1.4], ['ant', 1.7, -.78, -.5, .75], ['grow_Knight', 1.8, -.5, 1, .7], ['spaceman', 1.8, .5, 1, .75], ['car_Bulldog', 1.05, .82, -.3, .85]].map(([name, h, x, z, r]) => {
      const t = new Thing(put(name, h, x * wide, STAGE, at + z), { r, y: h / 2, rest: .9, tap(t) { t.launch((Math.random() - .5) * 3, 9, 0); burst(middle(t), PARTY, { n: 14 }) } }); t.spot = [x * wide, at + z]; G.add(t.o); return t
    })
    const stage = { half: 5.8, back: at - 2.6, front: at + 2.6, top: room.top }, hit = t => burst(middle(t), PARTY, { n: 12 }), light = new THREE.Vector3(0, STAGE + 1, at)
    let glad = false
    return {
      toys: cast, hint: [cast[2].o, .4], light, star: new THREE.Vector3(0, STAGE, at + 1.7), // the spotlight follows the pointer, the author's duck gets the front place
      ground: { over(p) { light.set(clamp(p.point.x, -5, 5), clamp(p.point.y, STAGE, 6), at) }, tap(p) { play('pop', { rate: .7 + Math.random() * .2 }); burst(p.point, PARTY, { n: 34, speed: 8, up: 4, life: 1.5 }) } },
      tick(nose, t, dt, speed) {
        if (!glad && nose < -10.5 && Math.abs(speed) < 4) { glad = true; for (const q of [-1, 1]) burst({ x: q * wide, y: 3.4, z: at + 2.8 }, PARTY, { n: 70, speed: 9, up: 9, life: 2.4 }) }
        cast.forEach((c, i) => {
          if (c.step(dt, stage)) return
          const beat = t * 4.2 + i * 1.3; c.home(c.spot[0], STAGE + Math.abs(Math.sin(beat)) * .16, c.spot[1], Math.sin(beat / 2) * .3, dt); if (!c.lag) c.o.rotation.z = Math.sin(beat) * .06
        })
        collide(cast, hit)
      },
    }
  },
}
