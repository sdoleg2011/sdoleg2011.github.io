// Playing with the world: finding what is under the pointer, picking things up, throwing them, sparks.
// A toy is a ball of radius r around the object o, lifted by y. It may answer to grab, move, drop, tap and over; voice is its own sound.
// Nothing here runs by itself: toys are searched only when the pointer moves, and only in the room on screen.
import * as THREE from 'three'
import { box, clamp, ease, lerp, smooth } from './kit.js'
import { play } from './sound.js'

const V = (x, y, z) => new THREE.Vector3(x, y, z)
const caster = new THREE.Raycaster(), { ray } = caster, ndc = new THREE.Vector2(), q = V(), wall = new THREE.Plane(V(0, 0, 1), 0), FLOOR = new THREE.Plane(V(0, 1, 0), 0)

export const pointer = { x: innerWidth / 2, y: innerHeight / 2, mouse: false, free: false, fresh: false }
export const game = { camera: null, w: 1, h: 1, focal: 1, room: null, played() {} } // filled by ride.js; room: { z, middle, toys, ground }
let press = null, hot = null

// The rooms only differ by their place on the z axis, so the ray is moved into the room and the toys stay in its numbers.
function aim(x, y) {
  caster.setFromCamera(ndc.set(x / game.w * 2 - 1, 1 - y / game.h * 2), game.camera)
  ray.origin.z -= game.room.z
}
function where(x, y) {
  aim(x, y)
  return { x, y, ray, point: ray.intersectPlane(wall, V()) ?? V(), floor: ray.intersectPlane(FLOOR, V()) }
}
function find(x, y) { // the toy whose middle is closest to the ray, of two alike the nearer one; never smaller than a fingertip
  aim(x, y)
  let best = null, least = Infinity
  for (const toy of game.room.toys) {
    if (toy.off?.()) continue
    toy.o.getWorldPosition(q); q.y += toy.y ?? 0; q.z -= game.room.z
    const along = q.sub(ray.origin).dot(ray.direction), miss = Math.sqrt(Math.max(0, q.lengthSq() - along * along)) / Math.max(toy.r, 24 * along / game.focal), score = miss + along * .02
    if (along > 1 && miss < 1 && score < least) { best = toy; least = score }
  }
  return best
}

const cursor = name => { document.documentElement.style.cursor = name }
const pop = toy => play('pop', { rate: 1.1 / Math.sqrt(toy.r) * (.94 + Math.random() * .12) }) // the bigger the toy, the lower it sounds
const free = e => !e.target.closest?.('a, button, input, .shot, .info')

function hold(e) {
  const { toy } = press, p = where(e.clientX, e.clientY)
  press.held = true; game.played(); if (toy.o) (toy.voice ?? pop)(toy) // the floor makes its own sounds, where something happens
  if (toy.grab) { toy.grab(p); cursor('grabbing'); document.documentElement.setPointerCapture?.(e.pointerId) } else toy.tap?.(p)
}
function speed() { // of the pointer over the last moments before it let go
  const now = performance.now(), trail = press.trail.filter(p => now - p.t < 90), a = trail[0], b = trail.at(-1)
  return a && b.t - a.t > 8 ? b.point.clone().sub(a.point).multiplyScalar(1000 / (b.t - a.t)).clampLength(0, 26) : V()
}
addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button || !free(e) || !game.room) return
  const toy = find(e.clientX, e.clientY) ?? game.room.ground
  if (!toy) return
  wall.constant = toy.o ? game.room.z - toy.o.getWorldPosition(q).z : -game.room.middle
  press = { toy, x: e.clientX, y: e.clientY, id: e.pointerId, held: false, far: false, trail: [] }
  if (e.pointerType === 'mouse') hold(e) // a finger may only be starting to scroll: it has to lift or to move sideways first
})
addEventListener('pointermove', e => {
  if (!e.isPrimary) return
  Object.assign(pointer, { x: e.clientX, y: e.clientY, mouse: e.pointerType === 'mouse', free: free(e), fresh: true })
  if (press?.id !== e.pointerId) return
  const x = Math.abs(e.clientX - press.x), y = Math.abs(e.clientY - press.y)
  press.far ||= Math.hypot(x, y) > 7
  if (!press.held) { if (press.far && press.toy.grab && x > y) hold(e); else return }
  const p = where(e.clientX, e.clientY); p.t = performance.now()
  press.trail.push(p); if (press.trail.length > 12) press.trail.shift()
  press.toy.move?.(p)
})
addEventListener('pointerup', e => {
  if (press?.id !== e.pointerId) return
  if (!press.held && !press.far) hold(e)
  const { toy, held, far } = press
  if (toy.grab && held) { toy.drop?.(speed()); if (!far) toy.tap?.(where(e.clientX, e.clientY)) }
  press = null; pointer.fresh = true; cursor('')
})
addEventListener('pointercancel', () => { if (press?.held) press.toy.drop?.(V()); press = null; cursor('') })

export function hover() { // once per frame at most
  if (!pointer.fresh || !game.room || press?.held) return
  pointer.fresh = false
  const toy = pointer.mouse && pointer.free ? find(pointer.x, pointer.y) : null
  if (toy !== hot) { hot?.over?.(false); hot = toy }
  if (toy?.over) wall.constant = game.room.z - toy.o.getWorldPosition(q).z
  const wish = toy?.over?.(where(pointer.x, pointer.y))
  if (pointer.mouse && pointer.free) game.room.ground?.over?.(where(pointer.x, pointer.y))
  cursor(toy ? wish ?? (toy.grab ? 'grab' : 'pointer') : '')
}
export function leave() { // the room has changed: whatever was in the hand falls down
  if (press?.held) press.toy.drop?.(V())
  hot?.over?.(false); press = hot = null; pointer.fresh = true; cursor('')
}

// A thing that can be picked up and thrown. At home the room tells it where to stand; in the hand it follows the pointer
// exactly; let go, it flies on with the speed of the hand, bounces, lies for a moment and goes home.
export class Thing {
  constructor(o, { r = .8, y = .8, floor = o.position.y, bounce = .42, rest = 1.3, low = false, tap } = {}) {
    Object.assign(this, { o, r, y, floor, bounce, rest, low, mode: 'home', lag: 0, age: 0, v: V(), w: V(), to: V(), gap: V(), from: V() })
    if (tap) this.tap = p => tap(this, p)
  }
  under(p) { return this.low ? p.floor : p.point } // `low` things are carried over the floor, the others hang from the pointer
  grab(p) { this.mode = 'held'; this.to.copy(this.o.position); this.gap.copy(this.to).sub(this.under(p) ?? this.to) }
  move(p) {
    if (this.under(p)) this.to.copy(this.under(p)).add(this.gap)
    this.to.y = this.low ? this.floor + .9 : Math.max(this.floor, this.to.y)
  }
  drop(v) { this.low ? this.launch(v.x, v.length() * .35, v.y * -.9) : this.launch(v.x, v.y, v.length() * -.35) }
  launch(x, y, z) { this.mode = 'air'; this.age = 0; this.v.set(x, y, z); this.w.set(z * .75, x * .2, -x * .75) }
  step(dt, room) { // true while the room has no say
    const { o, v, w } = this, p = o.position, turn = o.rotation
    if (this.mode === 'home') return false
    this.age += dt
    if (this.mode === 'held') {
      const lean = clamp((p.x - this.to.x) / Math.max(dt, .004) * .05, -.7, .7)
      this.to.x = clamp(this.to.x, -room.half, room.half); this.to.z = clamp(this.to.z, room.back, room.front)
      v.copy(this.to).sub(p).divideScalar(Math.max(dt, .004)).clampLength(0, 26)
      p.set(this.to.x, this.low ? lerp(p.y, this.to.y, ease(20, dt)) : this.to.y, this.to.z); turn.z = lerp(turn.z, lean, ease(12, dt)); turn.x = lerp(turn.x, 0, ease(12, dt))
      return true
    }
    if (this.mode === 'air') {
      v.y -= 26 * dt; p.addScaledVector(v, dt); turn.x += w.x * dt; turn.y += w.y * dt; turn.z += w.z * dt
      if (Math.abs(p.x) > room.half) { p.x = Math.sign(p.x) * room.half; v.x *= -.6 }
      if (p.z < room.back || p.z > room.front) { p.z = clamp(p.z, room.back, room.front); v.z *= -.6 }
      if (p.y > room.top) { p.y = room.top; v.y *= -.5 }
      if (p.y < this.floor) {
        p.y = this.floor
        if (v.y > -3) this.mode = 'rest', this.age = 0
        else v.set(v.x * .7, v.y * -this.bounce, v.z * .7), w.multiplyScalar(.55)
      }
    } else {
      for (const a of ['x', 'z']) turn[a] = lerp(Math.atan2(Math.sin(turn[a]), Math.cos(turn[a])), 0, ease(14, dt))
      if (this.age > this.rest) { this.mode = 'home'; this.lag = 1; this.from.copy(p); this.turn = turn.y }
    }
    return true
  }
  home(x, y, z, turn, dt) { // where the room wants it; after a flight it hops there
    this.lag = Math.max(0, this.lag - dt / .75)
    const k = smooth(this.lag), { o, from } = this
    o.position.set(lerp(x, from.x, k), lerp(y, from.y, k) + Math.sin(k * Math.PI) * .9, lerp(z, from.z, k))
    o.rotation.set(0, this.lag ? turn + Math.atan2(Math.sin(this.turn - turn), Math.cos(this.turn - turn)) * k : turn, 0)
  }
}

// Whatever flies or is in the hand knocks over what stands in its way, and so does the cart. `hit` gets the place.
const idle = t => t.mode === 'home' || t.mode === 'rest'
export function collide(things, hit) {
  for (const a of things) if (!idle(a) && (a.mode === 'held' || a.v.length() > 3)) for (const b of things) if (idle(b)) {
    q.copy(b.o.position).sub(a.o.position); q.y += b.y - a.y
    if (q.length() > (a.r + b.r) * .72) continue
    const force = clamp(a.v.length() * .65, 5, 15)
    q.normalize().multiplyScalar(force); b.launch(q.x, Math.abs(q.y) * .5 + force * .5, q.z)
    if (a.mode === 'air') a.v.multiplyScalar(.6)
    hit(b)
  }
}
export function ram(things, nose, speed, hit) {
  if (Math.abs(speed) > 1) for (const t of things) {
    const { x, z } = t.o.position
    if (!idle(t) || Math.abs(x) > .9 + t.r * .5 || z < nose - t.r * .5 || z > nose + 3.2) continue
    t.launch((x < 0 ? -1 : 1) * (4 + Math.random() * 4), 9 + Math.random() * 3, Math.sign(speed) * 9); hit(t)
  }
}

// Something that keeps its place but jumps when it is poked.
export class Poke {
  constructor(o, { r = 1, y = 1, high = .9, tap, voice } = {}) { Object.assign(this, { o, r, y, high, act: tap, voice, age: 9, base: o.position.y, size: o.scale.x }) }
  tap(p) { this.age = 0; this.act?.(p) }
  step(dt) {
    if (this.age > 2) return
    const t = (this.age += dt) / .55, air = t < 1 ? 4 * t * (1 - t) : 0, squash = Math.sin(Math.min(t, 1.9) * Math.PI * 3) * .16 * Math.exp(-t * 1.6)
    this.o.position.y = this.base + air * this.high; this.o.scale.set(this.size * (1 - squash * .6), this.size * (1 + squash), this.size * (1 - squash * .6))
  }
}
// Hangs from the ceiling on a string: can be pulled aside and swings back.
export class Swing {
  constructor(parent, o, x, y, z, { r = 1, top = 10.6 } = {}) {
    Object.assign(this, { o, r, x, top, long: top - y, a: 0, v: 0, held: false, pivot: new THREE.Group() })
    this.pivot.position.set(x, top, z); o.position.set(0, -this.long, 0)
    this.pivot.add(o, box(.03, this.long, .03, '#c9d6e0', 0, -this.long / 2, 0)); parent.add(this.pivot)
  }
  grab(p) { this.held = true; this.move(p) }
  move(p) { this.a = clamp(Math.atan2(p.point.x - this.x, Math.max(.4, this.top - p.point.y)), -1.1, 1.1) }
  drop(v) { this.held = false; this.v = v.x / this.long }
  tap() { this.v += Math.random() < .5 ? -3 : 3 }
  step(dt, wind) {
    if (!this.held) { this.v += (-14 / this.long * Math.sin(this.a - wind) - .7 * this.v) * dt; this.a += this.v * dt }
    this.pivot.rotation.z = this.a
  }
}
// A globe: turns under the hand and goes on turning.
export class Spin {
  constructor(o, r, idle) { Object.assign(this, { o, r, idle, v: idle, held: false }) }
  grab(p) { this.held = true; this.x = p.point.x }
  move(p) { this.o.rotation.y += (p.point.x - this.x) / this.r; this.x = p.point.x }
  drop(v) { this.held = false; this.v = v.x / this.r }
  tap() { this.v = 9 }
  step(dt, still) { if (!this.held) { this.v = lerp(this.v, still ? 0 : this.idle, ease(.7, dt)); this.o.rotation.y += this.v * dt } }
}

// Square sparks: fireworks, confetti, crumbs. One mesh for all, drawn only while something flies.
export class Sparks {
  constructor(max = 420) {
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), max)
    this.mesh.setColorAt(0, new THREE.Color()); this.mesh.frustumCulled = false; this.mesh.count = 0; this.max = max; this.list = []
  }
  burst(at, colors, { n = 26, speed = 7, up = 4, size = .15, gravity = 18, life = 1, wide = 0 } = {}) {
    for (let i = 0; i < n && this.list.length < this.max; i++) {
      const v = V(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(speed * (.45 + Math.random() * .55)); v.y += up
      this.list.push({ p: V(at.x + (Math.random() - .5) * wide, at.y, at.z), v, size: size * (.6 + Math.random() * .8), gravity, life: 0, all: life * (.6 + Math.random() * .6), turn: Math.random() * 6, color: new THREE.Color(colors[i % colors.length]) })
    }
  }
  step(dt) {
    if (!this.list.length) { this.mesh.count = 0; return }
    this.list = this.list.filter(s => (s.life += dt) < s.all)
    this.list.forEach((s, i) => {
      s.v.y -= s.gravity * dt; s.v.multiplyScalar(1 - ease(1.1, dt)); s.p.addScaledVector(s.v, dt)
      if (s.p.y < .05) { s.p.y = .05; s.v.y *= -.4 }
      const k = s.size * Math.min(1, (1 - s.life / s.all) * 2.5), a = s.turn + s.life * 7
      M.makeRotationFromEuler(E.set(a, a * .7, 0)).scale(S.setScalar(k)).setPosition(s.p)
      this.mesh.setMatrixAt(i, M); this.mesh.setColorAt(i, s.color)
    })
    this.mesh.count = this.list.length; this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor.needsUpdate = true
  }
}
const M = new THREE.Matrix4(), E = new THREE.Euler(), S = V()
